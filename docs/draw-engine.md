# Fase 4 â€” Motor de sorteo

Alcance segÃºn `docs/documento-tecnico.md` (fase 5 de su numeraciÃ³n): calcular un sorteo **correcto**, persistirlo de forma **transaccional** e **idempotente** y exponerlo por API y UI.

- Algoritmo puro: `server/services/draw-algorithm.ts`.
- OrquestaciÃ³n: `server/services/draw.service.ts`.
- Acceso a datos: `server/repositories/draw-executions.repository.ts`.
- TransacciÃ³n: `supabase/migrations/202612110005_draw_execution.sql` (funciÃ³n `execute_draw`).
- Contratos: `shared/types/draw.ts`, `shared/schemas/admin.ts` (`drawExecuteSchema`).
- Endpoints: `server/api/admin/events/[id]/execute.post.ts`, `.../executions/[executionId].get.ts`, `.../history.get.ts`.
- UI: `app/pages/admin/events/[id]/index.vue` (botÃ³n + panel), `app/pages/admin/events/[id]/executions/[executionId].vue` (detalle).
- Pruebas: `tests/unit/draw-algorithm.test.ts` (60 casos), `tests/e2e/admin-draw.spec.ts`.

## Arquitectura

```
app/pages/admin/**        â†’  UI (botÃ³n de ejecutar, resultado, detalle)
app/composables/useAdmin  â†’  executeDraw() / getExecution()
server/api/admin/**       â†’  endpoints finos
server/services/draw-*    â†’  algoritmo puro + orquestaciÃ³n (auth, idempotencia, avisos, auditorÃ­a)
server/repositories/*     â†’  acceso a datos (service role) + llamada a la RPC
PostgreSQL                â†’  execute_draw(): bloqueo, idempotencia y escritura atÃ³mica
```

El algoritmo **no** vive en la base de datos: es TypeScript puro y se ejecuta en el servidor. Lo que sÃ­ vive en la base de datos es la **transacciÃ³n**, porque el cliente de Supabase no permite abrir una transacciÃ³n multi-sentencia. El flujo es:

1. El servidor carga la plantilla activa del evento y ejecuta `generateDraw()` (puro, sin I/O).
2. El servidor genera una duraciÃ³n de animaciÃ³n aleatoria por participante.
3. El servidor llama a `execute_draw()` con la clave de idempotencia, las asignaciones, las presentaciones y el informe.
4. La funciÃ³n bloquea el evento, resuelve la idempotencia y escribe **todo o nada**.

## Algoritmo

### Reglas garantizadas

| Regla | GarantÃ­a |
| --- | --- |
| RS-01 | Se procesa a **todos** los participantes activos del evento a la vez |
| RS-02 | Cada participante da **exactamente un** regalo |
| RS-03 | Cada participante **recibe exactamente un** regalo |
| RS-04 | Nadie se asigna a sÃ­ mismo |
| RS-05 | Las familias **no** imponen restricciones |
| RS-06 | Se **maximizan** los pares entre categorÃ­as de gÃ©nero diferentes |
| RS-07 | La categorÃ­a se declara explÃ­citamente (nunca se infiere del nombre) |
| RS-08 | `neutral` **no impone restricciones** |
| RS-09 | Cuando no se pueden satisfacer todas las preferencias, las **excepciones se documentan** |
| RS-15 | Un nÃºmero impar de participantes se **informa**, nunca bloquea |

### Modelo: asignaciÃ³n de coste mÃ­nimo

El sorteo se modela como un **problema de asignaciÃ³n de coste mÃ­nimo** (mÃ©todo hÃºngaro / Jonker-Volgenant, **O(nÂ³)**), no como un greedy:

- Cada participante es una fila (quien entrega) y una columna (quien recibe).
- Coste de un par: **0** si las categorÃ­as explÃ­citas son distintas, **1** si son iguales o si alguna es `neutral`.
- Coste de la diagonal (autoasignaciÃ³n): `1e9` â†’ **prohibida**.
- El coste total mÃ­nimo es exactamente el **nÃºmero de pares que no cumplen la preferencia**, de modo que minimizar el coste â‰¡ **maximizar los pares con categorÃ­a distinta**.

La soluciÃ³n es **exacta**, no heurÃ­stica: la suite lo contrasta con fuerza bruta para los tamaÃ±os 2â€“6 Ã— 8 distribuciones de gÃ©nero.

### MÃ¡ximo teÃ³rico

