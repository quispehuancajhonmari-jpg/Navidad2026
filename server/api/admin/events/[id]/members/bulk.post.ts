import { bulkEnroll } from '../../../../../services/admin-enrollments.service'

export default defineEventHandler(async (event) => {
  const eventId = getRouterParam(event, 'id')!
  const body = await readBody(event)
  return await bulkEnroll(event, eventId, body)
})
