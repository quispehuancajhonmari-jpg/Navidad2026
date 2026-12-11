import { removeEnrollment } from '../../../../../services/admin-enrollments.service'

export default defineEventHandler(async (event) => {
  const eventId = getRouterParam(event, 'id')!
  const memberId = getRouterParam(event, 'memberId')!
  return await removeEnrollment(event, eventId, memberId)
})
