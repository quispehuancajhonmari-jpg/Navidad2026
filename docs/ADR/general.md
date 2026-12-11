# 6. TECHNICAL DECISIONS / ADR

## ADR-001. Arquitectura general

**Decisión:** Arquitectura web cliente-servidor.

La aplicación utilizará una arquitectura moderna con frontend desacoplado de los servicios de datos y autenticación.

## ADR-002. Stack tecnológico

Stack propuesto:

| Capa                | Tecnología                                        |
| ------------------- | ------------------------------------------------- |
| Frontend            | Nuxt + Vue                                        |
| Lenguaje            | TypeScript                                        |
| Estilos             | Tailwind CSS                                      |
| Backend y servicios | Supabase                                          |
| Base de datos       | PostgreSQL                                        |
| Autenticación       | Supabase Auth, con adaptación al modelo de acceso |
| Tiempo real         | Supabase Realtime                                 |
| Hosting frontend    | Vercel                                            |
| Aplicación móvil    | PWA                                               |

Las versiones concretas y las cuotas de los planes gratuitos deberán verificarse antes del despliegue.

## ADR-003. Identidad individual y contraseña familiar compartida

**Decisión funcional:** Cada participante tendrá una identidad individual, pero utilizará la contraseña compartida de su familia.

La autenticación deberá resolver el identificador individual y validar la credencial correspondiente a su familia.

La identidad individual es necesaria para que el backend pueda autorizar consultas específicas y evitar que una sesión tenga acceso general a los resultados del evento.

**Orientación técnica:** Mantener identidades individuales en Supabase Auth y desarrollar una capa segura de acceso que permita asociar el identificador personal con la credencial familiar.

Una alternativa de implementación consiste en utilizar identificadores internos únicos para las cuentas y autenticar mediante una operación de servidor controlada. La creación de cuentas y el restablecimiento de contraseñas deberán realizarse mediante operaciones administrativas protegidas.

Antes de producción se deberá validar el flujo completo con un prototipo, incluyendo:

- Inicio de sesión de dos integrantes de una misma familia.
- Autenticación con identificadores distintos y una contraseña familiar común.
- Cambio de contraseña familiar.
- Revocación o renovación de sesiones cuando corresponda.
- Recuperación de cuenta.
- Aislamiento de resultados individuales.

La clave de servicio de Supabase nunca deberá exponerse en el navegador.

**Limitación de seguridad aceptada:** Como los integrantes comparten una contraseña, cualquier integrante que conozca el identificador de otro podrá intentar suplantarlo. Por tanto, no existe una separación real de privacidad entre miembros de una misma familia bajo este modelo.

La autorización individual del backend sigue siendo obligatoria, pero no elimina el riesgo inherente a las credenciales compartidas.

## ADR-004. Persistencia de familias

**Decisión:** Las familias serán entidades permanentes.

No se duplicarán automáticamente cada año. Los administradores podrán modificar su composición y reutilizarlas en nuevos eventos.

La pertenencia familiar se registrará en EVENT_MEMBERS para conservar la relación utilizada en cada edición.

## ADR-005. Administradores globales

**Decisión:** Existirán tres administradores con acceso global.

Cada administrador tendrá credenciales individuales y robustas.

No se implementará una asignación administrativa independiente por evento.

## ADR-006. Ejecución centralizada del sorteo

**Decisión:** El sorteo será procesado en el backend.

La asignación deberá estar calculada, validada y almacenada antes de iniciar la experiencia visual.

La interfaz nunca será responsable de decidir los destinatarios.

## ADR-007. Prevención de ejecuciones simultáneas

**Decisión:** Se utilizarán mecanismos transaccionales y de concurrencia en el backend.

Se deberá impedir que dos administradores inicien simultáneamente ejecuciones incompatibles para el mismo evento.

La operación deberá contemplar:

- Bloqueo o control transaccional.
- Idempotencia de solicitudes.
- Validación del estado del evento.
- Registro de quién inició la ejecución.

## ADR-008. Ruletas individuales

**Decisión:** Cada participante visualizará una ruleta individual.

Las ruletas no realizarán el sorteo. Solamente presentarán una asignación ya almacenada.

Cada participante tendrá un tiempo aleatorio de animación generado y persistido antes de iniciar la presentación.

## ADR-009. Comunicación en tiempo real

**Decisión:** Utilizar Supabase Realtime para comunicar el inicio y los estados generales de presentación.

Los mensajes broadcast no incluirán asignaciones privadas.

Cada resultado se consultará mediante una operación autenticada y autorizada en el backend.

## ADR-010. Recuperación de desconexiones

**Decisión:** El estado de presentación será persistente.

Al reconectarse, el participante consultará el estado de su ejecución y continuará desde la etapa correspondiente, sin depender de que haya recibido todos los mensajes en tiempo real.

## ADR-011. Historial de ejecuciones

**Decisión:** Cada sorteo generará un registro independiente.

Una ejecución nueva reemplazará a la anterior como vigente, pero no eliminará su información histórica.

## ADR-012. PWA

**Decisión:** La aplicación será instalable como PWA en dispositivos compatibles.

La experiencia principal deberá funcionar mediante navegador y ofrecer una interfaz adaptada a pantallas móviles.

---
