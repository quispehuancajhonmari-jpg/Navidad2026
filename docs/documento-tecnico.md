Documento de Arquitectura de Software
Proyecto Amigo Secreto
Campo Valor
Proyecto Amigo Secreto
Documento Arquitectura de Software
Versión 1.0
Estado Propuesta técnica base aprobada para iniciar implementación
Fecha 11 de diciembre de 2026
Especificación funcional de referencia Amigo Secreto v1.1

1. Propósito
   Este documento define la arquitectura técnica inicial de Amigo Secreto:
   una aplicación web progresiva para administrar eventos familiares de
   Amigo Secreto, registrar participantes, ejecutar sorteos centralizados y
   revelar individualmente los resultados.

Su objetivo es establecer límites entre componentes, responsabilidades,
flujos de datos, decisiones tecnológicas y requisitos de seguridad antes
de comenzar la implementación.

Este documento complementa la especificación funcional v1.1. No
sustituye el modelo relacional definitivo, las migraciones, las
políticas RLS ni los contratos detallados de API. 2. Alcance arquitectónico
La arquitectura contempla:

- Aplicación web responsive y PWA.
- Tres administradores globales con acceso a todos los eventos.
- Identidades individuales para participantes.
- Una contraseña propia por familia, compartida entre sus integrantes.
- Familias persistentes entre eventos y modificables por
  administradores.
- Inscripciones de participantes independientes por evento.
- Sorteo calculado en el servidor.
- Asignaciones uno-a-uno con restricciones de negocio.
- Ruletas individuales exclusivamente visuales.
- Comunicación en tiempo real sin transmitir asignaciones privadas.
- Persistencia del estado y recuperación tras desconexiones.
- Historial de ejecuciones.
  Quedan fuera del alcance inicial las listas de deseos, chat,
  recomendaciones de regalos, integración obligatoria con WhatsApp y
  aplicación Android nativa.

3. Principios de arquitectura
1. Servidor como autoridad: las operaciones sensibles y las reglas
   de negocio se ejecutan o validan en el servidor.
1. Cliente no confiable: la interfaz no determina permisos ni
   asignaciones.
1. Privacidad por identidad: cada sesión consulta únicamente los
   datos autorizados para su identidad.
1. Persistencia antes de presentación: el sorteo se almacena y
   valida antes de iniciar las animaciones.
1. Historial inmutable en la práctica: nuevas ejecuciones no borran
   las anteriores.
1. Separación de responsabilidades: interfaz, lógica de aplicación,
   persistencia y comunicación tienen límites definidos.
1. Dependencias mínimas: incorporar una biblioteca solo cuando
   resuelva una necesidad concreta.
1. Configuración reproducible: versiones y dependencias quedan
   registradas mediante pnpm y pnpm-lock.yaml.
1. Stack tecnológico aprobado
   Capa Tecnología Responsabilidad
   Framework web Nuxt 4 Aplicación,
   renderizado, rutas y
   servidor

UI Vue 3 Componentes e interfaz
reactiva

Lenguaje TypeScript Tipado estático

Estilos Tailwind CSS 4 Sistema de estilos
responsive

Backend gestionado Supabase Servicios de datos,
autenticación y tiempo
real

Base de datos PostgreSQL Persistencia
relacional,
transacciones y
restricciones

Comunicación en tiempo Supabase Realtime Señales de inicio y
real estados no sensibles

Hosting Vercel Despliegue de Nuxt

Gestor de paquetes pnpm Instalación
reproducible

Pruebas unitarias Vitest Pruebas de lógica

Pruebas de navegador Playwright Pruebas end-to-end
PWA @vite-pwa/nuxt Manifiesto, instalación
y service worker
4.1. Runtime y versiones
La versión exacta de cada dependencia deberá resolverse durante la
instalación, comprobarse mediante pruebas y quedar fijada en
pnpm-lock.yaml.

Como línea inicial se propone Node.js 24 LTS, pnpm 12.x y versiones
estables compatibles de Nuxt 4, Vue 3, TypeScript, Tailwind CSS 4,
Supabase JS 2, Vitest y Playwright.

No se debe interpretar esta referencia como garantía de compatibilidad
entre cualquier versión futura. Antes de actualizar dependencias
principales se ejecutarán typecheck, pruebas unitarias, pruebas
end-to-end y build. 5. Vista general de arquitectura