```
maxCrossGenderPairs(f, m, x) = 2 Â· min(f, m)        con x â‰  1
maxCrossGenderPairs(f, m, 1) = min(2Â·min(f, m), f + m âˆ’ 1)
```

Cada participante explÃ­cito puede participar en **dos** pares cruzados (uno dando, uno recibiendo). Con **un** participante neutral, sus dos aristas (entrada y salida) consumen dos pares que nunca pueden ser cruzados, de ahÃ­ el `f + m âˆ’ 1`.

### Aleatoriedad y determinismo

- Antes de resolver, la plantilla se baraja con un PRNG **mulberry32** determinista.
- La **misma semilla** produce **exactamente el mismo sorteo** (reproducible y auditable).
- En cada ejecuciÃ³n real el servidor genera una semilla aleatoria (`crypto.randomInt`), por lo que dos sorteos del mismo evento **difieren**.
- La versiÃ³n del algoritmo se persiste con la ejecuciÃ³n (`algorithm_version = 'v1'`).

### Informe

`buildDrawReport(participantes, asignaciones, meta)` es una **funciÃ³n pura** reutilizable que devuelve:

| Campo | Significado |
| --- | --- |
| `crossGenderPairs` | Pares con dos categorÃ­as explÃ­citas distintas (â™€â†’â™‚) |
| `sameGenderPairs` | Pares con dos categorÃ­as explÃ­citas iguales (**excepciones**) |
| `neutralPairs` | Pares en los que interviene la categorÃ­a neutra (permitidos) |
| `maxPossibleCrossGenderPairs` | Cota superior teÃ³rica para la distribuciÃ³n del evento |
| `maximized` | `true` si el resultado alcanza esa cota |
| `oddParticipants` | `true` si el nÃºmero de participantes es impar |
| `categoryCounts` | Reparto `female` / `male` / `neutral` |
| `warnings` | Avisos legibles (impar, excepciones, categorÃ­a ausente, no maximizado) |
| `exceptions` | Detalle de cada par del mismo gÃ©nero (RS-09) |

El informe se **persiste** en `draw_executions.report` (jsonb) dentro de la misma transacciÃ³n, de modo que el detalle de una ejecuciÃ³n antigua muestra exactamente los nÃºmeros que se validaron cuando se ejecutÃ³ (incluso si despuÃ©s se desactiva alguna inscripciÃ³n).

## EjecuciÃ³n transaccional

### FunciÃ³n `execute_draw`

`supabase/migrations/202612110005_draw_execution.sql` define `public.execute_draw(...)` como `SECURITY DEFINER` (ejecutable solo por `service_role`) que, en **una Ãºnica transacciÃ³n**:

1. **Bloquea el evento** con `SELECT ... FOR UPDATE` â†’ dos sorteos concurrentes del mismo evento se serializan.
2. **Resuelve la idempotencia**: si ya existe una ejecuciÃ³n con la misma clave `(event_id, idempotency_key)`, la devuelve tal cual (`replayed = true`) sin volver a sortear.
3. **Valida el estado** del evento (`ready`, `drawn` o `active`).
4. **Valida el tamaÃ±o**: nÂº de asignaciones = nÂº de presentaciones = nÂº de participantes activos (mÃ­nimo 2).
5. Calcula `execution_number = max(execution_number) + 1` del evento.
6. Inserta la ejecuciÃ³n con `is_current = true` (el trigger `draw_executions_single_current` degrada la anterior sin borrarla).
7. Inserta las **asignaciones** y las **presentaciones** (con su duraciÃ³n aleatoria ya persistida).
8. Mueve el evento de `ready` a `drawn` en la primera ejecuciÃ³n.

Si algo falla, se deshace **todo**: el evento conserva su estado y su ejecuciÃ³n vigente.

### Idempotencia en dos capas

| Capa | Comportamiento |
| --- | --- |
| Servicio (`draw.service.ts`) | Consulta la clave; si existe, devuelve la ejecuciÃ³n existente con el aviso correspondiente |
| Base de datos (`execute_draw`) | GarantÃ­a final: la clave es Ãºnica por evento (`draw_executions_event_idempotency_key`) y se resuelve **dentro** de la transacciÃ³n |

Un reintento de red con la misma clave **no** crea una segunda ejecuciÃ³n ni consume un `execution_number` extra.

### RepeticiÃ³n del sorteo

