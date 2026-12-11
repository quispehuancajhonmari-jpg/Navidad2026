import { updateFamily } from '../../../services/admin-families.service'

export default defineEventHandler(async (event) => {
  const familyId = getRouterParam(event, 'id')!
  const body = await readBody(event)
  return await updateFamily(event, familyId, body)
})
