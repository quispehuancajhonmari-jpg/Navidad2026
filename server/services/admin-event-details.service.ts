import type { H3Event } from 'h3'
import type { EventDetails } from '../../shared/types/event-details'
import { eventDetailsPatchSchema } from '../../shared/schemas/event-details'
import { requireAdminUser } from './auth.service'
import { recordAdminAction } from './audit.service'
import { parseInput } from '../utils/validation'
import { useSupabaseAdmin } from '../utils/supabase'
import { getEventRow } from '../repositories/events.repository'
import {
  emptyEventDetails,
  getEventDetailsRecord,
  upsertEventDetailsRecord,
} from '../repositories/event-details.repository'

async function ensureEventExists(event: H3Event, eventId: string) {
  const admin = useSupabaseAdmin(event)
  const row = await getEventRow(admin, eventId)
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Event not found' })
  return { admin, row }
}

export async function getAdminEventDetails(
  event: H3Event,
  eventId: string,
): Promise<{ details: EventDetails }> {
  await requireAdminUser(event)
  const { admin } = await ensureEventExists(event, eventId)
  const details = (await getEventDetailsRecord(admin, eventId)) ?? emptyEventDetails(eventId)
  return { details }
}

export async function updateAdminEventDetails(
  event: H3Event,
  eventId: string,
  input: unknown,
): Promise<{ details: EventDetails }> {
  const actor = await requireAdminUser(event)
  const data = parseInput(eventDetailsPatchSchema, input)
  if (Object.keys(data).length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'No changes provided' })
  }

  const { admin } = await ensureEventExists(event, eventId)

  const patch: Parameters<typeof upsertEventDetailsRecord>[2] = {}
  if (data.description !== undefined) patch.description = data.description
  if (data.location) {
    if (data.location.name !== undefined) patch.locationName = data.location.name
    if (data.location.address !== undefined) patch.locationAddress = data.location.address
    if (data.location.description !== undefined)
      patch.locationDescription = data.location.description
    if (data.location.mapsUrl !== undefined) patch.locationMapsUrl = data.location.mapsUrl
  }
  if (data.schedule !== undefined) patch.schedule = data.schedule
  if (data.children !== undefined) patch.children = data.children
  if (data.footballTeams !== undefined) patch.footballTeams = data.footballTeams

  const details = await upsertEventDetailsRecord(admin, eventId, patch)

  await recordAdminAction(event, actor, {
    action: 'event.details.update',
    entityType: 'event',
    entityId: eventId,
    metadata: { sections: Object.keys(data) },
  })

  return { details }
}
