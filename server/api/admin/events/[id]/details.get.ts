import { getAdminEventDetails } from '../../../../services/admin-event-details.service'

export default defineEventHandler(async (event) => {
  const eventId = getRouterParam(event, 'id') as string
  return await getAdminEventDetails(event, eventId)
})
