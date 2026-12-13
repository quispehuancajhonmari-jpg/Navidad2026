import { finishEventPresentation } from '../../../../../services/presentation.service'

export default defineEventHandler(async (event) => {
  const eventId = getRouterParam(event, 'id') as string
  const body = await readBody(event)
  return { presentation: await finishEventPresentation(event, eventId, body ?? {}) }
})
