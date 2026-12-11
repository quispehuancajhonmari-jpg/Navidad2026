import { provisionUser } from '../../services/admin-auth.service'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  return await provisionUser(event, body)
})
