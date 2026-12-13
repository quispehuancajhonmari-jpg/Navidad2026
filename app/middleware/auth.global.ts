export default defineNuxtRouteMiddleware(async (to) => {
  const publicPaths = ['/login', '/security-tips']
  if (publicPaths.includes(to.path)) return

  const user = useAuthUser()
  if (user.value) return

  await fetchCurrentUser()
  if (!useAuthUser().value) {
    return navigateTo('/login')
  }
})
