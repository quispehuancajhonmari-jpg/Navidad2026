# Fase 4 — Motor de sorteo

Alcance según `docs/documento-tecnico.md` (fase 5 de su numeración): calcular un sorteo **correcto**, persistirlo de forma **transaccional** e **idempotente** y exponerlo por API y UI.

- Algoritmo puro: `server/services/draw-algorithm.ts`.
- Orquestación: `server/services/draw.service.ts`.
- Acceso a datos: `server/repositories/draw-executions.repository.ts`.
- Transacción: `supabase/migrations/202612110005_draw_execution.sql` (función `execute_draw`).
- Contratos: `shared/types/draw.ts`, `shared/schemas/admin.ts` (`drawExecuteSchema`).
- Endpoints: `server/api/admin/events/[id]/execute.post.ts`, `.../executions/[executionId].get.ts`, `.../history.get.ts`.
- UI: `app/pages/admin/events/[id]/index.vue` (botón + panel), `app/pages/admin/events/[id]/executions/[executionId].vue` (detalle).
- Pruebas: `tests/unit/draw-algorithm.test.ts` (60 casos), `tests/e2e/admin-draw.spec.ts`.

## Arquitectura

```
app/pages/admin/**        →  UI (botón de ejecutar, resultado, detalle)
app/composables/useAdmin  →  executeDraw() / getExecution()
server/api/admin/**       →  endpoints finos
server/services/draw-*    →  algoritmo puro + orquestación (auth, idempotencia, avisos, auditoría)
server/repositories/*     →  acceso a datos (service role) + llamada a la RPC
PostgreSQL                →  execute_draw(): bloqueo, idempotencia y escritura atómica
```

El algoritmo **no** vive en la base de datos: es TypeScript puro y se ejecuta en el servidor. Lo que sí vive en la base de datos es la **transacción**, porque el cliente de Supabase no permite abrir una transacción multi-sentencia. El flujo es:

1. El servidor carga la plantilla activa del evento y ejecuta `generateDraw()` (puro, sin I/O).
2. El servidor genera una duración de animación aleatoria por participante.
3. El servidor llama a `execute_draw()` con la clave de idempotencia, las asignaciones, las presentaciones y el informe.
4. La función bloquea el evento, resuelve la idempotencia y escribe **todo o nada**.

## Algoritmo

### Reglas garantizadas

| Regla | Garantía |
| --- | --- |
| RS-01 | Se procesa a **todos** los participantes activos del evento a la vez |
| RS-02 | Cada participante da **exactamente un** regalo |
| RS-03 | Cada participante **recibe exactamente un** regalo |
| RS-04 | Nadie se asigna a sí mismo |
| RS-05 | Las familias **no** imponen restricciones |
| RS-06 | Se **maximizan** los pares entre categorías de género diferentes |
| RS-07 | La categoría se declara explícitamente (nunca se infiere del nombre) |
| RS-08 | `neutral` **no impone restricciones** |
| RS-09 | Cuando no se pueden satisfacer todas las preferencias, las **excepciones se documentan** |
| RS-15 | Un número impar de participantes se **informa**, nunca bloquea |

### Modelo: asignación de coste mínimo

El sorteo se modela como un **problema de asignación de coste mínimo** (método húngaro / Jonker-Volgenant, **O(n³)**), no como un greedy:

- Cada participante es una fila (quien entrega) y una columna (quien recibe).
- Coste de un par: **0** si las categorías explícitas son distintas, **1** si son iguales o si alguna es `neutral`.
- Coste de la diagonal (autoasignación): `1e9` → **prohibida**.
- El coste total mínimo es exactamente el **número de pares que no cumplen la preferencia**, de modo que minimizar el coste ≡ **maximizar los pares con categoría distinta**.

La solución es **exacta**, no heurística: la suite lo contrasta con fuerza bruta para los tamaños 2–6 × 8 distribuciones de género.

### Máximo teórico

```
maxCrossGenderPairs(f, m, x) = 2 · min(f, m)        con x ≠ 1
maxCrossGenderPairs(f, m, 1) = min(2·min(f, m), f + m − 1)
```

Cada participante explícito puede participar en **dos** pares cruzados (uno dando, uno recibiendo). Con **un** participante neutral, sus dos aristas (entrada y salida) consumen dos pares que nunca pueden ser cruzados, de ahí el `f + m − 1`.

### Aleatoriedad y determinismo

- Antes de resolver, la plantilla se baraja con un PRNG **mulberry32** determinista.
- La **misma semilla** produce **exactamente el mismo sorteo** (reproducible y auditable).
- En cada ejecución real el servidor genera una semilla aleatoria (`crypto.randomInt`), por lo que dos sorteos del mismo evento **difieren**.
- La versión del algoritmo se persiste con la ejecución (`algorithm_version = 'v1'`).

### Informe

