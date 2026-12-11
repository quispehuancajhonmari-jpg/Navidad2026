import { listAvailableParticipants } from '../../../../services/admin-users.service'

export default defineEventHandler(async (event) => {
  const eventId = getRouterParam(event, 'id')!
  return await listAvailableParticipants(event, eventId)
})