```mermaid
flowchart TB
    U[Participante o administrador]
    PWA[Cliente web / PWA<br/>Nuxt + Vue + TypeScript]
    N[Nuxt Server<br/>API y lógica de aplicación]
    AUTH[Supabase Auth<br/>Identidad y sesiones]
    RT[Supabase Realtime<br/>Señales no sensibles]
    DB[(PostgreSQL<br/>Datos, transacciones y RLS)]

    U --> PWA
    PWA -->|Solicitudes autenticadas| N
    N --> AUTH
    N -->|Lecturas y escrituras autorizadas| DB
    N -->|Publica señal de inicio/estado| RT
    RT -->|Evento no sensible| PWA
    PWA -->|Consulta individual autenticada| N
```

5.1. Responsabilidades por capa
Cliente web / PWA - Renderizar páginas y componentes. - Recoger
entradas del usuario. - Mostrar estados de carga, error y éxito. -
Presentar la ruleta individual. - Recibir señales de tiempo real. -
Consultar el estado persistido después de una reconexión. - No calcular
asignaciones ni decidir permisos.

Nuxt Server - Exponer endpoints de aplicación. - Validar entradas. -
Aplicar autorización. - Orquestar casos de uso. - Ejecutar operaciones
sensibles. - Controlar concurrencia e idempotencia. - Consultar y
modificar datos mediante servicios de servidor. - Publicar eventos no
sensibles en Realtime.

Supabase Auth - Gestionar identidades y sesiones según el diseño de
autenticación que se valide. - No se debe asumir que el modelo de
contraseña familiar compartida queda resuelto de forma nativa.

PostgreSQL - Almacenar usuarios, familias, eventos, inscripciones,
ejecuciones, asignaciones y presentaciones. - Aplicar restricciones de
integridad. - Ejecutar operaciones transaccionales. - Aplicar RLS donde
corresponda.

Supabase Realtime - Notificar inicio y cambios de estado no
sensibles. - No transportar asignaciones completas ni resultados
privados. 6. Organización del código
Estructura propuesta:
amigo-secreto/
├── app/
│ ├── assets/
│ │ └── css/
│ │ └── main.css
│ ├── components/
│ ├── composables/
│ ├── layouts/
│ ├── middleware/
│ ├── pages/
│ └── types/
├── server/
│ ├── api/
│ ├── middleware/
│ ├── services/
│ ├── repositories/
│ └── utils/
├── shared/
│ ├── schemas/
│ ├── types/
│ └── constants/
├── public/
│ └── icons/
├── supabase/
│ ├── migrations/
│ ├── tests/
│ └── seed.sql
├── tests/
│ ├── unit/
│ └── e2e/
├── .env.example
├── .gitignore
├── .npmrc
├── nuxt.config.ts
├── package.json
└── pnpm-lock.yaml
6.1. Convenciones

- app/pages: páginas y rutas de interfaz.
- app/components: componentes visuales reutilizables.
- app/composables: lógica reutilizable del cliente.
- app/middleware: controles de navegación del cliente; no sustituyen
  autorización del servidor.
- server/api: endpoints HTTP.
- server/services: casos de uso y reglas de aplicación.
- server/repositories: acceso a persistencia.
- server/utils: utilidades exclusivamente de servidor.
- shared/schemas: validaciones compartidas, por ejemplo con Zod.
- shared/types: tipos compartidos.
- supabase/migrations: cambios versionados del esquema.
- supabase/tests: pruebas de base de datos y políticas.
- tests/unit: pruebas unitarias.
- tests/e2e: pruebas de flujos completos.
  Las páginas no deberán contener consultas privilegiadas ni lógica
  central del sorteo. Los endpoints no deberán duplicar reglas de negocio:
  deberán delegar en servicios.

7. Módulos funcionales
   Módulo Responsabilidad
   Autenticación Inicio y cierre de sesión, sesión y recuperación
   Usuarios Identidades y perfiles
   Familias Administración de familias y credenciales compartidas
   Eventos Creación y configuración de eventos
   Participantes Inscripciones y snapshots por evento
   Sorteos Ejecuciones, validación y asignaciones
   Presentación Duraciones, estados y revelación individual
   Tiempo real Publicación y recepción de señales
   Auditoría Registro de operaciones administrativas relevantes

Los módulos son límites lógicos. No implican desplegar microservicios
independientes. 8. Diseño de autenticación
8.1. Requisito funcional
Cada participante tendrá una identidad individual, pero los integrantes
de una misma familia compartirán una contraseña familiar propia de esa
familia. Los tres administradores tendrán credenciales individuales y
robustas.
8.2. Riesgo inherente
Cualquier integrante que conozca el identificador de otro integrante de
su familia podría intentar suplantarlo utilizando la contraseña
compartida. Por tanto, el sistema no puede garantizar privacidad real
entre integrantes de una misma familia bajo este modelo.

