import { updateEnrollment } from '../../../../../services/admin-enrollments.service'

export default defineEventHandler(async (event) => {
  const eventId = getRouterParam(event, 'id')!
  const memberId = getRouterParam(event, 'memberId')!
  const body = await readBody(event)
  return await updateEnrollment(event, eventId, memberId, body)
})