- La ejecuciÃ³n anterior **se conserva** en el historial y deja de ser la vigente (`is_current = false`).
- La respuesta incluye advertencias:
  - `RepeticiÃ³n del sorteo: la ejecuciÃ³n anterior #N se conserva en el historial, pero deja de ser la vigente.`
  - Si ya habÃ­a presentaciones reveladas: `AtenciÃ³n: N participante(s) ya habÃ­an visto su resultado. Repetir el sorteo invalida los resultados que ya pudieran haber sido revelados.`
- La UI pide confirmaciÃ³n (`confirm()`) antes de repetir cuando el evento ya tiene sorteos ejecutados.

### DuraciÃ³n de la animaciÃ³n

Cada participante recibe una duraciÃ³n aleatoria persistida en `draw_presentations.animation_duration_ms`, dentro del rango **8 000 â€“ 15 000 ms** (la restricciÃ³n de la base de datos es 1 000 â€“ 600 000 ms). Al persistirla, la experiencia se puede reconstruir tras una desconexiÃ³n.

## Endpoints

| MÃ©todo | Ruta | DescripciÃ³n |
| --- | --- | --- |
| `POST` | `/api/admin/events/:id/execute` | Ejecuta el sorteo. Body: `{ "idempotencyKey": "â€¦" }` (8â€“200 chars) |
| `GET` | `/api/admin/events/:id/history` | Historial de ejecuciones del evento (Fase 3) |
| `GET` | `/api/admin/events/:id/executions/:executionId` | Detalle: asignaciones, presentaciones e informe |

Todos requieren sesiÃ³n de **administrador** (`requireAdminUser`): sin sesiÃ³n â†’ `401`, con sesiÃ³n no admin â†’ `403`.

Errores del endpoint de ejecuciÃ³n:

| SituaciÃ³n | Respuesta |
| --- | --- |
| Evento inexistente | `404 Event not found` |
| Evento en `draft` / `finished` / `cancelled` | `409` (estado no sorteable) |
| Menos de 2 participantes activos | `409` |
| Clave de idempotencia repetida | `200` con la ejecuciÃ³n existente y `replayed: true` |

### Respuesta

```jsonc
{
  "execution": {
    "id": "â€¦",
    "executionNumber": 1,
    "algorithmVersion": "v1",
    "isCurrent": true,
    "replayed": false,
    "assignmentCount": 6,
    "presentationCount": 6,
    "eventStatus": "drawn",
    "report": {
      "crossGenderPairs": 4,
      "sameGenderPairs": 0,
      "neutralPairs": 2,
      "maxPossibleCrossGenderPairs": 4,
      "maximized": true,
      "oddParticipants": false,
      "categoryCounts": { "female": 3, "male": 2, "neutral": 1 },
      "warnings": [],
      "exceptions": []
    },
    "warnings": []
  }
}
```

## UI

| Ruta | Contenido |
| --- | --- |
| `/admin/events/:id` | Panel **Motor de sorteo**: botÃ³n Â«Ejecutar sorteoÂ», resultado (nÂº de ejecuciÃ³n, pares con categorÃ­a distinta, excepciones, participantes), advertencias y enlace al detalle; tabla con el historial |
| `/admin/events/:id/executions/:executionId` | Detalle de una ejecuciÃ³n: metadatos, **resultado del sorteo** (pares con categorÃ­a distinta frente al mÃ¡ximo, excepciones, pares neutros, reparto de categorÃ­as, avisos y excepciones documentadas), asignaciones (entrega â†’ recibe, categorÃ­as) y presentaciones (duraciÃ³n, estado, revelaciÃ³n) |

Ambas pÃ¡ginas exigen sesiÃ³n de **administrador**: el middleware `app/middleware/admin.ts` redirige a `/` (participantes) o a `/login` (anÃ³nimos) y, en cualquier caso, el servidor responde `403`/`401` a los endpoints que las alimentan. El resultado del sorteo no se expone nunca a un participante.

`data-testid` Ãºtiles para las pruebas: `execute-draw`, `draw-result`, `draw-execution-number`, `draw-cross-pairs`, `draw-exceptions`, `draw-warnings`, `draw-report`, `draw-exception-list`, `assignment-row`, `presentation-row`.

## AuditorÃ­a

