import { resetFamilyPassword } from '../../../../services/auth.service'

export default defineEventHandler(async (event) => {
  const familyId = getRouterParam(event, 'id')!
  const body = await readBody(event)
  return await resetFamilyPassword(event, { ...body, familyId })
})