import { startParticipantSpin } from '../../../../services/presentation.service'

export default defineEventHandler(async (event) => {
  const eventId = getRouterParam(event, 'id') as string
  return await startParticipantSpin(event, eventId)
})
