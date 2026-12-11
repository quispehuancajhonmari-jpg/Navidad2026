import { listAuditHistory } from '../../services/audit.service'

export default defineEventHandler(async (event) => {
  return await listAuditHistory(event, getQuery(event))
})