Cada ejecuciÃ³n se registra con la acciÃ³n `draw.execute` (entidad `draw_execution`) incluyendo: evento, nÂº de ejecuciÃ³n, versiÃ³n del algoritmo, participantes, pares cruzados, excepciones, pares neutros, si se maximizÃ³, si fue repeticiÃ³n, nÂº de ejecuciÃ³n anterior y participantes que ya habÃ­an visto su resultado.

## Pruebas

### Unitarias (`tests/unit/draw-algorithm.test.ts`, 60 casos)

- ValidaciÃ³n de entrada (< 2 participantes, identificadores duplicados).
- Reglas duras con **2 / 3 / 10 / 30 / 70** participantes (pares e impares): uno-a-uno, sin autoasignaciÃ³n, todos los participantes aparecen como entregadores y como receptores.
- MaximizaciÃ³n de gÃ©neros: distribuciÃ³n equilibrada, 1 neutral, 2 neutrales, categorÃ­a dominante, todos neutrales.
- **Contraste con fuerza bruta** para los tamaÃ±os 2â€“6 Ã— 8 distribuciones: el resultado coincide con el Ã³ptimo.
- MÃ¡ximo teÃ³rico y comprobaciÃ³n `maximized = true` en todas las distribuciones.
- Determinismo: misma semilla â†’ mismo resultado; distinta semilla â†’ distinto resultado.

### E2E (`tests/e2e/admin-draw.spec.ts`)

- Prepara un evento `ready` con 3 â™€ / 2 â™‚ / 1 neutral.
- Ejecuta el sorteo y comprueba ejecuciÃ³n #1, `is_current`, asignaciones, presentaciones y el informe (`crossGenderPairs = 4`, `sameGenderPairs = 0`, `neutralPairs = 2`, `maximized = true`).
- El detalle no tiene autoasignaciones ni destinatarios duplicados y cada presentaciÃ³n tiene duraciÃ³n persistida.
- La misma clave de idempotencia devuelve la misma ejecuciÃ³n y **no** crea otra.
- Una nueva ejecuciÃ³n sustituye a la vigente, conserva el historial (2 ejecuciones, 1 vigente) y devuelve el aviso de repeticiÃ³n.
- La UI ejecuta el sorteo desde el botÃ³n Â«Ejecutar sorteoÂ» (aceptando la confirmaciÃ³n de repeticiÃ³n) y muestra el panel de resultado con el nÂº de ejecuciÃ³n, los pares con categorÃ­a distinta y las advertencias.
- El enlace Â«Ver detalle de la ejecuciÃ³nÂ» abre la pÃ¡gina de detalle, que muestra el resultado, las asignaciones y las ruletas.

Los tests del spec son **seriales** (`mode: 'serial'`): comparten el mismo evento y cada uno comprueba un estado distinto de la misma secuencia de sorteos.

### Permisos (`tests/e2e/admin-permissions.spec.ts`)

- Un participante recibe `403` en `POST /api/admin/events/:id/execute` y en `GET /api/admin/events/:id/executions/:executionId`.
- Un anÃ³nimo recibe `401` en ambos endpoints.
- Un participante que abre la URL del detalle en el navegador es redirigido fuera de `/admin` y no ve el resultado.

### Base de datos (`scripts/db-test.ts`)

SecciÃ³n **draw engine** (se omite con `SKIP` si la migraciÃ³n 5 aÃºn no estÃ¡ aplicada): ejecuciÃ³n transaccional, paso a `drawn`, persistencia de asignaciones, presentaciones e informe, replay idempotente y degradaciÃ³n de la ejecuciÃ³n anterior.

## Comandos de verificaciÃ³n

```bash
pnpm typecheck    # vue-tsc
pnpm test         # vitest (unitarios, incluida la suite del algoritmo)
pnpm test:e2e     # playwright
pnpm db:check     # esquema remoto (incluye la funciÃ³n execute_draw)
pnpm db:test      # constraints + RLS + motor de sorteo de extremo a extremo
pnpm build        # build de producciÃ³n
```

### MigraciÃ³n

`supabase/migrations/202612110005_draw_execution.sql` se aplica **manualmente** en el panel de Supabase (SQL Editor). Si no estÃ¡ aplicada:

- `pnpm db:check` falla con `FAIL function execute_draw: PGRST202 â€¦`.
- `pnpm db:test` omite la secciÃ³n del motor (`SKIP draw engine checks`).
- `tests/e2e/admin-draw.spec.ts` no puede pasar.

La migraciÃ³n es **idempotente**: se puede volver a pegar (elimina la firma anterior de la funciÃ³n antes de recrearla).

