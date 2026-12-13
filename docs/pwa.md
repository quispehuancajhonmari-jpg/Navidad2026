# Fase 6 — PWA, responsive y accesibilidad

Alcance: que la aplicación se pueda **instalar** en Android (y guardar en la pantalla de inicio en iOS), que sea **usable en el móvil** en todo el recorrido (participante y administración) y que la actualización de la app esté **bajo control del usuario**, sin cachear nunca datos privados.

- Configuración: `nuxt.config.ts` (`pwa` y `routeRules`), `vercel.json`.
- Cliente: `app/components/PwaManager.vue`, `app/components/InstallAppButton.vue`, `app/composables/usePresentationActivity.ts`, `shared/utils/pwa.ts`.
- Página offline: `public/offline.html` y el alias `server/routes/offline.get.ts`.
- Iconos: `scripts/generate-pwa-icons.ts` (`pnpm pwa:icons`).
- Verificación de artefactos: `scripts/pwa-check.ts` (`pnpm pwa:check`).
- Pruebas: `tests/unit/pwa.test.ts` (22 casos) y `tests/e2e/pwa.spec.ts` (4 casos, opt-in contra un build de producción).

## Configuración

El módulo `@vite-pwa/nuxt` (v2) genera el manifest y el service worker en **tiempo de build**. En desarrollo está desactivado (`pwa.devOptions.enabled = false`): el service worker solo se prueba con `pnpm build` + `pnpm preview` o contra el despliegue HTTPS.

| Decisión | Valor | Motivo |
| --- | --- | --- |
| Registro | `registerType: 'prompt'` | Una versión nueva queda **esperando**; nunca se recarga la página sola. |
| Instalación | `client.installPrompt: 'amigo-secreto:install-prompt'` | El navegador ofrece el prompt y la UI puede lanzarlo. La clave de descarte se renombró para desbloquear los dispositivos que hubieran descartado un aviso antiguo. |
| Actualización periódica | `periodicSyncForUpdates: 0` | Sin comprobaciones en segundo plano; el aviso llega al abrir la app. |
| Precache | `globPatterns: ['**/*.{js,css,svg,ico,png,webp,woff,woff2}']` | Solo activos estáticos del build. Nunca HTML de páginas. |
| `includeAssets` | `['offline.html']` | Es el único archivo que el glob excluye a propósito. |
| `navigateFallback` | `undefined` | El módulo inyecta `/` por defecto; el fallback real va por `precacheFallback`. |
| Navegación | `NetworkOnly` + `precacheFallback.fallbackURL: '/offline'` | Sin red se sirve la página estática; con red siempre se pide al servidor. |
| API y Supabase | `NetworkOnly` para `/api/**` y `*.supabase.co` | Ninguna respuesta autenticada entra en Cache Storage. |

El manifest declara `id`, `scope` y `start_url` en `/`, `display: standalone`, colores de marca (`#047857` / `#f8faf8`), iconos `any` 192/512, un icono `maskable` 512, el SVG y dos atajos (Inicio y Administración).

`app/app.vue` monta `<NuxtPwaManifest />`. En la v2 del módulo ese componente es el que inyecta `<link rel="manifest">` en el `<head>`; sin él el manifest se sirve pero el navegador no lo descubre, `beforeinstallprompt` nunca se dispara y el botón de instalación solo puede caer en los pasos manuales.

### Cabeceras de producción

`routeRules` sirve `/sw.js`, `/manifest.webmanifest` y `/offline.html` con las cabeceras correctas también en el servidor Node. `vercel.json` las repite para el despliegue en Vercel:

- `/sw.js`: `Cache-Control: no-cache, no-store, must-revalidate` y `Service-Worker-Allowed: /`.
- `/manifest.webmanifest`: `application/manifest+json`, revalidación obligatoria.
- `/offline.html`: sin caché (el service worker ya lo precarga).
- Iconos, `apple-touch-icon.png` y `favicon-32.png`: caché pública de un día.

## Iconos

`pnpm pwa:icons` renderiza `public/icon.svg` con el Chromium que ya instala Playwright; no añade dependencias. Genera:

