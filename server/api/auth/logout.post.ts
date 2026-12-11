import { logoutCurrentUser } from '../../services/auth.service'

export default defineEventHandler(async (event) => {
  return await logoutCurrentUser(event)
})
