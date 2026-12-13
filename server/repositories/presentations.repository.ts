import type { SupabaseClient } from '@supabase/supabase-js'
import type { PresentationStatus } from '../../shared/types/domain'
import { throwDbError } from '../utils/db-errors'

/**
 * Access to `draw_presentations` (Phase 5).
 *
 * The rows of the state machine are written by the server (service role):
 *   - `start_presentation` (database function) arms the whole execution.
 *   - `startParticipantSpin` moves a single participant from `ready` to
 *     `spinning` with a compare-and-set on the previous state.
 *   - `finalizePresentation` closes a `spinning` row whose reveal time has
 *     already elapsed (this is what recovers a participant that disconnected in
 *     the middle of the roulette).
 */

export type PresentationStateRow = {
  id: string
  execution_id: string
  participant_id: string
  animation_duration_ms: number
  reveal_at: string | null
  presentation_status: PresentationStatus
  started_at: string | null
  completed_at: string | null
  created_at: string
}

export const PRESENTATION_COLUMNS =
  'id, execution_id, participant_id, animation_duration_ms, reveal_at, presentation_status, started_at, completed_at, created_at'

/**
 * Current execution of an event together with the presentation of one of its
 * participants.
 *
 * Both are read with a single request thanks to the embedded resource: every
 * round trip to the database costs a few hundred milliseconds and this
 * endpoint is polled by every open browser.
 */
export async function getParticipantPresentationBundle(
  client: SupabaseClient,
  eventId: string,
  memberId: string,
): Promise<{
  execution: { id: string; executionNumber: number } | null
  presentation: PresentationStateRow | null
}> {
  const { data, error } = await client
    .from('draw_executions')
    .select(
      'id, execution_number, draw_presentations!inner(id, execution_id, participant_id, animation_duration_ms, reveal_at, presentation_status, started_at, completed_at, created_at)',
    )
    .eq('event_id', eventId)
    .eq('is_current', true)
    .eq('draw_presentations.participant_id', memberId)
    .maybeSingle()
  if (error) throwDbError('Failed to load the presentation', error)

  const row = data as
    | {
        id: string
        execution_number: number
        draw_presentations: PresentationStateRow[] | null
      }
    | null
  if (!row) return { execution: null, presentation: null }

  return {
    execution: { id: row.id, executionNumber: row.execution_number },
    presentation: row.draw_presentations?.[0] ?? null,
  }
}

/** All the presentations of an execution (administrator view). */
export async function listExecutionPresentationRows(
  client: SupabaseClient,
  executionId: string,
): Promise<PresentationStateRow[]> {
  const { data, error } = await client
    .from('draw_presentations')
    .select(PRESENTATION_COLUMNS)
    .eq('execution_id', executionId)
    .order('created_at', { ascending: true })
  if (error) throwDbError('Failed to load the presentations', error)
  return (data ?? []) as PresentationStateRow[]
}

/**
 * Starts the roulette of a single participant.
 *
 * The update is a compare-and-set on `presentation_status = 'ready'`, so two
 * concurrent clicks can never start the animation twice (the second one finds
 * no row to update and simply returns the current state).
 */
export async function startParticipantSpin(
  client: SupabaseClient,
  input: {
    executionId: string
    memberId: string
    startedAt: string
    revealAt: string
  },
): Promise<PresentationStateRow | null> {
  const { data, error } = await client
    .from('draw_presentations')
    .update({
      presentation_status: 'spinning',
      started_at: input.startedAt,
      reveal_at: input.revealAt,
      completed_at: null,
    })
    .eq('execution_id', input.executionId)
    .eq('participant_id', input.memberId)
    .eq('presentation_status', 'ready')
    .select(PRESENTATION_COLUMNS)
    .maybeSingle()
  if (error) throwDbError('Failed to start the roulette', error)
  return (data as PresentationStateRow | null) ?? null
}

