import type { SupabaseClient } from '@supabase/supabase-js'
import type { EventStatus } from '../../shared/types/domain'
import type { EventSummary } from '../../shared/types/admin'
import { throwDbError } from '../utils/db-errors'

export type EventRow = {
  id: string
  name: string
  year: number
  event_date: string | null
  budget: number | string | null
  status: EventStatus
  created_at: string
  updated_at: string
}

export const EVENT_COLUMNS = 'id, name, year, event_date, budget, status, created_at, updated_at'

export function toEventSummary(row: EventRow, memberCount = 0): EventSummary {
  return {
    id: row.id,
    name: row.name,
    year: row.year,
    eventDate: row.event_date,
    budget: row.budget === null ? null : Number(row.budget),
    status: row.status,
    memberCount,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

async function memberCounts(client: SupabaseClient): Promise<Map<string, number>> {
  const { data, error } = await client.from('event_members').select('event_id')
  if (error) throwDbError('Failed to count event members', error)
  const counts = new Map<string, number>()
  for (const row of (data ?? []) as Array<{ event_id: string }>) {
    counts.set(row.event_id, (counts.get(row.event_id) ?? 0) + 1)
  }
  return counts
}

export async function listEventRecords(client: SupabaseClient): Promise<EventSummary[]> {
  const [{ data, error }, counts] = await Promise.all([
    client
      .from('events')
      .select(EVENT_COLUMNS)
      .order('year', { ascending: false })
      .order('created_at', { ascending: false }),
    memberCounts(client),
  ])
  if (error) throwDbError('Failed to list events', error)
  return ((data ?? []) as EventRow[]).map((row) => toEventSummary(row, counts.get(row.id) ?? 0))
}

export async function getEventRecord(
  client: SupabaseClient,
  id: string,
): Promise<EventSummary | null> {
  const { data, error } = await client.from('events').select(EVENT_COLUMNS).eq('id', id).maybeSingle()
  if (error) throwDbError('Failed to load event', error)
  if (!data) return null
  const { count, error: countError } = await client
    .from('event_members')
    .select('id', { count: 'exact', head: true })
    .eq('event_id', id)
  if (countError) throwDbError('Failed to count event members', countError)
  return toEventSummary(data as EventRow, count ?? 0)
}

export async function getEventRow(client: SupabaseClient, id: string): Promise<EventRow | null> {
  const { data, error } = await client.from('events').select(EVENT_COLUMNS).eq('id', id).maybeSingle()
  if (error) throwDbError('Failed to load event', error)
  return (data as EventRow | null) ?? null
}

export async function createEventRecord(
  client: SupabaseClient,
  input: {
    name: string
    year: number
    eventDate?: string | null
    budget?: number | null
    status?: EventStatus
  },
): Promise<EventRow> {
  const { data, error } = await client
    .from('events')
    .insert({
      name: input.name,
      year: input.year,
      event_date: input.eventDate ?? null,
      budget: input.budget ?? null,
      status: input.status ?? 'draft',
    })
    .select(EVENT_COLUMNS)
    .single()
  if (error || !data) throwDbError('Failed to create event', error)
  return data as EventRow
}

export async function updateEventRecord(
  client: SupabaseClient,
  id: string,
  input: {
    name?: string
    year?: number
    eventDate?: string | null
    budget?: number | null
    status?: EventStatus
  },
): Promise<EventRow> {
  const patch: Record<string, unknown> = {}
  if (input.name !== undefined) patch.name = input.name
  if (input.year !== undefined) patch.year = input.year
  if (input.eventDate !== undefined) patch.event_date = input.eventDate
  if (input.budget !== undefined) patch.budget = input.budget
  if (input.status !== undefined) patch.status = input.status
  const { data, error } = await client
    .from('events')
    .update(patch)
    .eq('id', id)
    .select(EVENT_COLUMNS)
    .maybeSingle()
  if (error) throwDbError('Failed to update event', error)
  if (!data) throw createError({ statusCode: 404, statusMessage: 'Event not found' })
  return data as EventRow
}

export async function deleteEventRecord(client: SupabaseClient, id: string): Promise<void> {
  const { error } = await client.from('events').delete().eq('id', id)
  if (error) throwDbError('Failed to delete event', error)
}
