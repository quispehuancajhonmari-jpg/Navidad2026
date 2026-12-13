/**
 * Clean-URL alias for the static offline page.
 *
 * The Nuxt PWA manifest transform rewrites `.html` precache entries to clean
 * URLs, so Workbox requests `/offline` while the real file is
 * `public/offline.html`. Without this route the Vue app renders (and redirects
 * unauthenticated visitors to `/login`), so the service worker would precache
 * the login page as its offline fallback.
 *
 * Nitro routes are matched before the Vue renderer and bypass the admin/auth
 * middleware, which is safe: this page contains no data.
 */
export default defineEventHandler((event) => {
  setResponseHeader(event, 'Cache-Control', 'no-cache, no-store, must-revalidate')
  return sendRedirect(event, '/offline.html', 302)
})