La autorización por identidad sigue siendo necesaria para limitar el
acceso a datos de otras familias y a funciones administrativas, pero no
elimina el riesgo de suplantación dentro de la familia.
8.3. Prototipo obligatorio antes de producción
No se debe implementar una autenticación propia improvisada ni almacenar
contraseñas en texto plano.

Antes de cerrar el diseño se deberá construir una prueba técnica que
valide:

1. Dos cuentas distintas pertenecientes a una misma familia.
2. Inicio de sesión de ambas con la misma contraseña familiar.
3. Sesiones individuales asociadas a identidades diferentes.
4. Consulta autorizada de resultados individuales.
5. Cambio de contraseña familiar.
6. Invalidación o renovación de sesiones cuando corresponda.
7. Recuperación de acceso.
8. Protección contra enumeración de usuarios y ataques de fuerza bruta.
   Se evaluará Supabase Auth con una capa de servidor que resuelva el
   identificador personal y la credencial familiar. La viabilidad de ese
   flujo deberá comprobarse con las capacidades y limitaciones reales de
   Supabase Auth y SSR.

Si el enfoque no permite cumplir los requisitos de seguridad y
operación, se revisará la decisión antes de construir el resto del
sistema.
8.4. Secretos

- La clave pública/publishable puede utilizarse en el cliente con RLS
  correctamente configurado.
- Las claves secretas o de servicio solo podrán utilizarse en
  servidor.
- Ninguna clave privilegiada se incluirá en variables NUXT*PUBLIC*\*.
- Los secretos no se guardarán en Git.
- Los logs no deberán registrar contraseñas, tokens ni secretos.

9. Autorización y seguridad de datos
   9.1. Principios

- Denegar por defecto.
- Validar identidad y permisos en cada operación privada.
- Aplicar RLS a las tablas expuestas a clientes.
- Mantener las operaciones privilegiadas en servidor.
- Validar entradas en el servidor, incluso si el cliente ya las
  validó.
- No confiar en IDs enviados por el cliente sin comprobar pertenencia
  y autorización.
- No enviar datos privados en broadcasts.
  9.2. Roles
  Administrador global - Gestiona todos los eventos. - Gestiona
  familias y participantes. - Puede iniciar ejecuciones. - Puede consultar
  el historial.

Participante - Consulta información autorizada de sus eventos. -
Consulta su propio resultado. - No administra usuarios, familias ni
sorteos.

La comprobación del rol administrativo debe realizarse en servidor y no
depender de un valor modificable desde el navegador.
9.3. RLS
Las políticas RLS se diseñarán junto con el esquema relacional. No se
debe habilitar acceso indiscriminado a tablas por comodidad.

Las tablas con asignaciones deberán protegerse especialmente. Si se usa
una función privilegiada o una clave de servicio para una operación,
deberá validar explícitamente la identidad y el alcance de la solicitud. 10. Modelo de datos conceptual
Entidades principales:

- users: identidad de las cuentas.
- profiles: información personal.
- families: familias persistentes.
- family_credentials: hash de la contraseña familiar.
- events: eventos anuales.
- event_members: inscripción y pertenencia familiar dentro de un
  evento.
- draw_executions: historial de ejecuciones.
- assignments: asignaciones de cada ejecución.
- draw_presentations: estado y tiempos de la ruleta individual.
  10.1. Decisiones de modelado
- Las familias persisten entre eventos.
- La pertenencia de un participante a una familia se registra por
  evento.
- Los datos necesarios para reconstruir un evento se guardan como
  snapshots.
- Las ejecuciones históricas no se eliminan al repetir el sorteo.
- Una ejecución nueva sustituye a la anterior como vigente.
- Las asignaciones siempre pertenecen a una ejecución concreta.
  10.2. Restricciones conceptuales
- Un usuario no tendrá más de una inscripción activa en el mismo
  evento.
- Una ejecución no podrá tener dos asignaciones para el mismo emisor.
- Una ejecución no podrá asignar el mismo destinatario a dos emisores.
- Un participante no podrá asignarse a sí mismo.
- Emisor y destinatario deberán pertenecer al mismo evento.
- La ejecución deberá cumplir la regla uno-a-uno antes de publicarse.
  El diseño SQL definitivo deberá traducir estas reglas a claves foráneas,
  índices, restricciones y validaciones transaccionales.

