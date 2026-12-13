import { expect, test } from '@playwright/test'
import {
  apiContextWithSession,
  cleanupFixture,
  hasSupabaseEnv,
  loginThroughUi,
  setupFixture,
  type E2EFixture,
} from './helpers/fixture'

/**
 * Los permisos se validan en el servidor: un participante autenticado recibe
 * 403 en todos los endpoints administrativos aunque ajuste la URL del
 * navegador. La UI además redirige fuera de /admin.
 */
test.describe('permisos del servidor', () => {
  let fixture: E2EFixture | null = null

  test.beforeAll(async () => {
    test.skip(
      !hasSupabaseEnv(),
      'Requiere NUXT_PUBLIC_SUPABASE_URL, NUXT_PUBLIC_SUPABASE_KEY y NUXT_SUPABASE_SERVICE_ROLE_KEY en .env',
    )
    fixture = await setupFixture(1)
  })

  test.afterAll(async () => {
    await cleanupFixture(fixture)
  })

  test('un participante no puede usar los endpoints de administración', async ({ page, baseURL }) => {
    await loginThroughUi(page, fixture!.participantUsername, fixture!.participantPassword)

    // Contexto de API aislado con las mismas cookies de sesión: evita que las
    // peticiones paralelas compartan el tarro de cookies del navegador.
    const api = await apiContextWithSession(page, baseURL!)
    try {
      const randomUuid = '11111111-2222-3333-4444-555555555555'
      const endpoints = [
        { method: 'GET', path: '/api/admin/dashboard' },
        { method: 'GET', path: '/api/admin/families' },
        { method: 'GET', path: '/api/admin/users' },
        { method: 'GET', path: '/api/admin/events' },
        { method: 'GET', path: '/api/admin/audit' },
        { method: 'POST', path: '/api/admin/families', body: { name: 'Intrusión' } },
        { method: 'POST', path: '/api/admin/events', body: { name: 'Intrusión', year: 2026 } },
        {
          method: 'POST',
          path: '/api/admin/family-password',
          body: { familyId: fixture!.familyId, newPassword: 'Intrusion-2026!' },
        },
        // Motor de sorteo: ni ejecutar ni consultar el detalle.
        {
          method: 'POST',
          path: `/api/admin/events/${randomUuid}/execute`,
          body: { idempotencyKey: 'intrusion-2026' },
        },
        {
          method: 'GET',
          path: `/api/admin/events/${randomUuid}/executions/${randomUuid}`,
        },
      ]

      for (const endpoint of endpoints) {
        const response = await api.fetch(endpoint.path, {
          method: endpoint.method,
          data: endpoint.body,
        })
        expect(
          response.status(),
          `${endpoint.method} ${endpoint.path} debe responder 403`,
        ).toBe(403)
      }
    } finally {
      await api.dispose()
    }
  })

  test('un participante no puede abrir la interfaz de administración', async ({ page }) => {
    await loginThroughUi(page, fixture!.participantUsername, fixture!.participantPassword)

    await page.goto('/admin/dashboard')
    await expect(page).toHaveURL(/\/$/)
  })

  test('un participante no puede ver el detalle de una ejecución', async ({ page }) => {
    await loginThroughUi(page, fixture!.participantUsername, fixture!.participantPassword)

    await page.goto(
      '/admin/events/11111111-2222-3333-4444-555555555555/executions/11111111-2222-3333-4444-555555555555',
    )
    await expect(page).toHaveURL(/\/$/)
    // El resultado del sorteo no aparece en ningún sitio.
    await expect(page.getByText('Resultado del sorteo')).toHaveCount(0)
  })

  test('un visitante anónimo recibe 401', async ({ request }) => {
    const response = await request.get('/api/admin/dashboard')
    expect(response.status()).toBe(401)

    const draw = await request.post(
      '/api/admin/events/11111111-2222-3333-4444-555555555555/execute',
      { data: { idempotencyKey: 'intrusion-2026' } },
    )
    expect(draw.status()).toBe(401)
  })
})
