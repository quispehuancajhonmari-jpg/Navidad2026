export default defineNuxtRouteMiddleware(async (to) => {
  if (to.path === '/login') return

  const user = useAuthUser()
  if (user.value) return

  await fetchCurrentUser()
  if (!useAuthUser().value) {
    return navigateTo('/login')
  }
})
