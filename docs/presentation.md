# Fase 5 — Revelación individual + tiempo real

Alcance según `docs/documento-tecnico.md` (fase 6 de su numeración): que cada participante vea **su propia** ruleta y **su propio** resultado, que la animación sea **reconstruible** tras una desconexión y que los cambios lleguen **en tiempo real** sin filtrar datos de terceros.

- Máquina de estados pura: `server/services/presentation-state.ts`.
- Orquestación: `server/services/presentation.service.ts`.
- Acceso a datos: `server/repositories/presentations.repository.ts`.
- Base de datos: `supabase/migrations/202612110006_presentation_status.sql` (enum) y `202612110007_presentation_state.sql` (constraints + RPC).
- Contratos: `shared/types/presentation.ts`, `shared/schemas/presentation.ts`, `shared/utils/presentation-signals.ts`.
- Endpoints de participante: `server/api/participant/events/**`.
- Endpoints de administración: `server/api/admin/events/[id]/presentation/**`.
- Señales: `server/utils/realtime.ts` (emisión), `app/composables/useEventSignals.ts` (recepción).
- UI: `app/pages/event/[id].vue` (participante), `app/pages/index.vue` (listado), `app/pages/admin/events/[id]/index.vue` (administración), `app/components/DrawRoulette.vue` (ruleta visual).
- Pruebas: `tests/unit/presentation-state.test.ts` (15 casos), `tests/e2e/presentation.spec.ts` (6 casos con dos navegadores simultáneos).

## Arquitectura

```
app/pages/event/[id].vue  →  ruleta + resultado propio (refetch por señal o por sondeo)
app/composables/useEventSignals →  suscripción Realtime + validación estricta del payload
server/api/participant/** →  endpoints finos
server/services/presentation.service →  identidad desde la sesión, fases, recuperación, auditoría
server/repositories/presentations.repository →  acceso a datos (service role) + RPC
server/utils/realtime.ts  →  broadcast de señales (nunca lanza)
PostgreSQL                →  start_presentation() / finish_presentation()
```

El **servidor es la autoridad**. La ruleta es un adorno visual (RR-03): la asignación real ya estaba calculada y persistida antes de la Fase 5 (RR-01). El cliente nunca calcula ni decide a quién regala: pide su estado al servidor y lo pinta.

## Máquina de estados

La fase persiste en `draw_presentations.presentation_status`:

| Estado | Significado | Tiempos persistidos |
| --- | --- | --- |
| `pending` | El sorteo existe, el administrador todavía no ha iniciado la presentación | — |
| `ready` | La presentación está armada: el participante ya puede girar | — |
| `spinning` | La ruleta está animando | `started_at`, `reveal_at` |
| `revealed` | El resultado ya está disponible para su dueño | `started_at`, `reveal_at`, `completed_at` |
| `failed` | La animación no pudo completarse (reservado para la recuperación manual) | — |

La vista del participante añade dos fases que no viven en la tabla: `waiting` (todavía no hay sorteo vigente) y la correspondencia directa con `pending`, `ready`, `spinning` y `revealed`.

Las transiciones están garantizadas por la base de datos y por el servidor:

| Transición | Quién la hace | Cómo |
| --- | --- | --- |
| `pending → ready` | Administrador | RPC `start_presentation(event_id, started_by)` (bloquea el evento con `FOR UPDATE`) |
| `ready → spinning` | Participante | Compare-and-set `WHERE presentation_status = 'ready'` (dos clics simultáneos no duplican la animación) |
| `spinning → revealed` | Servidor | Compare-and-set `WHERE presentation_status = 'spinning'` cuando `reveal_at` ya ha pasado |
| `revealed → (fin)` | Administrador | RPC `finish_presentation(event_id, force)`, que exige que todos hayan revelado salvo `force` (RR-09) |

Los constraints `draw_presentations_state_consistency` y `draw_presentations_reveal_after_start` impiden estados incoherentes (p. ej. `spinning` sin `reveal_at`), y las funciones son `SECURITY DEFINER` con permiso **exclusivo de `service_role`**: el cliente nunca las llama.

### Recuperación tras desconexión (RR-08)

Los tiempos se generan una sola vez y se guardan (RR-04, RR-05), así que la animación es reconstruible:

1. El participante pulsa «Girar mi ruleta»: el servidor escribe `spinning` con `started_at` y `reveal_at = started_at + animation_duration_ms`.
2. Si se corta la conexión, la fila queda en `spinning` con su `reveal_at` original.
3. Al volver, la pantalla pide su estado; el servidor compara `reveal_at` con la hora actual:
   - si aún no ha vencido → devuelve `spinning` con los milisegundos restantes y la cuenta atrás continúa;
   - si ya ha vencido → **persiste** el `revealed` (compare-and-set) y devuelve el resultado.

La lógica está aislada en `server/services/presentation-state.ts`, que es un módulo **puro** (sin I/O) y por tanto se prueba de forma exhaustiva en `tests/unit/presentation-state.test.ts`.

## API

### Participante (requiere sesión)

