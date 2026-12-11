import type { SupabaseClient } from '@supabase/supabase-js'
import type { DrawExecutionStatus } from '../../shared/types/domain'
import type { EventHistoryEntry } from '../../shared/types/admin'
import { throwDbError } from '../utils/db-errors'

export type DrawExecutionRow = {
  id: string
  event_id: string
  execution_number: number
  algorithm_version: string
  status: DrawExecutionStatus
  is_current: boolean
  started_at: string
  completed_at: string | null
  created_by: string
  created_at: string
}

const EXECUTION_COLUMNS =
  'id, event_id, execution_number, algorithm_version, status, is_current, started_at, completed_at, created_by, created_at'

export async function listExecutionRecords(
  client: SupabaseClient,
  eventId: string,
): Promise<DrawExecutionRow[]> {
  const { data, error } = await client
    .from('draw_executions')
    .select(EXECUTION_COLUMNS)
    .eq('event_id', eventId)
    .order('execution_number', { ascending: false })
  if (error) throwDbError('Failed to load draw history', error)
  return (data ?? []) as DrawExecutionRow[]
}

export async function countExecutionsForEvent(
  client: SupabaseClient,
  eventId: string,
): Promise<number> {
  const { count, error } = await client
    .from('draw_executions')
    .select('id', { count: 'exact', head: true })
    .eq('event_id', eventId)
  if (error) throwDbError('Failed to check draw history', error)
  return count ?? 0
}

export async function hasExecutionsCreatedBy(
  client: SupabaseClient,
  userId: string,
): Promise<boolean> {
  const { count, error } = await client
    .from('draw_executions')
    .select('id', { count: 'exact', head: true })
    .eq('created_by', userId)
  if (error) throwDbError('Failed to check draw history', error)
  return (count ?? 0) > 0
}

export async function listEventHistory(
  client: SupabaseClient,
  eventId: string,
): Promise<EventHistoryEntry[]> {
  const executions = await listExecutionRecords(client, eventId)
  if (executions.length === 0) return []

  const executionIds = executions.map((execution) => execution.id)
  const creatorIds = Array.from(new Set(executions.map((execution) => execution.created_by)))

  const [assignments, presentations, creators] = await Promise.all([
    client.from('assignments').select('execution_id').in('execution_id', executionIds),
    client.from('draw_presentations').select('execution_id').in('execution_id', executionIds),
    client.from('profiles').select('id, display_name, username').in('id', creatorIds),
  ])

  if (assignments.error) throwDbError('Failed to load assignment counts', assignments.error)
  if (presentations.error) throwDbError('Failed to load presentation counts', presentations.error)
  if (creators.error) throwDbError('Failed to load draw authors', creators.error)

  const assignmentCounts = new Map<string, number>()
  for (const row of (assignments.data ?? []) as Array<{ execution_id: string }>) {
    assignmentCounts.set(row.execution_id, (assignmentCounts.get(row.execution_id) ?? 0) + 1)
  }
  const presentationCounts = new Map<string, number>()
  for (const row of (presentations.data ?? []) as Array<{ execution_id: string }>) {
    presentationCounts.set(row.execution_id, (presentationCounts.get(row.execution_id) ?? 0) + 1)
  }
  const creatorNames = new Map(
    ((creators.data ?? []) as Array<{ id: string; display_name: string | null; username: string }>).map(
      (row) => [row.id, row.display_name || row.username],
    ),
  )

  return executions.map((execution) => ({
    id: execution.id,
    executionNumber: execution.execution_number,
    algorithmVersion: execution.algorithm_version,
    status: execution.status,
    isCurrent: execution.is_current,
    startedAt: execution.started_at,
    completedAt: execution.completed_at,
    createdAt: execution.created_at,
    createdBy: execution.created_by,
    createdByName: creatorNames.get(execution.created_by) ?? null,
    assignmentCount: assignmentCounts.get(execution.id) ?? 0,
    presentationCount: presentationCounts.get(execution.id) ?? 0,
  }))
}
