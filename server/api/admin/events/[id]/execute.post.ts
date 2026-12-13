import { executeDraw } from '../../../../services/draw.service'

export default defineEventHandler(async (event) => {
  const eventId = getRouterParam(event, 'id') as string
  const body = await readBody(event)
  return await executeDraw(event, eventId, body)
})
