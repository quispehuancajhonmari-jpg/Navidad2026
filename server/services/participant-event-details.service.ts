import type { H3Event } from 'h3'
import type { EventDetails } from '../../shared/types/event-details'
import { requireAuthUser } from './auth.service'
import { useSupabaseAdmin } from '../utils/supabase'
import { getEventRow } from '../repositories/events.repository'
import { emptyEventDetails, getEventDetailsRecord } from '../repositories/event-details.repository'

/**
 * Public (to enrolled participants) event info. Identity comes from the session
 * and access is limited to active members of the event.
 */
export async function getParticipantEventDetails(
  event: H3Event,
  eventId: string,
): Promise<{ details: EventDetails; eventName: string }> {
  const user = await requireAuthUser(event)
  const admin = useSupabaseAdmin(event)

  const [domainEvent, membershipResult] = await Promise.all([
    getEventRow(admin, eventId),
    admin
      .from('event_members')
      .select('id')
      .eq('event_id', eventId)
      .eq('user_id', user.id)
      .eq('membership_status', 'active')
      .maybeSingle(),
  ])

  if (!domainEvent) throw createError({ statusCode: 404, statusMessage: 'Event not found' })
  if (membershipResult.error) {
    throw createError({ statusCode: 500, statusMessage: 'Failed to load the enrollment' })
  }
  if (!membershipResult.data) {
    throw createError({ statusCode: 403, statusMessage: 'You are not enrolled in this event' })
  }

  const details = (await getEventDetailsRecord(admin, eventId)) ?? emptyEventDetails(eventId)
  return { details, eventName: domainEvent.name }
}
