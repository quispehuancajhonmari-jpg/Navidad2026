import { createEvent } from '../../../services/admin-events.service'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  return await createEvent(event, body)
})
