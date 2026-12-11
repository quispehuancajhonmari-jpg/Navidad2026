import type { H3Event } from 'h3'
import type { EventStatus } from '../../shared/types/domain'
import { canTransitionEventStatus } from '../../shared/types/domain'
import type { EventHistoryEntry, EventSummary } from '../../shared/types/admin'
import {
  eventCreateSchema,
  eventStatusUpdateSchema,
  eventUpdateSchema,
} from '../../shared/schemas/admin'
import { requireAdminUser } from './auth.service'
import { recordAdminAction } from './audit.service'
import { parseInput } from '../utils/validation'
import { useSupabaseAdmin } from '../utils/supabase'
import {
  createEventRecord,
  deleteEventRecord,
  getEventRecord,
  listEventRecords,
  toEventSummary,
  updateEventRecord,
} from '../repositories/events.repository'
import { countActiveEventMembers } from '../repositories/event-members.repository'
import { countExecutionsForEvent, listEventHistory } from '../repositories/history.repository'

export async function listEvents(event: H3Event): Promise<{ events: EventSummary[] }> {
  await requireAdminUser(event)
  const admin = useSupabaseAdmin(event)
  return { events: await listEventRecords(admin) }
}

export async function getEvent(event: H3Event, eventId: string): Promise<{ event: EventSummary }> {
  await requireAdminUser(event)
  const admin = useSupabaseAdmin(event)
  const eventRow = await getEventRecord(admin, eventId)
  if (!eventRow) throw createError({ statusCode: 404, statusMessage: 'Event not found' })
  return { event: eventRow }
}

export async function createEvent(event: H3Event, input: unknown) {
  const actor = await requireAdminUser(event)
  const data = parseInput(eventCreateSchema, input)
  const admin = useSupabaseAdmin(event)
  const row = await createEventRecord(admin, data)
  await recordAdminAction(event, actor, {
    action: 'event.create',
    entityType: 'event',
    entityId: row.id,
    metadata: { name: row.name, year: row.year },
  })
  return { event: toEventSummary(row) }
}

export async function updateEvent(event: H3Event, eventId: string, input: unknown) {
  const actor = await requireAdminUser(event)
  const data = parseInput(eventUpdateSchema, input)
  const admin = useSupabaseAdmin(event)
  const row = await updateEventRecord(admin, eventId, data)
  await recordAdminAction(event, actor, {
    action: 'event.update',
    entityType: 'event',
    entityId: row.id,
    metadata: { fields: Object.keys(data) },
  })
  return { event: toEventSummary(row) }
}

export async function transitionEventStatus(event: H3Event, eventId: string, input: unknown) {
  const actor = await requireAdminUser(event)
  const data = parseInput(eventStatusUpdateSchema, input)
  const admin = useSupabaseAdmin(event)
  const current = await getEventRecord(admin, eventId)
  if (!current) throw createError({ statusCode: 404, statusMessage: 'Event not found' })

  if (current.status === data.status) return { event: current }
  if (!canTransitionEventStatus(current.status, data.status)) {
    throw createError({
      statusCode: 409,
      statusMessage: `Cannot change status from ${current.status} to ${data.status}`,
    })
  }

  if (data.status === 'ready') {
    const activeMembers = await countActiveEventMembers(admin, eventId)
    if (activeMembers < 2) {
      throw createError({
        statusCode: 409,
        statusMessage: 'At least two active participants are required before marking an event ready',
      })
    }
  }

  const row = await updateEventRecord(admin, eventId, { status: data.status })
  await recordAdminAction(event, actor, {
    action: 'event.status',
    entityType: 'event',
    entityId: row.id,
    metadata: { from: current.status, to: data.status },
  })
  return { event: toEventSummary(row) }
}

export async function deleteEvent(event: H3Event, eventId: string) {
  const actor = await requireAdminUser(event)
  const admin = useSupabaseAdmin(event)
  const current = await getEventRecord(admin, eventId)
  if (!current) throw createError({ statusCode: 404, statusMessage: 'Event not found' })

  if ((await countExecutionsForEvent(admin, eventId)) > 0) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Cannot delete an event with draw history. Cancel it instead.',
    })
  }
  if (!['draft', 'cancelled'].includes(current.status)) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Only draft or cancelled events without draws can be deleted',
    })
  }

  await deleteEventRecord(admin, eventId)
  await recordAdminAction(event, actor, {
    action: 'event.delete',
    entityType: 'event',
    entityId: eventId,
    metadata: { name: current.name, year: current.year, status: current.status },
  })
  return { ok: true }
}

export async function getEventHistory(
  event: H3Event,
  eventId: string,
): Promise<{ executions: EventHistoryEntry[] }> {
  await requireAdminUser(event)
  const admin = useSupabaseAdmin(event)
  const eventRow = await getEventRecord(admin, eventId)
  if (!eventRow) throw createError({ statusCode: 404, statusMessage: 'Event not found' })
  return { executions: await listEventHistory(admin, eventId) }
}

export function assertEventStatus(status: EventStatus): EventStatus {
  return status
}
