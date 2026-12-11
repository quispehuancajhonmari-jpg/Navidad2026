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
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/icon.svg' }],
    },
  },
  pwa: {
    // Full PWA behavior (icons, offline, update strategy) is delivered in its own phase.
    // Enabled in dev only on demand to avoid a stale service worker during development.
    registerType: 'autoUpdate',
    devOptions: { enabled: false },
    manifest: {
      name: 'Amigo Secreto',
      short_name: 'Amigo Secreto',
      description: 'Sorteos familiares de Amigo Secreto con revelación individual.',
      lang: 'es',
      display: 'standalone',
      start_url: '/',
      theme_color: '#047857',
      background_color: '#f8fafc',
      icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
    },
    generateSW: {
      // Cache build assets only. Never cache authenticated API responses or private results.
      globPatterns: ['**/*.{js,css,html,svg,ico,png,webp,woff2}'],
      navigateFallbackDenylist: [/^\/api\//],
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
