import { getAdminPresentationState } from '../../../../../services/presentation.service'

export default defineEventHandler(async (event) => {
  const eventId = getRouterParam(event, 'id') as string
  return { presentation: await getAdminPresentationState(event, eventId) }
})
