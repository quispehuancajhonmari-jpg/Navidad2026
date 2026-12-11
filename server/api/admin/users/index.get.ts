import { listParticipants } from '../../../services/admin-users.service'

export default defineEventHandler(async (event) => {
  return await listParticipants(event, getQuery(event))
})
