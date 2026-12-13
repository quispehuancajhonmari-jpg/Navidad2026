import { getExecutionDetail } from '../../../../../services/draw.service'

export default defineEventHandler(async (event) => {
  const eventId = getRouterParam(event, 'id') as string
  const executionId = getRouterParam(event, 'executionId') as string
  return { execution: await getExecutionDetail(event, eventId, executionId) }
})
