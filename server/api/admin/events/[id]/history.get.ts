import { getEventHistory } from '../../../../services/admin-events.service'

export default defineEventHandler(async (event) => {
  const eventId = getRouterParam(event, 'id')!
  return await getEventHistory(event, eventId)
})
