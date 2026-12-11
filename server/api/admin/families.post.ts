import { createFamily } from '../../services/admin-families.service'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  return await createFamily(event, body)
})
