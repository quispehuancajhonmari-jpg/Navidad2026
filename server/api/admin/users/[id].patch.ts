import { updateUser } from '../../../services/admin-users.service'

export default defineEventHandler(async (event) => {
  const userId = getRouterParam(event, 'id')!
  const body = await readBody(event)
  return await updateUser(event, userId, body)
})