`buildDrawReport(participantes, asignaciones, meta)` es una **función pura** reutilizable que devuelve:

| Campo | Significado |
| --- | --- |
| `crossGenderPairs` | Pares con dos categorías explícitas distintas (♀→♂) |
| `sameGenderPairs` | Pares con dos categorías explícitas iguales (**excepciones**) |
| `neutralPairs` | Pares en los que interviene la categoría neutra (permitidos) |
| `maxPossibleCrossGenderPairs` | Cota superior teórica para la distribución del evento |
| `maximized` | `true` si el resultado alcanza esa cota |
| `oddParticipants` | `true` si el número de participantes es impar |
| `categoryCounts` | Reparto `female` / `male` / `neutral` |
| `warnings` | Avisos legibles (impar, excepciones, categoría ausente, no maximizado) |
| `exceptions` | Detalle de cada par del mismo género (RS-09) |

El informe se **persiste** en `draw_executions.report` (jsonb) dentro de la misma transacción, de modo que el detalle de una ejecución antigua muestra exactamente los números que se validaron cuando se ejecutó (incluso si después se desactiva alguna inscripción).

## Ejecución transaccional

### Función `execute_draw`

`supabase/migrations/202612110005_draw_execution.sql` define `public.execute_draw(...)` como `SECURITY DEFINER` (ejecutable solo por `service_role`) que, en **una única transacción**:

1. **Bloquea el evento** con `SELECT ... FOR UPDATE` → dos sorteos concurrentes del mismo evento se serializan.
2. **Resuelve la idempotencia**: si ya existe una ejecución con la misma clave `(event_id, idempotency_key)`, la devuelve tal cual (`replayed = true`) sin volver a sortear.
3. **Valida el estado** del evento (`ready`, `drawn` o `active`).
4. **Valida el tamaño**: nº de asignaciones = nº de presentaciones = nº de participantes activos (mínimo 2).
5. Calcula `execution_number = max(execution_number) + 1` del evento.
6. Inserta la ejecución con `is_current = true` (el trigger `draw_executions_single_current` degrada la anterior sin borrarla).
7. Inserta las **asignaciones** y las **presentaciones** (con su duración aleatoria ya persistida).
8. Mueve el evento de `ready` a `drawn` en la primera ejecución.

Si algo falla, se deshace **todo**: el evento conserva su estado y su ejecución vigente.

### Idempotencia en dos capas

| Capa | Comportamiento |
| --- | --- |
| Servicio (`draw.service.ts`) | Consulta la clave; si existe, devuelve la ejecución existente con el aviso correspondiente |
| Base de datos (`execute_draw`) | Garantía final: la clave es única por evento (`draw_executions_event_idempotency_key`) y se resuelve **dentro** de la transacción |

Un reintento de red con la misma clave **no** crea una segunda ejecución ni consume un `execution_number` extra.

### Repetición del sorteo

- La ejecución anterior **se conserva** en el historial y deja de ser la vigente (`is_current = false`).
- La respuesta incluye advertencias:
  - `Repetición del sorteo: la ejecución anterior #N se conserva en el historial, pero deja de ser la vigente.`
  - Si ya había presentaciones reveladas: `Atención: N participante(s) ya habían visto su resultado. Repetir el sorteo invalida los resultados que ya pudieran haber sido revelados.`
- La UI pide confirmación (`confirm()`) antes de repetir cuando el evento ya tiene sorteos ejecutados.

### Duración de la animación

Cada participante recibe una duración aleatoria persistida en `draw_presentations.animation_duration_ms`, dentro del rango **8 000 – 15 000 ms** (la restricción de la base de datos es 1 000 – 600 000 ms). Al persistirla, la experiencia se puede reconstruir tras una desconexión.