/**
 * Closes a presentation whose reveal time has already elapsed.
 * Compare-and-set on `spinning`: only the first call writes the row.
 */
export async function finalizePresentation(
  client: SupabaseClient,
  presentationId: string,
  completedAt: string,
): Promise<PresentationStateRow | null> {
  const { data, error } = await client
    .from('draw_presentations')
    .update({ presentation_status: 'revealed', completed_at: completedAt })
    .eq('id', presentationId)
    .eq('presentation_status', 'spinning')
    .select(PRESENTATION_COLUMNS)
    .maybeSingle()
  if (error) throwDbError('Failed to finalize the presentation', error)
  return (data as PresentationStateRow | null) ?? null
}

/**
 * Counts the presentations of an execution by state.
 *
 * It works on the rows that were already read, so the administrator view does
 * not pay for a second query.
 */
export function countPresentationStatuses(
  rows: PresentationStateRow[],
): Record<PresentationStatus, number> & { total: number } {
  const counts = {
    pending: 0,
    ready: 0,
    spinning: 0,
    revealed: 0,
    failed: 0,
    total: rows.length,
  }
  for (const row of rows) {
    counts[row.presentation_status] += 1
  }
  return counts
}

/**
 * Display name of the recipient of the participant's own assignment.
 *
 * This is the **only** assignment a participant may ever read. The recipient
 * is resolved with an embedded resource (one round trip instead of two) and
 * the query is always filtered by the giver, so no other assignment can be
 * reached from here.
 */
export async function getOwnReceiverDisplayName(
  client: SupabaseClient,
  executionId: string,
  memberId: string,
): Promise<string | null> {
  const { data, error } = await client
    .from('assignments')
    .select(
      'receiver_member_id, receiver:event_members!assignments_receiver_member_id_fkey(display_name_snapshot)',
    )
    .eq('execution_id', executionId)
    .eq('giver_member_id', memberId)
    .maybeSingle()
  if (error) throwDbError('Failed to load the assignment', error)

  const row = data as {
    receiver_member_id: string
    receiver: { display_name_snapshot: string } | null
  } | null
  return row?.receiver?.display_name_snapshot ?? null
}

/** Arms the reveal of the current execution (database function). */
export async function startPresentationTransaction(
  client: SupabaseClient,
  input: { eventId: string; startedBy: string },
): Promise<{
  executionId: string
  executionNumber: number
  armed: number
  total: number
}> {
  const { data, error } = await client.rpc('start_presentation', {
    p_event_id: input.eventId,
    p_started_by: input.startedBy,
  })
  if (error) {
    if (error.code === 'P0002') {
      throw createError({ statusCode: 404, statusMessage: 'Event not found' })
    }
    if (error.code === '22023') {
      throw createError({ statusCode: 409, statusMessage: error.message })
    }
    throwDbError('Failed to start the presentation', error)
  }
  const result = (data ?? {}) as Record<string, unknown>
  return {
    executionId: String(result.execution_id ?? ''),
    executionNumber: Number(result.execution_number ?? 0),
    armed: Number(result.armed ?? 0),
    total: Number(result.total ?? 0),
  }
}

/** Closes the event (database function): it checks the individual reveals. */
export async function finishPresentationTransaction(
  client: SupabaseClient,
  input: { eventId: string; force: boolean },
): Promise<{ notRevealed: number; forced: boolean }> {
  const { data, error } = await client.rpc('finish_presentation', {
    p_event_id: input.eventId,
    p_force: input.force,
  })
  if (error) {
    if (error.code === 'P0002') {
      throw createError({ statusCode: 404, statusMessage: 'Event not found' })
    }
    if (error.code === '22023') {
      throw createError({ statusCode: 409, statusMessage: error.message })
    }
    throwDbError('Failed to finish the presentation', error)
  }
  const result = (data ?? {}) as Record<string, unknown>
  return {
    notRevealed: Number(result.not_revealed ?? 0),
    forced: Boolean(result.forced),
  }
}
