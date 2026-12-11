import { expect, test, type Page } from '@playwright/test'
import {
  cleanupFixture,
  hasSupabaseEnv,
  loginThroughUi,
  setupFixture,
  type E2EFixture,
} from './helpers/fixture'

/**
 * Happy path completo de los módulos administrativos:
 * familia → participante → evento → 70 inscritos.
 *
 * El recorrido se hace contra la interfaz real (UI) para cubrir también el
 * guard de permisos del cliente; las comprobaciones de autorización del
 * servidor se validan en `admin-permissions.spec.ts`.
 */
test.describe.configure({ mode: 'serial' })

test.describe('módulos administrativos', () => {
  let fixture: E2EFixture | null = null
  let uiFamilyId = ''
  let uiEventId = ''

  test.beforeAll(async () => {
    test.skip(
      !hasSupabaseEnv(),
      'Requiere NUXT_PUBLIC_SUPABASE_URL, NUXT_PUBLIC_SUPABASE_KEY y NUXT_SUPABASE_SERVICE_ROLE_KEY en .env',
    )
    fixture = await setupFixture(70)
  })

  test.afterAll(async () => {
    await cleanupFixture(fixture)
  })

  async function login(page: Page) {
    await loginThroughUi(page, fixture!.adminUsername, fixture!.adminPassword)
  }

  test('el administrador inicia sesión y llega al panel', async ({ page }) => {
    await login(page)
    await page.goto('/admin/dashboard')
    await expect(page.getByRole('heading', { name: 'Panel de administración' })).toBeVisible()
  })

  test('crea una familia', async ({ page }) => {
    await login(page)
    await page.goto('/admin/families')

    await page.getByRole('button', { name: 'Nueva familia' }).click()
    const name = `Familia UI ${fixture!.suffix}`
    await page.getByLabel('Nombre').fill(name)
    await page.getByLabel('Descripción').fill('Familia creada desde la UI de administración')
    await page.getByRole('button', { name: 'Crear familia' }).click()

    await expect(page.getByRole('cell', { name })).toBeVisible()

    // La familia creada desde la UI es una entidad nueva y persistente.
    uiFamilyId = await page.evaluate(async (familyName) => {
      const res = await fetch('/api/admin/families')
      const data = await res.json()
      const found = data.families.find((f: { name: string }) => f.name === familyName)
      return found?.id ?? ''
    }, name)
    expect(uiFamilyId).toBeTruthy()
  })

  test('registra un participante en la familia', async ({ page }) => {
    await login(page)
    await page.goto('/admin/users')

    await page.getByRole('button', { name: 'Nuevo participante' }).click()
    const username = `e2e.ui.${fixture!.suffix}`
    await page.getByLabel('Usuario').fill(username)
    await page.getByLabel('Nombre').fill('Participante UI')
    await page.getByLabel('Contraseña').fill(fixture!.participantPassword)
    await page.getByLabel('Familia (opcional)').fill(uiFamilyId)
    await page.getByRole('button', { name: 'Crear participante' }).click()

    await expect(page.getByRole('cell', { name: username })).toBeVisible()
  })

  test('crea un evento con presupuesto, fecha y estado', async ({ page }) => {
    await login(page)
    await page.goto('/admin/events')

    await page.getByRole('button', { name: 'Nuevo evento' }).click()
    const name = `Sorteo E2E ${fixture!.suffix}`
    await page.getByLabel('Nombre').fill(name)
    await page.getByLabel('Año').fill('2026')
    await page.getByLabel('Fecha del evento').fill('2026-12-24')
    await page.getByLabel('Presupuesto').fill('5000')
    await page.getByRole('button', { name: 'Crear evento' }).click()

    const row = page.getByRole('row').filter({ hasText: name })
    await expect(row).toBeVisible()
    await expect(row.getByText('2026-12-24')).toBeVisible()
    await expect(row.getByText('draft')).toBeVisible()

    uiEventId = await page.evaluate(async (eventName) => {
      const res = await fetch('/api/admin/events')
      const data = await res.json()
      const found = data.events.find((e: { name: string }) => e.name === eventName)
      return found?.id ?? ''
    }, name)
    expect(uiEventId).toBeTruthy()
    fixture!.eventId = uiEventId
  })

  test('inscribe a los 70 participantes en el evento', async ({ page }) => {
    await login(page)
    await page.goto(`/admin/events/${uiEventId}`)

    // Inscripción masiva filtrada por la familia del fixture (70
    // participantes); así el resultado es determinista aunque la base de datos
    // tenga otros participantes activos.
    await page.getByLabel('Familia (opcional)').fill(fixture!.familyId)
    await page.getByRole('button', { name: 'Inscribir disponibles' }).click()

    await expect(page.getByTestId('bulk-result')).toContainText(
      'Inscritas 70 de 70 disponibles',
    )

    // La tabla de inscripciones muestra los 70 participantes.
    await expect(page.getByTestId('enrollment-row')).toHaveCount(70)

    // El contador del evento refleja los 70 inscritos.
    await expect(page.getByTestId('event-member-count')).toHaveText('70')
  })

  test('cambia el estado del evento a ready tras la inscripción', async ({ page }) => {
    await login(page)
    await page.goto(`/admin/events/${uiEventId}`)

    await page.getByRole('button', { name: 'ready', exact: true }).click()
    await expect(page.getByTestId('event-status')).toHaveText('ready')
  })

  test('la auditoría registra las acciones administrativas', async ({ page }) => {
    await login(page)
    await page.goto('/admin/audit')

    await expect(page.getByRole('heading', { name: 'Auditoría' })).toBeVisible()
    await expect(page.getByText('family.create').first()).toBeVisible()
    await expect(page.getByText('event.create').first()).toBeVisible()
    await expect(page.getByText('enrollment.bulk').first()).toBeVisible()
  })
})