## Endpoints

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/api/admin/events/:id/execute` | Ejecuta el sorteo. Body: `{ "idempotencyKey": "…" }` (8–200 chars) |
| `GET` | `/api/admin/events/:id/history` | Historial de ejecuciones del evento (Fase 3) |
| `GET` | `/api/admin/events/:id/executions/:executionId` | Detalle: asignaciones, presentaciones e informe |

Todos requieren sesión de **administrador** (`requireAdminUser`): sin sesión → `401`, con sesión no admin → `403`.

Errores del endpoint de ejecución:

| Situación | Respuesta |
| --- | --- |
| Evento inexistente | `404 Event not found` |
| Evento en `draft` / `finished` / `cancelled` | `409` (estado no sorteable) |
| Menos de 2 participantes activos | `409` |
| Clave de idempotencia repetida | `200` con la ejecución existente y `replayed: true` |

### Respuesta

```jsonc
{
  "execution": {
    "id": "…",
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
| `/admin/events/:id` | Panel **Motor de sorteo**: botón «Ejecutar sorteo», resultado (nº de ejecución, pares con categoría distinta, excepciones, participantes), advertencias y enlace al detalle; tabla con el historial |
| `/admin/events/:id/executions/:executionId` | Detalle de una ejecución: metadatos, **resultado del sorteo** (pares con categoría distinta frente al máximo, excepciones, pares neutros, reparto de categorías, avisos y excepciones documentadas), asignaciones (entrega → recibe, categorías) y presentaciones (duración, estado, revelación) |

Ambas páginas exigen sesión de **administrador**: el middleware `app/middleware/admin.ts` redirige a `/` (participantes) o a `/login` (anónimos) y, en cualquier caso, el servidor responde `403`/`401` a los endpoints que las alimentan. El resultado del sorteo no se expone nunca a un participante.

`data-testid` útiles para las pruebas: `execute-draw`, `draw-result`, `draw-execution-number`, `draw-cross-pairs`, `draw-exceptions`, `draw-warnings`, `draw-report`, `draw-exception-list`, `assignment-row`, `presentation-row`.

## Auditoría

Cada ejecución se registra con la acción `draw.execute` (entidad `draw_execution`) incluyendo: evento, nº de ejecución, versión del algoritmo, participantes, pares cruzados, excepciones, pares neutros, si se maximizó, si fue repetición, nº de ejecución anterior y participantes que ya habían visto su resultado.

## Pruebas

### Unitarias (`tests/unit/draw-algorithm.test.ts`, 60 casos)

- Validación de entrada (< 2 participantes, identificadores duplicados).
- Reglas duras con **2 / 3 / 10 / 30 / 70** participantes (pares e impares): uno-a-uno, sin autoasignación, todos los participantes aparecen como entregadores y como receptores.
- Maximización de géneros: distribución equilibrada, 1 neutral, 2 neutrales, categoría dominante, todos neutrales.
- **Contraste con fuerza bruta** para los tamaños 2–6 × 8 distribuciones: el resultado coincide con el óptimo.
- Máximo teórico y comprobación `maximized = true` en todas las distribuciones.
- Determinismo: misma semilla → mismo resultado; distinta semilla → distinto resultado.

### E2E (`tests/e2e/admin-draw.spec.ts`)

- Prepara un evento `ready` con 3 ♀ / 2 ♂ / 1 neutral.
- Ejecuta el sorteo y comprueba ejecución #1, `is_current`, asignaciones, presentaciones y el informe (`crossGenderPairs = 4`, `sameGenderPairs = 0`, `neutralPairs = 2`, `maximized = true`).
- El detalle no tiene autoasignaciones ni destinatarios duplicados y cada presentación tiene duración persistida.
- La misma clave de idempotencia devuelve la misma ejecución y **no** crea otra.
- Una nueva ejecución sustituye a la vigente, conserva el historial (2 ejecuciones, 1 vigente) y devuelve el aviso de repetición.
- La UI ejecuta el sorteo desde el botón «Ejecutar sorteo» (aceptando la confirmación de repetición) y muestra el panel de resultado con el nº de ejecución, los pares con categoría distinta y las advertencias.
- El enlace «Ver detalle de la ejecución» abre la página de detalle, que muestra el resultado, las asignaciones y las ruletas.

Los tests del spec son **seriales** (`mode: 'serial'`): comparten el mismo evento y cada uno comprueba un estado distinto de la misma secuencia de sorteos.

### Permisos (`tests/e2e/admin-permissions.spec.ts`)

- Un participante recibe `403` en `POST /api/admin/events/:id/execute` y en `GET /api/admin/events/:id/executions/:executionId`.
- Un anónimo recibe `401` en ambos endpoints.
- Un participante que abre la URL del detalle en el navegador es redirigido fuera de `/admin` y no ve el resultado.

### Base de datos (`scripts/db-test.ts`)

Sección **draw engine** (se omite con `SKIP` si la migración 5 aún no está aplicada): ejecución transaccional, paso a `drawn`, persistencia de asignaciones, presentaciones e informe, replay idempotente y degradación de la ejecución anterior.

## Comandos de verificación

```bash
pnpm typecheck    # vue-tsc
pnpm test         # vitest (unitarios, incluida la suite del algoritmo)
pnpm test:e2e     # playwright
pnpm db:check     # esquema remoto (incluye la función execute_draw)
pnpm db:test      # constraints + RLS + motor de sorteo de extremo a extremo
pnpm build        # build de producción
```

### Migración

`supabase/migrations/202612110005_draw_execution.sql` se aplica **manualmente** en el panel de Supabase (SQL Editor). Si no está aplicada:

- `pnpm db:check` falla con `FAIL function execute_draw: PGRST202 …`.
- `pnpm db:test` omite la sección del motor (`SKIP draw engine checks`).
- `tests/e2e/admin-draw.spec.ts` no puede pasar.

La migración es **idempotente**: se puede volver a pegar (elimina la firma anterior de la función antes de recrearla).
