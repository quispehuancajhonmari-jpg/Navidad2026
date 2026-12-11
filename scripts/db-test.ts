/**
 * Domain constraints + RLS end-to-end test (Phase 2).
 *
 * What it does:
 *   1. Creates temporary data with the service role (admin, family, 3 participants,
 *      event, enrollment, current execution, assignments, presentations).
 *   2. Signs in as each participant with the anon key and asserts RLS isolation.
 *   3. Asserts database constraints (self-assignment, duplicates, cross-event,
 *      duration range, single current execution).
 *   4. Confirms the anon role has zero access to every table.
 *   5. Removes all temporary data, even on failure.
 *
 * Usage:
 *   pnpm db:test
 *
 * Requires NUXT_PUBLIC_SUPABASE_URL, NUXT_PUBLIC_SUPABASE_KEY and
 * NUXT_SUPABASE_SERVICE_ROLE_KEY in `.env`. It does not need the dev server.
 * Never prints credentials.
 */
import { createClient } from '@supabase/supabase-js'
import { randomBytes } from 'node:crypto'

function env(name: string, ...aliases: string[]): string | undefined {
  for (const key of [name, ...aliases]) {
    const value = process.env[key]
    if (value && value.trim()) return value.trim()
  }
  return undefined
}

const supabaseUrl = env('NUXT_PUBLIC_SUPABASE_URL', 'SUPABASE_URL')
const serviceRoleKey = env('NUXT_SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SERVICE_ROLE_KEY')
const anonKey = env('NUXT_PUBLIC_SUPABASE_KEY', 'SUPABASE_ANON_KEY')
const internalDomain = env('NUXT_SUPABASE_INTERNAL_EMAIL_DOMAIN') ?? 'users.sorteonavidad.local'

if (!supabaseUrl || !serviceRoleKey || !anonKey) {
  console.error(
    'DB TEST FAILED: missing NUXT_PUBLIC_SUPABASE_URL, NUXT_PUBLIC_SUPABASE_KEY or NUXT_SUPABASE_SERVICE_ROLE_KEY',
  )
  process.exit(1)
}

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
})

type SupaError = { code?: string; message?: string } | null
type SupaResult = { error: SupaError }

let passed = 0

function pass(label: string): void {
  passed += 1
  console.log(`PASS  ${label}`)
}

function expectOk(result: SupaResult, label: string): void {
  if (result.error) {
    throw new Error(`${label}: ${result.error.code ?? ''} ${result.error.message ?? ''}`.trim())
  }
  pass(label)
}

function expectError(result: SupaResult, code: string, label: string): void {
  if (!result.error) {
    throw new Error(`${label}: expected error ${code} but the operation succeeded`)
  }
  if (result.error.code !== code) {
    throw new Error(
      `${label}: expected ${code}, got ${result.error.code ?? 'unknown'} (${result.error.message})`,
    )
  }
  pass(label)
}

function assert(condition: unknown, label: string): void {
  if (!condition) throw new Error(label)
  pass(label)
}

async function createAccount(
  username: string,
  accountType: 'admin' | 'participant',
  familyId: string | null,
  password: string,
): Promise<string> {
  const email = `${username}@${internalDomain}`
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { account_type: accountType },
  })
  if (error || !data?.user) {
    throw new Error(`createUser ${username}: ${error?.message ?? 'no user returned'}`)
  }

  const { error: profileError } = await admin.from('profiles').insert({
    id: data.user.id,
    username,
    display_name: `Test ${username}`,
    account_type: accountType,
    status: 'active',
    family_id: familyId,
  })
  if (profileError) {
    await admin.auth.admin.deleteUser(data.user.id)
    throw new Error(`profile ${username}: ${profileError.message}`)
  }

  return data.user.id
}

async function signIn(username: string, password: string) {
  const client = createClient(supabaseUrl!, anonKey!, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  })
  const { data, error } = await client.auth.signInWithPassword({
    email: `${username}@${internalDomain}`,
    password,
  })
  if (error || !data.session) {
    throw new Error(`signIn ${username}: ${error?.message ?? 'no session'}`)
  }
  return client
}

async function tableExists(table: string): Promise<boolean> {
  const { error } = await admin.from(table).select('*').limit(0)
  return !error
}

