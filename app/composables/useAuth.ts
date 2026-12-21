import type { AuthUser } from '#shared/types'
import type { LoginInput } from '#shared/schemas/auth'

/**
 * Client view of the session. The browser only ever holds the user's public profile;
 * the WordPress token stays inside an httpOnly cookie it cannot read.
 * `can()` / `hasRole()` shape the UI. The server re-checks everything that matters.
 */
export function useAuth() {
  const user = useState<AuthUser | null>('auth:user', () => null)
  const ready = useState('auth:ready', () => false)
  const request = useRequestFetch() // forwards the cookie during SSR

  async function refresh() {
    const res = await request<{ user: AuthUser | null }>('/api/auth/me').catch(() => ({ user: null }))
    user.value = res.user
    ready.value = true
  }

  async function login(input: LoginInput) {
    const res = await $fetch<{ user: AuthUser }>('/api/auth/login', { method: 'POST', body: input })
    user.value = res.user
  }

  async function logout() {
    await $fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
    user.value = null
    await navigateTo('/login')
  }

  const can = (capability: string) => user.value?.capabilities.includes(capability) ?? false
  const hasRole = (role: string) => user.value?.roles.includes(role) ?? false

  return { user, ready, loggedIn: computed(() => !!user.value), refresh, login, logout, can, hasRole }
}
