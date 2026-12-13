/**
 * Removes every artifact left behind by the Playwright e2e suite.
 *
 * The suite cleans up after itself, but an interrupted run can leave accounts
 * and events behind. Run this manually when the development database has
 * accumulated leftovers:
 *
 *   pnpm e2e:cleanup
 *
 * It only touches artifacts whose names start with the `e2e.` prefix
 * (accounts) or with `Familia E2E` / `Familia UI` / `Sorteo E2E` / `Sorteo motor`
 * (entities), so seed data and real accounts are never affected.
 */
import { createClient } from '@supabase/supabase-js'

const url = process.env.NUXT_PUBLIC_SUPABASE_URL
const serviceKey = process.env.NUXT_SUPABASE_SERVICE_ROLE_KEY

if (!url || !serviceKey) {
  console.error('Faltan NUXT_PUBLIC_SUPABASE_URL o NUXT_SUPABASE_SERVICE_ROLE_KEY en .env')
  process.exit(1)
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
})

async function main() {
  // ------------------------------------------------------------------ events
  const { data: events } = await admin
    .from('events')
    .select('id')
    .like('name', 'Sorteo E2E%')
  const { data: motorEvents } = await admin
    .from('events')
    .select('id')
    .like('name', 'Sorteo motor%')
  const eventIds = [...new Set([...(events ?? []), ...(motorEvents ?? [])])].map(
    (row) => row.id as string,
  )

  for (const eventId of eventIds) {
    const { data: executions } = await admin
      .from('draw_executions')
      .select('id')
      .eq('event_id', eventId)
    const executionIds = (executions ?? []).map((row) => row.id as string)
    if (executionIds.length > 0) {
      await admin.from('assignments').delete().in('execution_id', executionIds)
      await admin.from('draw_presentations').delete().in('execution_id', executionIds)
      await admin.from('draw_executions').delete().in('id', executionIds)
    }
    await admin.from('event_members').delete().eq('event_id', eventId)
    await admin.from('events').delete().eq('id', eventId)
    await admin.from('audit_log').delete().eq('entity_id', eventId)
  }
  console.log(`eventos eliminados: ${eventIds.length}`)

  // ---------------------------------------------------------------- accounts
  const { data: profiles } = await admin
    .from('profiles')
    .select('id')
    .like('username', 'e2e.%')
  const profileIds = (profiles ?? []).map((row) => row.id as string)

  if (profileIds.length > 0) {
    await admin.from('event_members').delete().in('user_id', profileIds)
    await admin.from('audit_log').delete().in('entity_id', profileIds)
    for (const id of profileIds) {
      await admin.auth.admin.deleteUser(id)
    }
  }
  console.log(`cuentas eliminadas: ${profileIds.length}`)

  // --------------------------------------------------------------- families
  const { data: families } = await admin
    .from('families')
    .select('id')
    .or('name.like.Familia E2E%,name.like.Familia UI%')
  const familyIds = (families ?? []).map((row) => row.id as string)
  if (familyIds.length > 0) {
    await admin.from('audit_log').delete().in('entity_id', familyIds)
    await admin.from('families').delete().in('id', familyIds)
  }
  console.log(`familias eliminadas: ${familyIds.length}`)

  // ------------------------------------------------------------------ audits
  const { data: orphanAudits } = await admin
    .from('audit_log')
    .select('id')
    .like('action', 'family.%')
  if ((orphanAudits ?? []).length > 0) {
    console.log(
      `registros de auditoría conservados: ${orphanAudits!.length} (append-only, se limpian junto a su entidad)`,
    )
  }
}

await main()
console.log('limpieza e2e completada')
