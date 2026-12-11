import { transitionEventStatus } from '../../../../services/admin-events.service'

export default defineEventHandler(async (event) => {
  const eventId = getRouterParam(event, 'id')!
  const body = await readBody(event)
  return await transitionEventStatus(event, eventId, body)
})
