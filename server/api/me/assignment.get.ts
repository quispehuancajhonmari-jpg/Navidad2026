import { requireAuthUser } from '../../services/auth.service'
import { useSupabaseAdmin } from '../../utils/supabase'

function isMissingTable(error: { code?: string } | null): boolean {
  // 42P01 = Postgres undefined_table; PGRST205 = PostgREST schema cache miss.
  return error?.code === '42P01' || error?.code === 'PGRST205'
}

export default defineEventHandler(async (event) => {
  // Authorization boundary: identity comes from the authenticated session, never from client input.
  const user = await requireAuthUser(event)
  const admin = useSupabaseAdmin(event)

  // Membership is per event; an account may be enrolled in several events over time.
  const { data: membership, error: membershipError } = await admin
    .from('event_members')
    .select('id, event_id, created_at')
    .eq('user_id', user.id)
    .eq('membership_status', 'active')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (membershipError && !isMissingTable(membershipError)) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to load membership' })
  }

  if (!membership) {
    return {
      userId: user.id,
      eventMemberId: null,
      assignment: null,
      note: 'No active event enrollment found for this account.',
    }
  }

  const { data: execution, error: executionError } = await admin
    .from('draw_executions')
    .select('id')
    .eq('event_id', membership.event_id)
    .eq('is_current', true)
    .maybeSingle()

  if (executionError && !isMissingTable(executionError)) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to load current draw execution' })
  }

  if (!execution) {
    return {
      userId: user.id,
      eventMemberId: membership.id,
      assignment: null,
      note: 'No current draw execution for this event yet.',
    }
  }

  // Scoped to the session identity: a participant can only read their own giver row.
  const { data: assignment, error: assignmentError } = await admin
    .from('assignments')
    .select('id, execution_id, giver_member_id, receiver_member_id')
    .eq('execution_id', execution.id)
    .eq('giver_member_id', membership.id)
    .maybeSingle()

  if (assignmentError && !isMissingTable(assignmentError)) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to query assignment' })
  }

  return { userId: user.id, eventMemberId: membership.id, assignment: assignment ?? null }
})
