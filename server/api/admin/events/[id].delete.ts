import { deleteEvent } from '../../../services/admin-events.service'

export default defineEventHandler(async (event) => {
  const eventId = getRouterParam(event, 'id')!
  return await deleteEvent(event, eventId)
})
