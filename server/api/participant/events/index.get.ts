import { listParticipantEvents } from '../../../services/presentation.service'

export default defineEventHandler(async (event) => {
  const events = await listParticipantEvents(event)
  return { events }
})
