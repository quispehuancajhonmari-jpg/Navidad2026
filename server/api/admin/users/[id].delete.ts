import { deleteUser } from '../../../services/admin-users.service'

export default defineEventHandler(async (event) => {
  const userId = getRouterParam(event, 'id')!
  return await deleteUser(event, userId)
})