| Método | Ruta | Respuesta |
| --- | --- | --- |
| `GET` | `/api/participant/events` | Listado compacto de los eventos del participante con su fase |
| `GET` | `/api/participant/events/:id/presentation` | Estado propio (`ParticipantEventState`) |
| `POST` | `/api/participant/events/:id/spin` | Arranca la ruleta (idempotente) y devuelve el estado propio |

La identidad se resuelve **siempre** desde la sesión: el cliente no puede pedir la presentación de otra persona. El resultado se lee de una única consulta filtrada por `giver_member_id = <mi member id>` y solo cuando la fase es `revealed`: el resultado ajeno **nunca se consulta** (RR-06).

### Administración

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/admin/events/:id/presentation` | Estado de la presentación: contadores y fila por participante |
| `POST` | `/api/admin/events/:id/presentation/start` | Arma la presentación (`pending → ready`) y pasa el evento a `active` |
| `POST` | `/api/admin/events/:id/presentation/finish` | Cierra el evento; exige que todos hayan revelado salvo `force` |

Las tres acciones quedan auditadas (`presentation.start`, `presentation.finish`) en `audit_log`.

## Tiempo real sin datos sensibles

El canal de Supabase Realtime es público (`event:<eventId>`) y el evento de broadcast es `event`. El payload es **estrictamente** un aviso:

```json
{ "type": "presentation.started", "eventId": "<uuid>", "executionId": "<uuid>", "at": "<iso8601>" }
```

No contiene nombres, asignaciones ni resultados de terceros (RR-07). El cliente **no usa el payload como dato**: solo valida que tenga la forma esperada y vuelve a pedir su estado, que es individualizado por el servidor.

- Emisión: `server/utils/realtime.ts` usa `channel.httpSend()` (broadcast REST). No deja suscripciones abiertas en el servidor y **nunca lanza**: un fallo de Realtime no puede tumbar la acción de administración.
- Recepción: `app/composables/useEventSignals.ts` valida el payload con `parsePresentationSignal` (parser estricto: un shape desconocido se ignora).
- **Fallback**: además de Realtime, la vista sondea cada 4 s y recarga al recuperar el foco o al volver a ser visible. Si Realtime no está disponible, la pantalla sigue funcionando.

## Rendimiento

Cada consulta a Supabase cuesta entre 350 y 550 ms (la región del proyecto está lejos), así que el endpoint del participante está optimizado:

- Las consultas independientes (evento + inscripción) van en paralelo.
- La ejecución y la presentación del participante se leen con **un único `embed` de PostgREST** (`getParticipantPresentationBundle`), junto con el nombre del destinatario cuando la fase es `revealed`.
- `startParticipantSpin` reutiliza el contexto ya resuelto y devuelve la fila realmente escrita por el compare-and-set (no vuelve a resolver el contexto).

En el cliente la recarga **no** usa `useAsyncData.refresh()`: con `dedupe: 'cancel'` cada nueva llamada aborta la anterior y **descarta su respuesta**, de modo que con el sondeo periódico las respuestas correctas nunca se aplicaban y la pantalla se quedaba en `spinning` para siempre. La vista usa `$fetch` con un `ref` propio y un guard `inFlight` que garantiza que solo hay una recarga en vuelo.

## Amenazas y mitigaciones

| Amenaza | Mitigación |
| --- | --- |
| Un participante pide el resultado de otro | El servidor ignora cualquier identificador del cliente y filtra por el `member id` de la sesión; la consulta de la asignación está filtrada por `giver_member_id` |
| Filtrar datos por el canal público | El payload solo lleva ids y marcas de tiempo; los resultados se piden por HTTP con sesión |
| Inyección de datos por un broadcast manipulado | El parser es estricto y descarta cualquier payload con una forma desconocida |
| Dos clics a la vez duplican la animación | Compare-and-set sobre `presentation_status = 'ready'` |
| Cierre del evento con participantes sin revelar | `finish_presentation` lo rechaza salvo `force` explícito (RR-09) |
| Un participante se queda fuera durante su turno | `reveal_at` está persistido; al volver se recupera el estado y se revela (RR-08) |
| Un evento antiguo sigue “vivo” | La nueva ejecución invalida la anterior (`is_current`) y el broadcast `draw.executed` invalida las vistas (RR-10) |

## Pruebas

- `tests/unit/presentation-state.test.ts`: 15 casos sobre la máquina de estados pura (incluida la recuperación tras vencer `reveal_at`).
- `tests/e2e/presentation.spec.ts`: recorrido completo con **dos navegadores simultáneos**:
  1. el participante espera la presentación sin ver datos ajenos;
  2. el administrador inicia la presentación y los dos participantes la reciben;
  3. la ruleta revela únicamente el resultado propio;
  4. una desconexión a mitad de ruleta se recupera;
  5. las señales de tiempo real no llevan datos de terceros;
  6. el administrador ve los revelados y puede finalizar el evento.
- `scripts/db-check.ts` y `scripts/db-test.ts` verifican el enum, los constraints y las funciones `start_presentation` / `finish_presentation`.
