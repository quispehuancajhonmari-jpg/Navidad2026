import { resetFamilyPassword } from '../../services/auth.service'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  return await resetFamilyPassword(event, body)
})