11. Arquitectura del sorteo
    11.1. Flujo principal

```mermaid
sequenceDiagram
    actor Admin as Administrador
    participant API as Nuxt Server
    participant DB as PostgreSQL
    participant RT as Realtime
    participant Client as Clientes participantes

    Admin->>API: Solicitar ejecución
    API->>API: Validar rol y solicitud
    API->>DB: Iniciar operación transaccional
    DB->>DB: Bloquear evento y validar estado
    DB->>DB: Crear ejecución y asignaciones
    DB->>DB: Validar restricciones
    DB->>DB: Guardar presentaciones
    DB-->>API: Confirmar transacción
    API->>RT: Publicar señal de inicio
    RT-->>Client: Notificación no sensible
    Client->>API: Consultar estado individual
    API->>DB: Obtener presentación autorizada
    DB-->>API: Estado individual
    API-->>Client: Estado permitido
```

11.2. Reglas del algoritmo

- Procesar conjuntamente a todos los participantes inscritos.
- Cada participante recibe exactamente un destinatario.
- Cada participante aparece exactamente una vez como destinatario.
- Nadie se asigna a sí mismo.
- Las familias no afectan el algoritmo.
- Maximizar las asignaciones entre categorías de género diferentes
  cuando sea matemáticamente posible.
- La categoría no especificada no impone restricción.
- Permitir excepciones cuando no exista solución que satisfaga todas
  las preferencias.
- No impedir repetir asignaciones de años anteriores.
- Permitir cantidades pares e impares.
  El algoritmo deberá devolver una asignación candidata y un informe de
  validación. Solo una asignación válida podrá persistirse como ejecución
  publicable.
  11.3. Concurrencia e idempotencia
  Cualquiera de los tres administradores podrá iniciar el sorteo, pero no
  deberán existir ejecuciones incompatibles simultáneas para el mismo
  evento.

La implementación deberá utilizar una estrategia transaccional de
bloqueo o control de concurrencia, más una clave de idempotencia para
evitar duplicados por reintentos de red.
11.4. Repetición del sorteo
Una nueva ejecución: 1. Se registra como una nueva ejecución. 2. Se
convierte en la ejecución vigente. 3. Conserva la ejecución anterior. 4.
Genera nuevas asignaciones y presentaciones. 5. Requiere una advertencia
administrativa si los resultados anteriores pudieron haberse revelado.

La política exacta de repetición después de revelaciones deberá
definirse en la lógica de producto y en el procedimiento operativo. 12. Arquitectura de ruletas y tiempo real
12.1. Separación entre sorteo y animación
El sorteo real se ejecuta en backend y se almacena antes de cualquier
animación.

La ruleta: - No calcula destinatarios. - No modifica asignaciones. - No
recibe asignaciones de otros participantes. - Solo presenta visualmente
el estado correspondiente al usuario autenticado.
12.2. Datos de presentación
Por participante y ejecución se almacenará: - Duración de animación. -
Momento o condición de revelación. - Estado de presentación. - Inicio y
finalización, si aplica.

Los tiempos aleatorios se generarán una sola vez y persistirán para que
la experiencia pueda reconstruirse después de una desconexión.
12.3. Realtime
Realtime se utilizará para señales como: - Ejecución iniciada. -
Presentación habilitada. - Cambio general de estado. - Finalización
general.

No se transmitirán asignaciones ni destinatarios en mensajes broadcast.
12.4. Recuperación
Al cargar o reconectar, el cliente consultará el estado actual mediante
un endpoint autenticado. No dependerá exclusivamente de mensajes
Realtime que pudo haber perdido.

El servidor será la autoridad sobre el estado de presentación y la
disponibilidad del resultado. 13. API de aplicación
Los endpoints siguientes son una propuesta de organización, no contratos
finales.
Método Ruta conceptual Acceso Propósito
POST /api/auth/login Público con Inicio de sesión
límites

POST /api/auth/logout Autenticado Cierre de sesión

GET /api/auth/session Autenticado Estado de sesión

GET /api/events Autenticado Eventos visibles

POST /api/events Administrador Crear evento

GET /api/events/:id Autorizado Detalle de evento

POST /api/events/:id/members Administrador Inscribir
participante

POST /api/families Administrador Crear familia

PATCH /api/families/:id Administrador Modificar familia

POST /api/families/:id/reset-password Administrador Restablecer
contraseña
familiar

POST /api/events/:id/draw-executions Administrador Iniciar sorteo