| Archivo | Tamaño | Fondo |
| --- | --- | --- |
| `public/icons/icon-192.png` | 192×192 | transparente (`any`) |
| `public/icons/icon-512.png` | 512×512 | transparente (`any`) |
| `public/icons/maskable-512.png` | 512×512 | `#047857`, 10 % de margen seguro |
| `public/apple-touch-icon.png` | 180×180 | `#047857`, 8 % de margen |
| `public/favicon-32.png` | 32×32 | transparente |

Los PNG se versionan en `public/`; el script solo se vuelve a ejecutar si cambia el SVG de marca.

## Service worker y caché

```
sw.js (Workbox generateSW)
├── precache: _nuxt/*.js, *.css, iconos, manifest, /offline, latest.json
├── runtime: /api/** y *.supabase.co  → NetworkOnly (sin caché)
└── runtime: navegación              → NetworkOnly + fallback precacheado /offline
```

El **único** HTML precacheado es la página offline. Las páginas de la app se piden siempre al servidor, de modo que un resultado de sorteo o una sesión nunca se sirven desde una copia local. `cleanupOutdatedCaches` elimina las versiones antiguas al activarse un worker nuevo.

Detalle importante: el transform del módulo Nuxt elimina la extensión `.html` de las entradas de precache, así que el archivo `public/offline.html` se guarda con la clave `/offline`. Por eso el fallback apunta a `/offline` y existe `server/routes/offline.get.ts`, que redirige `/offline` a `/offline.html` **antes** que el renderer de Vue. Sin ese alias, la petición de precache seguía el redirect de autenticación y guardaba `/login` como fallback.

## Actualizaciones e instalación

`PwaManager.vue` se monta una sola vez en `app/app.vue`. `$pwa` solo existe en cliente, por lo que se lee dentro de `onMounted`; hasta entonces el componente no renderiza nada (evita desajustes de hidratación).

- **Nueva versión**: se muestra «Nueva versión disponible». «Actualizar» llama a `updateServiceWorker(true)`, que envía `SKIP_WAITING` al worker en espera; «Recordar más tarde» solo oculta el aviso (el worker sigue listo).
- **Ruleta activa**: si el participante está en `ready` o `spinning`, el aviso se aplaza (`deferred`) para no tapar el botón de girar ni la animación. La página `app/pages/event/[id].vue` publica ese estado en `usePresentationActivity` y lo limpia al desmontarse.
- **Instalación**: si el navegador ofrece el prompt y la app no está instalada, aparece «Instala Amigo Secreto». «Ahora no» solo oculta el aviso durante la visita: **no** llama a `cancelInstall()`, porque esa llamada guarda el descarte y desactiva también el prompt nativo (y con él el botón del login). En la pantalla de login, `InstallAppButton.vue` muestra un botón que **siempre intenta abrir el prompt nativo**; los pasos manuales de Chrome solo aparecen si el navegador no tiene ningún prompt que ofrecer (webview, escritorio o app ya instalada). El aviso flotante se oculta en `/login` para no duplicar el CTA.
- **Sin conexión**: un aviso `role="status"` informa de la pérdida de red; al volver la app sigue funcionando con normalidad.
- **Listo sin conexión**: toast breve cuando el precache termina.

Las decisiones viven en `shared/utils/pwa.ts` (`resolveUpdatePrompt`, `shouldShowInstallPrompt`, `isPresentationActivePhase`) y están cubiertas por pruebas unitarias.

## Fallback offline

`public/offline.html` es autocontenido (CSS en línea, sin JS de la app, `noindex`): explica que no hay conexión, respeta `env(safe-area-inset-*)` y ofrece un botón «Reintentar la conexión». Al recuperar la red, el botón vuelve a la página solicitada o al inicio.

## Responsive y accesibilidad

La revisión cubre móvil, tablet y escritorio, incluida toda el área de administración:

