import type { SupabaseClient } from '@supabase/supabase-js'
import type { DrawExecutionStatus, PresentationStatus } from '../../shared/types/domain'
import type { DrawReport } from '../../shared/types/draw'
import { throwDbError } from '../utils/db-errors'

/**
 * Access to the draw engine tables (`draw_executions`, `assignments`,
 * `draw_presentations`). The transactional part lives in the database
 * function `execute_draw` (see supabase/migrations/202612110005_draw_execution.sql);
 * this repository only reads the results and calls that function.
 */

export type DrawExecutionRow = {
  id: string
  event_id: string
  execution_number: number
  algorithm_version: string
  status: DrawExecutionStatus
  idempotency_key: string | null
  is_current: boolean
  started_at: string
  completed_at: string | null
  created_by: string
  created_at: string
  /** Snapshot of the validation report (statistics + documented exceptions). */
  report: DrawReport | null
}

export type AssignmentRow = {
  id: string
  execution_id: string
  giver_member_id: string
  receiver_member_id: string
  created_at: string
}

export type PresentationRow = {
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

export const DRAW_EXECUTION_COLUMNS =
  'id, event_id, execution_number, algorithm_version, status, idempotency_key, is_current, started_at, completed_at, created_by, created_at, report'

export const ASSIGNMENT_COLUMNS =
  'id, execution_id, giver_member_id, receiver_member_id, created_at'

export const PRESENTATION_COLUMNS =
  'id, execution_id, participant_id, animation_duration_ms, reveal_at, presentation_status, started_at, completed_at, created_at'

export type ExecuteDrawInput = {
  eventId: string
  idempotencyKey: string
  createdBy: string
  algorithmVersion: string
  assignments: Array<{ giverMemberId: string; receiverMemberId: string }>
  presentations: Array<{ participantId: string; animationDurationMs: number }>
  /** Snapshot of the validation report, persisted with the execution. */
  report: DrawReport
}

export type ExecuteDrawOutcome = {
  executionId: string
  executionNumber: number
  isCurrent: boolean
  assignmentCount: number
  presentationCount: number
  /** True when the idempotency key matched an existing execution. */
  replayed: boolean
}

/**
 * Runs the whole draw inside a single database transaction. The function
 * locks the event row, so two concurrent executions of the same event are
 * serialized instead of producing incompatible results.
 */
export async function executeDrawTransaction(
  client: SupabaseClient,
  input: ExecuteDrawInput,
): Promise<ExecuteDrawOutcome> {
  const { data, error } = await client.rpc('execute_draw', {
    p_event_id: input.eventId,
    p_idempotency_key: input.idempotencyKey,
    p_created_by: input.createdBy,
    p_algorithm_version: input.algorithmVersion,
    p_assignments: input.assignments,
    p_presentations: input.presentations,
    p_report: input.report,
  })

  if (error) {
    // The database function raises controlled errors; map them to safe HTTP
    // errors instead of leaking the raw payload.
    if (error.code === 'P0002') {
      throw createError({ statusCode: 404, statusMessage: 'Event not found' })
    }
    if (error.code === '22023') {
      throw createError({ statusCode: 409, statusMessage: error.message })
    }
    throwDbError('Failed to execute the draw', error)
  }

  const result = (data ?? {}) as Record<string, unknown>
  return {
    executionId: String(result.execution_id ?? ''),
    executionNumber: Number(result.execution_number ?? 0),
    isCurrent: Boolean(result.is_current),
    assignmentCount: Number(result.assignment_count ?? 0),
    presentationCount: Number(result.presentation_count ?? 0),
    replayed: Boolean(result.replayed),
  }
}

export async function getExecutionRecord(
  client: SupabaseClient,
  executionId: string,
): Promise<DrawExecutionRow | null> {
  const { data, error } = await client
    .from('draw_executions')
    .select(DRAW_EXECUTION_COLUMNS)
    .eq('id', executionId)
    .maybeSingle()
  if (error) throwDbError('Failed to load draw execution', error)
  return (data as DrawExecutionRow | null) ?? null
}

export async function getCurrentExecutionRecord(
  client: SupabaseClient,
  eventId: string,
): Promise<DrawExecutionRow | null> {
  const { data, error } = await client
    .from('draw_executions')
    .select(DRAW_EXECUTION_COLUMNS)
    .eq('event_id', eventId)
    .eq('is_current', true)
    .maybeSingle()
  if (error) throwDbError('Failed to load current draw execution', error)
  return (data as DrawExecutionRow | null) ?? null
}

export async function getExecutionByIdempotencyKey(
  client: SupabaseClient,
  eventId: string,
  idempotencyKey: string,
): Promise<DrawExecutionRow | null> {
  const { data, error } = await client
    .from('draw_executions')
    .select(DRAW_EXECUTION_COLUMNS)
    .eq('event_id', eventId)
    .eq('idempotency_key', idempotencyKey)
    .maybeSingle()
  if (error) throwDbError('Failed to load draw execution', error)
  return (data as DrawExecutionRow | null) ?? null
}

export async function listExecutionAssignments(
  client: SupabaseClient,
  executionId: string,
): Promise<AssignmentRow[]> {
  const { data, error } = await client
    .from('assignments')
    .select(ASSIGNMENT_COLUMNS)
    .eq('execution_id', executionId)
    .order('created_at', { ascending: true })
  if (error) throwDbError('Failed to load assignments', error)
  return (data ?? []) as AssignmentRow[]
}

export async function listExecutionPresentations(
  client: SupabaseClient,
  executionId: string,
): Promise<PresentationRow[]> {
  const { data, error } = await client
    .from('draw_presentations')
    .select(PRESENTATION_COLUMNS)
    .eq('execution_id', executionId)
    .order('created_at', { ascending: true })
  if (error) throwDbError('Failed to load presentations', error)
  return (data ?? []) as PresentationRow[]
}

/** Number of participants that already saw their result (RS-11 warning). */
export async function countRevealedPresentations(
  client: SupabaseClient,
  executionId: string,
): Promise<number> {
  const { count, error } = await client
    .from('draw_presentations')
    .select('id', { count: 'exact', head: true })
    .eq('execution_id', executionId)
    .eq('presentation_status', 'revealed')
  if (error) throwDbError('Failed to count revealed presentations', error)
  return count ?? 0
}