GET /api/events/:id/draw-status Participante Estado de
autorizado presentación

GET /api/me/assignments/:executionId Participante Consultar
autorizado resultado propio
GET /api/events/:id/draw-executions Administrador Historial
Todos los endpoints deberán definir esquemas de entrada, respuestas,
errores, autenticación y autorización antes de considerarse terminados. 14. PWA y caché
La aplicación será instalable en dispositivos compatibles.

La PWA podrá almacenar en caché recursos estáticos necesarios para la
interfaz. No deberá almacenar respuestas privadas de autenticación,
resultados, asignaciones ni datos personales mediante estrategias de
caché públicas.

Se utilizará una estrategia de actualización controlada para evitar que
una actualización inesperada interrumpa una revelación en curso.

La instalación PWA no implica que todas las funciones estén disponibles
sin conexión. La autenticación, la consulta del resultado y la
sincronización requieren conectividad. 15. Dependencias
15.1. Aplicación
Paquete Uso
nuxt Framework principal
vue UI reactiva
typescript Tipado
@supabase/supabase-js Cliente Supabase
@supabase/ssr Integración SSR/cookies a validar
zod Validación de datos
tailwindcss Estilos
@tailwindcss/vite Integración Tailwind 4
lucide-vue-next Iconografía
@vite-pwa/nuxt PWA
15.2. Desarrollo y pruebas
Paquete Uso
supabase CLI local
vitest Pruebas unitarias
@nuxt/test-utils Pruebas de Nuxt
@playwright/test Pruebas de navegador
15.3. Dependencias deliberadamente excluidas
No se incorporarán inicialmente: - Prisma, porque se priorizan
migraciones SQL y capacidades nativas de PostgreSQL. - Axios, porque
fetch y las herramientas de Nuxt son suficientes. - Socket.IO, porque
Supabase Realtime cubre la necesidad prevista. - Express o NestJS,
porque Nuxt proporciona la capa de servidor. - Pinia, salvo que aparezca
una necesidad real de estado cliente más compleja. - GSAP o Motion,
hasta demostrar que las animaciones CSS no son suficientes. - Una
biblioteca UI completa, para evitar peso y restricciones visuales
innecesarias. 16. Configuración del entorno
16.1. Herramientas

- Node.js 24 LTS, dentro de una versión compatible con Nuxt.
- pnpm 12.x.
- Git.
- Visual Studio Code u otro editor compatible.
- Supabase CLI.
- Navegadores de Playwright.
  La versión exacta de Node y pnpm se documentará y se mantendrá
  consistente entre desarrollo y CI.
  16.2. Variables de entorno
  Ejemplo conceptual:
  NUXT_PUBLIC_SUPABASE_URL=https://PROJECT.supabase.co
  NUXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_REPLACE_ME

# Solo servidor; nunca usar prefijo NUXT*PUBLIC*

NUXT_SUPABASE_SECRET_KEY=

NODE_ENV=development
El archivo .env real estará ignorado por Git. Se versionará
.env.example sin secretos.
16.3. Configuración de Nuxt
La configuración deberá: - Registrar Tailwind CSS 4 mediante el plugin
de Vite. - Registrar @vite-pwa/nuxt. - Configurar runtimeConfig para
separar variables públicas y privadas. - Activar TypeScript estricto. -
Definir metadatos de aplicación. - Mantener la PWA deshabilitada en
desarrollo hasta que se pruebe expresamente. 17. Estrategia de pruebas
17.1. Unitarias

- Validación de esquemas.
- Reglas de negocio.
- Algoritmo de asignación.
- Casos pares e impares.
- Categorías de género.
- Excepciones.
- Generación y validación de tiempos de presentación.
  17.2. Integración
- Repositorios y servicios.
- Transacciones.
- Restricciones de base de datos.
- Políticas RLS.
- Autenticación.
- Restablecimiento de contraseña familiar.
- Idempotencia y concurrencia.
  17.3. End-to-end
- Inicio de sesión.
- Administración de familias.
- Creación de eventos.
- Inscripción de participantes.
- Ejecución del sorteo.
- Revelación individual.
- Desconexión y recuperación.
- Repetición del sorteo.
- Uso desde móvil.
  17.4. Criterios mínimos de aceptación técnica
- Ningún participante puede consultar asignaciones ajenas.
- Ningún participante puede ejecutar sorteos.
- No existen autoasignaciones.
- Cada emisor y destinatario aparece exactamente una vez por
  ejecución.
