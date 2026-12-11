import { listFamilies } from '../../../services/admin-families.service'

export default defineEventHandler(async (event) => {
  return await listFamilies(event)
})