async function main(): Promise<void> {
  const suffix = randomBytes(4).toString('hex')
  const sharedPassword = `Test-${randomBytes(12).toString('base64url')}`

  const userIds: string[] = []
  const eventIds: string[] = []
  let familyId: string | null = null
  let auditRowId: number | null = null

  const usernameA = `rls.a.${suffix}`
  const usernameB = `rls.b.${suffix}`
  const usernameC = `rls.c.${suffix}`
  const usernameD = `rls.d.${suffix}`
  const usernameAdmin = `rls.admin.${suffix}`

  async function cleanup(): Promise<void> {
    try {
      if (auditRowId !== null) await admin.from('audit_log').delete().eq('id', auditRowId)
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
      }
      for (const id of userIds) {
        await admin.auth.admin.deleteUser(id)
      }
      if (familyId) await admin.from('families').delete().eq('id', familyId)
      console.log('PASS  temporary test data removed')
    } catch (error) {
      console.warn(
        `WARN  cleanup incomplete: ${error instanceof Error ? error.message : String(error)}`,
      )
    }
  }

  try {
    // -----------------------------------------------------------------------
    // Setup
    // -----------------------------------------------------------------------
    const adminUserId = await createAccount(usernameAdmin, 'admin', null, sharedPassword)
    userIds.push(adminUserId)

    const family = await admin
      .from('families')
      .insert({ name: `RLS test ${suffix}`, description: 'Temporary db:test family' })
      .select('id')
      .single()
    if (family.error || !family.data) throw new Error(`family: ${family.error?.message}`)
    familyId = family.data.id as string

    const userA = await createAccount(usernameA, 'participant', familyId, sharedPassword)
    const userB = await createAccount(usernameB, 'participant', familyId, sharedPassword)
    const userC = await createAccount(usernameC, 'participant', familyId, sharedPassword)
    const userD = await createAccount(usernameD, 'participant', familyId, sharedPassword)
    userIds.push(userA, userB, userC, userD)
    pass('temporary accounts created')

    const event = await admin
      .from('events')
      .insert({
        name: `RLS test event ${suffix}`,
        year: 2026,
        event_date: '2026-12-24',
        budget: 100,
        status: 'ready',
      })
      .select('id')
      .single()
    if (event.error || !event.data) throw new Error(`event: ${event.error?.message}`)
    const eventId = event.data.id as string
    eventIds.push(eventId)

    const membersResult = await admin
      .from('event_members')
      .insert([
        {
          event_id: eventId,
          user_id: userA,
          family_id: familyId,
          display_name_snapshot: 'Participant A',
          gender_category: 'female',
        },
        {
          event_id: eventId,
          user_id: userB,
          family_id: familyId,
          display_name_snapshot: 'Participant B',
          gender_category: 'male',
        },
        {
          event_id: eventId,
          user_id: userC,
          family_id: familyId,
          display_name_snapshot: 'Participant C',
          gender_category: 'neutral',
        },
        {
          event_id: eventId,
          user_id: userD,
          family_id: familyId,
          display_name_snapshot: 'Participant D',
          gender_category: 'neutral',
        },
      ])
      .select('id, user_id')
    if (membersResult.error || !membersResult.data) {
      throw new Error(`event_members: ${membersResult.error?.message}`)
    }
    const memberByUser = new Map(
      membersResult.data.map((row) => [row.user_id as string, row.id as string]),
    )
    const memberA = memberByUser.get(userA)!
    const memberB = memberByUser.get(userB)!
    const memberC = memberByUser.get(userC)!
    const memberD = memberByUser.get(userD)!

    const execution = await admin
      .from('draw_executions')
      .insert({
        event_id: eventId,
        execution_number: 1,
        algorithm_version: 'db-test-v1',
        status: 'completed',
        is_current: true,
        completed_at: new Date().toISOString(),
        created_by: adminUserId,
      })
      .select('id')
      .single()
    if (execution.error || !execution.data) {
      throw new Error(`draw_execution: ${execution.error?.message}`)
    }
    const executionId = execution.data.id as string

    expectOk(
      await admin.from('assignments').insert([
        { execution_id: executionId, giver_member_id: memberA, receiver_member_id: memberB },
        { execution_id: executionId, giver_member_id: memberB, receiver_member_id: memberC },
        { execution_id: executionId, giver_member_id: memberC, receiver_member_id: memberA },
      ]),
      'assignments created',
    )

    expectOk(
      await admin.from('draw_presentations').insert([
        { execution_id: executionId, participant_id: memberA, animation_duration_ms: 5000 },
        { execution_id: executionId, participant_id: memberB, animation_duration_ms: 6000 },
        { execution_id: executionId, participant_id: memberC, animation_duration_ms: 7000 },
      ]),
      'presentations created',
    )

    // -----------------------------------------------------------------------
    // RLS: participants only see their own data
    // -----------------------------------------------------------------------
    const clientA = await signIn(usernameA, sharedPassword)
    const clientB = await signIn(usernameB, sharedPassword)
    const clientC = await signIn(usernameC, sharedPassword)

    const eventsA = await clientA.from('events').select('id, name')
    assert(
      !eventsA.error && eventsA.data?.length === 1 && eventsA.data[0].id === eventId,
      'participant A reads only their event',
    )

    const ownMembersA = await clientA.from('event_members').select('id, user_id')
    assert(
      !ownMembersA.error &&
        ownMembersA.data?.length === 1 &&
        ownMembersA.data[0].id === memberA,
      'participant A reads only their own enrollment',
    )

    const executionsA = await clientA.from('draw_executions').select('id, is_current')
    assert(
      !executionsA.error &&
        executionsA.data?.length === 1 &&
        executionsA.data[0].is_current === true,
      'participant A reads only the current execution',
    )

    const assignmentsA = await clientA.from('assignments').select('giver_member_id, receiver_member_id')
    assert(
      !assignmentsA.error &&
        assignmentsA.data?.length === 1 &&
        assignmentsA.data[0].giver_member_id === memberA &&
        assignmentsA.data[0].receiver_member_id === memberB,
      'participant A reads only their own assignment',
    )

    const foreignAssignment = await clientA
      .from('assignments')
      .select('id')
      .eq('giver_member_id', memberB)
    assert(
      !foreignAssignment.error && foreignAssignment.data?.length === 0,
      'participant A cannot read another participant assignment',
    )

    const presentationsA = await clientA.from('draw_presentations').select('participant_id')
    assert(
      !presentationsA.error &&
        presentationsA.data?.length === 1 &&
        presentationsA.data[0].participant_id === memberA,
      'participant A reads only their own presentation',
    )

    const assignmentsB = await clientB.from('assignments').select('giver_member_id')
    assert(
      !assignmentsB.error &&
        assignmentsB.data?.length === 1 &&
        assignmentsB.data[0].giver_member_id === memberB,
      'participant B reads only their own assignment',
    )

    const assignmentsC = await clientC.from('assignments').select('giver_member_id')
    assert(
      !assignmentsC.error &&
        assignmentsC.data?.length === 1 &&
        assignmentsC.data[0].giver_member_id === memberC,
      'participant C reads only their own assignment',
    )

    expectError(
      await clientA.from('assignments').insert({
        execution_id: executionId,
        giver_member_id: memberA,
        receiver_member_id: memberC,
      }),
      '42501',
      'participant cannot write assignments',
    )

    expectError(
      await clientA.from('event_members').insert({
        event_id: eventId,
        user_id: userA,
        family_id: familyId,
        display_name_snapshot: 'Hacked',
      }),
      '42501',
      'participant cannot enroll members',
    )

    // -----------------------------------------------------------------------
    // Constraints (service role still subject to DB constraints)
    // -----------------------------------------------------------------------
    expectError(
      await admin.from('assignments').insert({
        execution_id: executionId,
        giver_member_id: memberD,
        receiver_member_id: memberD,
      }),
      '23514',
      'self-assignment rejected',
    )

    expectError(
      await admin.from('assignments').insert({
        execution_id: executionId,
        giver_member_id: memberA,
        receiver_member_id: memberD,
      }),
      '23505',
      'duplicate giver rejected',
    )

    expectError(
      await admin.from('assignments').insert({
        execution_id: executionId,
        giver_member_id: memberD,
        receiver_member_id: memberB,
      }),
      '23505',
      'duplicate receiver rejected',
    )

    // -----------------------------------------------------------------------
    // Cross-event isolation + presentation duration range
    // -----------------------------------------------------------------------
    const secondEvent = await admin
      .from('events')
      .insert({ name: `RLS test event 2 ${suffix}`, year: 2026, status: 'ready' })
      .select('id')
      .single()
    if (secondEvent.error || !secondEvent.data) {
      throw new Error(`second event: ${secondEvent.error?.message}`)
    }
    const secondEventId = secondEvent.data.id as string
    eventIds.push(secondEventId)

    const foreignMember = await admin
      .from('event_members')
      .insert({
        event_id: secondEventId,
        user_id: userA,
        family_id: familyId,
        display_name_snapshot: 'Participant A (other event)',
      })
      .select('id')
      .single()
    if (foreignMember.error || !foreignMember.data) {
      throw new Error(`foreign member: ${foreignMember.error?.message}`)
    }
    const foreignMemberId = foreignMember.data.id as string

    expectError(
      await admin.from('assignments').insert({
        execution_id: executionId,
        giver_member_id: foreignMemberId,
        receiver_member_id: memberB,
      }),
      'P0001',
      'cross-event assignment rejected by trigger',
    )

    const secondExecution = await admin
      .from('draw_executions')
      .insert({
        event_id: secondEventId,
        execution_number: 1,
        algorithm_version: 'db-test-v1',
        status: 'completed',
        is_current: true,
        completed_at: new Date().toISOString(),
        created_by: adminUserId,
      })
      .select('id')
      .single()
    if (secondExecution.error || !secondExecution.data) {
      throw new Error(`second execution: ${secondExecution.error?.message}`)
    }
    const secondExecutionId = secondExecution.data.id as string

    expectError(
      await admin.from('draw_presentations').insert({
        execution_id: secondExecutionId,
        participant_id: foreignMemberId,
        animation_duration_ms: 999,
      }),
      '23514',
      'animation duration out of range rejected',
    )

    // -----------------------------------------------------------------------
    // Single current execution per event
    // -----------------------------------------------------------------------
    expectOk(
      await admin.from('draw_executions').insert({
        event_id: eventId,
        execution_number: 2,
        algorithm_version: 'db-test-v1',
        status: 'completed',
        is_current: true,
        completed_at: new Date().toISOString(),
        created_by: adminUserId,
      }),
      'second execution for the same event created',
    )

    const currentFlags = await admin
      .from('draw_executions')
      .select('id, is_current')
      .eq('event_id', eventId)
    const currentRows = (currentFlags.data ?? []).filter((row) => row.is_current === true)
    assert(
      !currentFlags.error && currentRows.length === 1 && currentRows[0].id !== executionId,
      'only one current execution remains and the previous one was demoted',
    )

    // -----------------------------------------------------------------------
    // Audit log (optional migration 202612110004)
    // -----------------------------------------------------------------------
    if (await tableExists('audit_log')) {
      const inserted = await admin
        .from('audit_log')
        .insert({
          actor_id: adminUserId,
          action: 'db-test',
          entity_type: 'event',
          entity_id: eventId,
          metadata: { suffix },
        })
        .select('id')
        .single()
      if (inserted.error || !inserted.data) {
        throw new Error(`audit_log insert: ${inserted.error?.message}`)
      }
      auditRowId = inserted.data.id as number
      pass('audit entry written by service role')

      const auditAsParticipant = await clientA.from('audit_log').select('id')
      assert(
        !auditAsParticipant.error && auditAsParticipant.data?.length === 0,
        'participant cannot read the audit log',
      )
    } else {
      console.log('SKIP  audit_log checks (apply 202612110004_audit_log.sql)')
    }

    // -----------------------------------------------------------------------
    // Anon role: zero access to every table
    // -----------------------------------------------------------------------
    const anon = createClient(supabaseUrl!, anonKey!, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    })
    const protectedTables = [
      'events',
      'event_members',
      'draw_executions',
      'assignments',
      'draw_presentations',
      'profiles',
      'families',
      'family_credentials',
      'audit_log',
    ]
    for (const table of protectedTables) {
      if (table === 'audit_log' && auditRowId === null) continue
      const response = await anon.from(table).select('*').limit(1)
      expectError(response, '42501', `anon has no access to ${table}`)
    }

    console.log(`\nDB TEST PASSED (${passed} assertions)`)
  } finally {
    await cleanup()
  }
}

main().catch((error: unknown) => {
  console.error(`\nDB TEST FAILED: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
})
