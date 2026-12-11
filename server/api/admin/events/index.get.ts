import { listEvents } from '../../../services/admin-events.service'

export default defineEventHandler(async (event) => {
  return await listEvents(event)
})
