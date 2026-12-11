import { addEnrollment } from '../../../../services/admin-enrollments.service'

export default defineEventHandler(async (event) => {
  const eventId = getRouterParam(event, 'id')!
  const body = await readBody(event)
  return await addEnrollment(event, eventId, body)
})