- **Navegación**: enlace «Saltar al contenido», `aria-current` en el menú, menú horizontal desplazable en móvil, cabecera compacta y `min-h-dvh` con safe areas.
- **Tablas**: las listas de familias, eventos, usuarios, auditoría, miembros, inscripciones, historial, asignaciones y presentaciones muestran **tarjetas en móvil** y la tabla en `sm:` en adelante. Las tablas conservan `<caption>`, `scope="col"` y cabeceras semánticas; las tarjetas no duplican los `data-testid` de las filas de escritorio.
- **Formularios**: `AppField` admite `min`/`max`/`step`/`inputmode`; las etiquetas siguen asociadas a su control y los errores se muestran por campo.
- **Ruleta**: `role="group"` con nombre accesible y una región `role="status"` `aria-live="polite"` que anuncia el giro sin exponer datos de terceros.
- **Estados vacíos y errores**: viven fuera del `v-if` que protege los datos, de modo que una carga fallida nunca deja la página en blanco.

## Pruebas

### Unitarias

`pnpm test` incluye `tests/unit/pwa.test.ts`:

- el aviso de actualización se oculta sin versión nueva o tras el descarte;
- se muestra cuando hay versión nueva y no hay ruleta activa;
- se aplaza en `ready`/`spinning`;
- la instalación solo se ofrece si el navegador la permite, no está instalada y no se descartó;
- el CTA del login ofrece la descarga con el prompt nativo, mantiene el botón en Android aunque el prompt aún no haya llegado y no muestra nada en escritorio sin prompt;
- las fases activas de la ruleta son exactamente `ready` y `spinning`.

### End-to-end de producción

El service worker está desactivado en dev, así que la suite es opt-in:

```powershell
pnpm build
pnpm preview --port 3001
$env:PWA_E2E='1'; $env:PLAYWRIGHT_BASE_URL='http://localhost:3001'
pnpm exec playwright test tests/e2e/pwa.spec.ts
```

Comprueba:

1. manifest instalable (nombre, `start_url`, `scope`, `display`, colores) y que los PNG existen, son PNG válidos y tienen el tamaño declarado;
2. `/sw.js` se sirve sin caché, precarga `/offline`, escucha `SKIP_WAITING` y no contiene estrategias de caché ni URLs de API/Supabase;
3. tras controlar la página, Cache Storage solo contiene activos estáticos y, sin red, una navegación a `/admin/dashboard` muestra la página «Sin conexión» con su botón de reintento;
4. el HTML servido incluye `<link rel="manifest" href="/manifest.webmanifest">` y, con una UA de Android, el login muestra el botón de descarga; al pulsarlo se intenta el prompt nativo y solo si no existe se despliegan los pasos manuales de Chrome.

### Verificación de artefactos

`pnpm pwa:check` (después de `pnpm build`) valida el manifest, los iconos, `offline.html`, el fallback `/offline`, la ausencia de `navigateFallback` global, la ausencia de estrategias de caché para datos privados y la presencia de `SKIP_WAITING`.

### Validación manual en un teléfono real

Sobre el despliegue HTTPS de Vercel:

1. Abrir la URL en Chrome Android y pulsar «Descargar app» en el login: debe abrirse directamente el diálogo nativo de instalación (no los pasos manuales).
2. Instalar, abrir desde el icono y verificar que arranca en modo `standalone`.
3. Recorrer el flujo completo: login, inicio, ruleta, revelación y, con un administrador, panel y sorteo.
4. Activar modo avión: una navegación debe mostrar la página «Sin conexión»; los datos privados no deben aparecer.
5. Publicar una versión nueva y comprobar que el aviso aparece y que la actualización solo se aplica al pulsar «Actualizar».

> Lighthouse ya no puntúa la categoría PWA. La instalabilidad se comprueba en DevTools → Application (manifest, service worker, iconos) y con el prompt real; Lighthouse se usa para rendimiento, accesibilidad, buenas prácticas y SEO.

## Limitaciones conocidas

- No hay sincronización en segundo plano ni caché de datos: sin red solo se puede ver la página offline. Es deliberado para no almacenar resultados de sorteo.
- iOS no ofrece prompt de instalación programático; se usa «Compartir → Añadir a la pantalla de inicio» y los metadatos `apple-*`.
- El aviso de actualización se comprueba al cargar; no hay `periodicSyncForUpdates`.
