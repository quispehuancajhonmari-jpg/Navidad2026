import { getCurrentAuthUser } from '../../services/auth.service'

export default defineEventHandler(async (event) => {
  const user = await getCurrentAuthUser(event)
  return { user }
})
