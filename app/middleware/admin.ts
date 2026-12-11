export default defineNuxtRouteMiddleware(async (to) => {
  const user = useAuthUser()
  if (user.value) {
    if (user.value.accountType !== 'admin') {
      return navigateTo('/')
    }
    return
  }

  await fetchCurrentUser()
  const currentUser = useAuthUser().value
  if (!currentUser || currentUser.accountType !== 'admin') {
    return navigateTo('/login')
  }
})
