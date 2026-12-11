import { getDashboard } from '../../services/admin-dashboard.service'

export default defineEventHandler(async (event) => {
  return await getDashboard(event)
})
