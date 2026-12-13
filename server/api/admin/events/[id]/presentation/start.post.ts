import { startEventPresentation } from '../../../../../services/presentation.service'

export default defineEventHandler(async (event) => {
  const eventId = getRouterParam(event, 'id') as string
  return { presentation: await startEventPresentation(event, eventId) }
})
