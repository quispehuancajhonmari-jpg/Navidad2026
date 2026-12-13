import tailwindcss from '@tailwindcss/vite'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@vite-pwa/nuxt'],
  css: ['~/assets/css/main.css'],
  vite: {
    plugins: [tailwindcss()],
  },
  typescript: {
    strict: true,
    typeCheck: false,
  },
  app: {
    head: {
      htmlAttrs: { lang: 'es' },
      title: 'Inicio',
      titleTemplate: '%s · Amigo Secreto',
      meta: [
        {
          name: 'description',
          content: 'Organiza sorteos familiares de Amigo Secreto y revela los resultados en tiempo real.',
        },
        { name: 'theme-color', content: '#047857' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-title', content: 'Amigo Secreto' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' },
        { name: 'format-detection', content: 'telephone=no' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/icon.svg' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
      ],
    },
  },
  pwa: {
    // `prompt` never reloads the page on its own: the new service worker stays
    // waiting until the user accepts the update from PwaManager.vue.
    registerType: 'prompt',
    devOptions: { enabled: false },
    client: {
      registerPlugin: true,
      // String = the localStorage key the library uses to remember "don't ask
      // again" (`cancelInstall`). The key was renamed so devices that dismissed
      // an older banner get the native prompt back. Never call `cancelInstall`
      // from a dismiss action: it also disables the login install button.
      installPrompt: 'amigo-secreto:install-prompt',
      periodicSyncForUpdates: 0,
    },
    manifest: {
      id: '/',
      name: 'Amigo Secreto · Sorteo familiar',
      short_name: 'Amigo Secreto',
      description: 'Sorteos familiares de Amigo Secreto con revelación individual.',
      lang: 'es',
      dir: 'ltr',
      display: 'standalone',
      display_override: ['standalone', 'minimal-ui'],
      scope: '/',
      start_url: '/',
      theme_color: '#047857',
      background_color: '#f8faf8',
      categories: ['entertainment', 'lifestyle'],
      icons: [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
      ],
      shortcuts: [
        {
          name: 'Inicio',
          short_name: 'Inicio',
          url: '/',
          icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
        },
        {
          name: 'Administración',
          short_name: 'Admin',
          url: '/admin/dashboard',
          icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
        },
      ],
    },
    // `offline.html` is the only asset the glob excludes on purpose (pages must
    // never be precached). Everything else is a static build/public asset and
    // is already matched by `globPatterns`.
    includeAssets: ['offline.html'],
    generateSW: {
      // Only static build assets are precached. Authenticated API responses and
      // any participant result are never stored in the Cache Storage API.
      globPatterns: ['**/*.{js,css,svg,ico,png,webp,woff,woff2}'],
      // The navigation fallback is handled by `precacheFallback` below.
      // `undefined` is intentional: the Nuxt module otherwise injects `/`.
      navigateFallback: undefined,
      cleanupOutdatedCaches: true,
      runtimeCaching: [
        {
          // Same-origin API and Supabase requests always go to the network.
          urlPattern: ({ url }: { url: URL }) =>
            url.pathname.startsWith('/api/') || url.hostname.endsWith('.supabase.co'),
          handler: 'NetworkOnly' as const,
        },
        {
          // Pages: network only, and the static offline page as fallback.
          // The Nuxt PWA manifest transform strips `.html` from precache
          // entries, so `offline.html` is stored under the `/offline` key.
          urlPattern: ({ request }: { request: Request }) => request.mode === 'navigate',
          handler: 'NetworkOnly' as const,
          options: {
            precacheFallback: { fallbackURL: '/offline' },
          },
        },
      ],
    },
  },
  routeRules: {
    '/sw.js': {
      headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate' },
    },
    '/manifest.webmanifest': {
      headers: {
        'Content-Type': 'application/manifest+json',
        'Cache-Control': 'public, max-age=0, must-revalidate',
      },
    },
    '/offline.html': {
      headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate' },
    },
  },
  runtimeConfig: {
    // Server-only. Never expose service role key via public runtime config.
    supabaseServiceRoleKey: '',
    supabaseInternalEmailDomain: 'users.sorteonavidad.local',
    public: {
      supabaseUrl: '',
      supabaseKey: '',
    },
  },
})
