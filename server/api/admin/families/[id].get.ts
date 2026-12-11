import { getFamily } from '../../../services/admin-families.service'

export default defineEventHandler(async (event) => {
  const familyId = getRouterParam(event, 'id')!
  return await getFamily(event, familyId)
})
