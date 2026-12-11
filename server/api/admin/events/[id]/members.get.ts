import { listEnrollments } from '../../../../services/admin-enrollments.service'

export default defineEventHandler(async (event) => {
  const eventId = getRouterParam(event, 'id')!
  return await listEnrollments(event, eventId)
})
