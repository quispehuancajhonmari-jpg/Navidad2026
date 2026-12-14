import { getParticipantEventDetails } from '../../../../services/participant-event-details.service'

export default defineEventHandler(async (event) => {
  const eventId = getRouterParam(event, 'id') as string
  return await getParticipantEventDetails(event, eventId)
})
