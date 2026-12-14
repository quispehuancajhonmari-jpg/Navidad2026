import { updateAdminEventDetails } from '../../../../services/admin-event-details.service'

export default defineEventHandler(async (event) => {
  const eventId = getRouterParam(event, 'id') as string
  const body = await readBody(event)
  return await updateAdminEventDetails(event, eventId, body)
})