- No se publica una ejecución inválida.
- No se crean ejecuciones duplicadas por reintentos.
- La desconexión no destruye el estado persistido.
- Los secretos no aparecen en el cliente.
- El build y las pruebas automatizadas pasan.

18. Despliegue y operación
    18.1. Entornos
    Desarrollo - Datos ficticios. - Supabase local o proyecto separado
    de desarrollo. - Pruebas frecuentes.

Preproducción - Configuración similar a producción. - Cuentas de
prueba. - Validación de autenticación, Realtime y PWA.

Producción - Proyecto Supabase definitivo. - Dominio o subdominio
configurado. - Secretos de producción. - Políticas RLS revisadas. -
Respaldo y recuperación definidos.
18.2. Despliegue

- Vercel alojará la aplicación Nuxt.
- Supabase proporcionará PostgreSQL, Auth y Realtime.
- GitHub será el repositorio y origen de despliegues.
- Los servicios gratuitos se evaluarán según cuotas, límites y
  condiciones vigentes antes de producción.
  18.3. Migraciones
  Todo cambio de esquema deberá incorporarse como migración versionada. No
  se realizarán modificaciones manuales en producción que no estén
  representadas en el repositorio.
  18.4. Observabilidad
  Se registrarán errores y eventos operativos relevantes sin incluir
  contraseñas, tokens, asignaciones privadas ni información personal
  innecesaria.

Se deberá poder identificar: - Quién inició una ejecución. - Qué
ejecución se creó. - Si la transacción terminó correctamente. - Si hubo
fallos de presentación o comunicación. - Si una ejecución fue
reemplazada por otra. 19. Riesgos técnicos y mitigaciones
Riesgo Mitigación
Contraseña compartida permite Riesgo aceptado; documentarlo,
suplantación entre familiares limitar alcance y mantener
identidad individual

Incompatibilidad del flujo familiar Prototipo obligatorio antes de
con Supabase Auth desarrollar módulos dependientes

Exposición de resultados Consultas individuales autenticadas
y RLS

Claves privilegiadas expuestas Secretos exclusivamente en servidor

Sorteos simultáneos Transacción, bloqueo e idempotencia

Desconexión durante ruleta Estado persistido y recuperación

Repetición después de revelaciones Advertencia y procedimiento
administrativo

Límites del plan gratuito Revisar cuotas y condiciones antes
de producción
Actualización PWA durante el evento Actualización controlada y caché
restringida 20. Fases de implementación

1. Fundación: repositorio, Nuxt, TypeScript, Tailwind, pnpm y
   pruebas.
2. Prototipo de autenticación: identidad individual y contraseña
   familiar compartida.
3. Diseño de datos: esquema PostgreSQL, migraciones, RLS y
   snapshots.
4. Módulos administrativos: usuarios, familias, eventos y
   participantes.
5. Motor de sorteo: algoritmo, transacciones y pruebas.
6. Presentación: estados individuales, Realtime y recuperación.
7. PWA: instalación, caché y actualización.
8. Preproducción: seguridad, pruebas integrales y rendimiento.
9. Producción: despliegue, monitoreo y operación.
10. Decisiones pendientes de validación técnica
    Estas cuestiones no cambian el alcance funcional aprobado, pero deben
    resolverse mediante prototipos o diseño detallado:
11. Mecanismo definitivo de autenticación compatible con identidad
    individual y contraseña familiar compartida.
12. Política exacta de renovación o revocación de sesiones tras cambiar
    una contraseña familiar.
13. Diseño final de RLS y funciones privilegiadas.
14. Contratos definitivos de API.
15. Estrategia exacta de bloqueo e idempotencia del sorteo.
16. Política de repetición del sorteo cuando ya hubo revelaciones.
17. Límites de planes y proveedores en el momento del despliegue.
18. Cierre
    La arquitectura propuesta es un monolito modular con servicios
    gestionados: Nuxt concentra la aplicación y su lógica de servidor,
    mientras Supabase proporciona PostgreSQL, autenticación y tiempo real.

Esta solución evita la complejidad de microservicios y de un backend
independiente, mantiene una separación clara de responsabilidades y es
adecuada para el alcance inicial de aproximadamente 70 participantes.

La primera prueba técnica obligatoria será el modelo de autenticación
familiar. No se deberá avanzar a producción ni asumir resuelto ese
requisito hasta demostrar que el flujo cumple las necesidades
funcionales y los controles de seguridad definidos.
Fin del documento --- Arquitectura de Software v1.0
