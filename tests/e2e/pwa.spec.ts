import { expect, test } from '@playwright/test'

/**
 * Phase 6: installable PWA against a real production build.
 *
 * The service worker is disabled in dev, so these tests are opt-in and expect
 * `pnpm preview` (or the Vercel deployment) as the base URL:
 *
 *   pnpm build
 *   pnpm preview --port 3001
 *   $env:PWA_E2E='1'; $env:PLAYWRIGHT_BASE_URL='http://localhost:3001'
 *   pnpm test:e2e tests/e2e/pwa.spec.ts
 *
 * The suite verifies the manifest, the service worker headers/content, that no
 * private response is cached, the Android install CTA on the login page and
 * that a failed navigation falls back to the static offline page.
 */

const enabled = process.env.PWA_E2E === '1'

test.describe('PWA (build de producción)', () => {
  test.skip(
    !enabled,
    'Requiere PWA_E2E=1 y un build de producción (pnpm build && pnpm preview --port 3001).',
  )

  test('el manifest declara la app instalable y los iconos existen', async ({ request, page }) => {
    // The manifest link must be in the server-rendered head: without it Chrome
    // never fires `beforeinstallprompt` and the install button can only show
    // the manual steps.
    await page.goto('/login')
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
      'href',
      '/manifest.webmanifest',
    )

    const response = await request.get('/manifest.webmanifest')
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toContain('application/manifest+json')

    const manifest = (await response.json()) as {
      name: string
      short_name: string
      start_url: string
      scope: string
      display: string
      theme_color: string
      background_color: string
      icons: Array<{ src: string; sizes: string; type: string; purpose?: string }>
    }

    expect(manifest.start_url).toBe('/')
    expect(manifest.scope).toBe('/')
    expect(manifest.display).toBe('standalone')
    expect(manifest.theme_color).toBe('#047857')
    expect(manifest.background_color).toBeTruthy()
    expect(manifest.name).toContain('Amigo Secreto')

    const any192 = manifest.icons.find(
      (icon) => icon.sizes === '192x192' && (icon.purpose ?? 'any') === 'any',
    )
    const any512 = manifest.icons.find(
      (icon) => icon.sizes === '512x512' && (icon.purpose ?? 'any') === 'any',
    )
    const maskable = manifest.icons.find((icon) => icon.purpose === 'maskable')
    expect(any192, 'icono any 192').toBeTruthy()
    expect(any512, 'icono any 512').toBeTruthy()
    expect(maskable, 'icono maskable').toBeTruthy()

    for (const icon of [any192!, any512!, maskable!]) {
      const iconResponse = await request.get(icon.src)
      expect(iconResponse.status(), icon.src).toBe(200)
      expect(iconResponse.headers()['content-type'], icon.src).toContain('image/png')
      const bytes = await iconResponse.body()
      // PNG signature: 89 50 4E 47 0D 0A 1A 0A
      expect(bytes.subarray(0, 8).toString('hex'), icon.src).toBe('89504e470d0a1a0a')
    }
  })

  test('el service worker se sirve sin caché y precarga el fallback offline', async ({
    request,
  }) => {
    const response = await request.get('/sw.js')
    expect(response.status()).toBe(200)

    const cacheControl = response.headers()['cache-control'] ?? ''
    expect(cacheControl).toMatch(/no-(store|cache)/)

    const worker = await response.text()
    // The module rewrites `.html` precache entries to clean URLs: the asset is
    // still `public/offline.html`, but Workbox stores it under `/offline`.
    expect(worker).toContain('offline')
    expect(worker).toContain('fallbackURL:`/offline`')
    expect(worker).toContain('SKIP_WAITING')
    // Every cached response must be a static asset: no authenticated API or
    // Supabase response is ever stored.
    expect(worker).not.toMatch(/NetworkFirst|CacheFirst|StaleWhileRevalidate/)
  })

  test('el login ofrece la descarga de la app en Android', async ({ browser }) => {
    const context = await browser.newContext({
      userAgent:
        'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
      viewport: { width: 412, height: 915 },
      isMobile: true,
      hasTouch: true,
    })
    const page = await context.newPage()

    try {
      await page.goto('/login')
      // With a native prompt the CTA reads "Descargar app"; without it (usual
      // in headless Chromium) Android still gets the manual help button.
      await expect(
        page.getByRole('button', { name: /Descargar app|Cómo instalar la app/ }),
      ).toBeVisible()

      const helpButton = page.getByRole('button', { name: 'Cómo instalar la app' })
      if (await helpButton.isVisible()) {
        await helpButton.click()
        await expect(page.getByText('Instalar en Android')).toBeVisible()
        await expect(page.getByText('Instalar aplicación')).toBeVisible()
      }
    } finally {
      await context.close()
    }
  })

  test('el fallback offline responde sin red', async ({ page, context }) => {
    await page.goto('/')
    await page.evaluate(() => navigator.serviceWorker.ready)
    // The first load registers the worker; the second one is controlled by it.
    await page.reload()
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))

    // No response from /api/ or Supabase may end up in the Cache Storage.
    const cachedUrls = await page.evaluate(async () => {
      const names = await caches.keys()
      const entries = await Promise.all(
        names.map(async (name) => {
          const cache = await caches.open(name)
          const requests = await cache.keys()
          return requests.map((request) => request.url)
        }),
      )
      return entries.flat()
    })
    expect(cachedUrls.length).toBeGreaterThan(0)
    for (const url of cachedUrls) {
      expect(url).not.toContain('/api/')
      expect(url).not.toContain('.supabase.co')
    }

    try {
      await context.setOffline(true)
      await page.goto('/admin/dashboard')
      await expect(page.getByRole('heading', { name: 'Sin conexión' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Reintentar la conexión' })).toBeVisible()
    } finally {
      await context.setOffline(false)
    }
  })
})
