import type { AuthUser } from '../../shared/types/auth'

export const useAuthUser = () => useState<AuthUser | null>('auth-user', () => null)

export async function fetchCurrentUser() {
  const userState = useAuthUser()
  try {
    // useRequestFetch forwards the incoming cookies during SSR; plain $fetch
    // would drop the session and look the user out.
    const requestFetch = useRequestFetch()
    const res = await requestFetch<{ user: AuthUser | null }>('/api/auth/me')
    userState.value = res.user
  } catch {
    userState.value = null
  }
  return userState.value
}

export async function login(username: string, password: string) {
  const res = await $fetch<{ user: AuthUser }>('/api/auth/login', {
    method: 'POST',
    body: { username, password },
  })
  useAuthUser().value = res.user
  return res.user
}

export async function logout() {
  await $fetch('/api/auth/logout', { method: 'POST' })
  useAuthUser().value = null
  await navigateTo('/login')
}
