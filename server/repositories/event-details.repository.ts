import type { SupabaseClient } from '@supabase/supabase-js'
import type { EventDetails } from '../../shared/types/event-details'
import { EMPTY_EVENT_DETAILS } from '../../shared/types/event-details'
import { throwDbError } from '../utils/db-errors'

export type EventDetailsRow = {
  event_id: string
  description: string | null
  location_name: string | null
  location_address: string | null
  location_description: string | null
  location_maps_url: string | null
  schedule: unknown
  children: unknown
  football_teams: unknown
  created_at: string
  updated_at: string
}

export const EVENT_DETAILS_COLUMNS =
  'event_id, description, location_name, location_address, location_description, location_maps_url, schedule, children, football_teams, created_at, updated_at'

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : []
}

function asChildren(value: unknown): EventDetails['children'] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { girls: [], boys: [] }
  }
  const record = value as Record<string, unknown>
  return {
    girls: asArray(record.girls),
    boys: asArray(record.boys),
  }
}

export function toEventDetails(row: EventDetailsRow): EventDetails {
  return {
    eventId: row.event_id,
    description: row.description,
    location: {
      name: row.location_name,
      address: row.location_address,
      description: row.location_description,
      mapsUrl: row.location_maps_url,
    },
    schedule: asArray(row.schedule),
    children: asChildren(row.children),
    footballTeams: asArray(row.football_teams),
  }
}

export async function getEventDetailsRecord(
  client: SupabaseClient,
  eventId: string,
): Promise<EventDetails | null> {
  const { data, error } = await client
    .from('event_details')
    .select(EVENT_DETAILS_COLUMNS)
    .eq('event_id', eventId)
    .maybeSingle()
  if (error) throwDbError('Failed to load event details', error)
  if (!data) return null
  return toEventDetails(data as EventDetailsRow)
}

export function emptyEventDetails(eventId: string): EventDetails {
  return { eventId, ...structuredClone(EMPTY_EVENT_DETAILS) }
}

export async function upsertEventDetailsRecord(
  client: SupabaseClient,
  eventId: string,
  patch: Partial<{
    description: string | null
    locationName: string | null
    locationAddress: string | null
    locationDescription: string | null
    locationMapsUrl: string | null
    schedule: unknown
    children: unknown
    footballTeams: unknown
  }>,
): Promise<EventDetails> {
  const payload: Record<string, unknown> = { event_id: eventId }
  if (patch.description !== undefined) payload.description = patch.description
  if (patch.locationName !== undefined) payload.location_name = patch.locationName
  if (patch.locationAddress !== undefined) payload.location_address = patch.locationAddress
  if (patch.locationDescription !== undefined)
    payload.location_description = patch.locationDescription
  if (patch.locationMapsUrl !== undefined) payload.location_maps_url = patch.locationMapsUrl
  if (patch.schedule !== undefined) payload.schedule = patch.schedule
  if (patch.children !== undefined) payload.children = patch.children
  if (patch.footballTeams !== undefined) payload.football_teams = patch.footballTeams

  const { data, error } = await client
    .from('event_details')
    .upsert(payload, { onConflict: 'event_id' })
    .select(EVENT_DETAILS_COLUMNS)
    .single()
  if (error || !data) throwDbError('Failed to save event details', error)
  return toEventDetails(data as EventDetailsRow)
}
