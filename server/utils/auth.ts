import type { H3Event } from 'h3'
import type { AuthUser } from '#shared/types'

/**
 * Resolve the signed-in user LIVE from WordPress (one cheap call, memoised per request).
 * Roles and capabilities therefore change the moment an admin edits them in wp-admin,
 * and revoked/expired WordPress sessions stop working immediately.
 */
export async function getUser(event: H3Event): Promise<AuthUser | null> {
  if (event.context.hlUser !== undefined) return event.context.hlUser

  const session = await authSession(event)
  const { uid, token } = session.data
  if (!uid || !token) return (event.context.hlUser = null)

  try {
    return (event.context.hlUser = await wp<AuthUser>(event, '/headless/v1/me', { session: { uid, token } }))
  } catch (err) {
    if ((err as { statusCode?: number }).statusCode === 401) {
      await session.clear()
      return (event.context.hlUser = null)
    }
    throw err
  }
}

export async function requireUser(event: H3Event): Promise<AuthUser> {
  const user = await getUser(event)
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Please sign in.' })
  return user
}

/** Authorize by capability (preferred) rather than by role name. */
export async function requireCapability(event: H3Event, capability: string): Promise<AuthUser> {
  const user = await requireUser(event)
  if (!user.capabilities.includes(capability)) {
    throw createError({ statusCode: 403, statusMessage: 'You are not allowed to do that.' })
  }
  return user
}

export async function requireSessionCredentials(event: H3Event) {
  const { uid, token } = (await authSession(event)).data
  if (!uid || !token) throw createError({ statusCode: 401, statusMessage: 'Please sign in.' })
  return { uid, token }
}

declare module 'h3' {
  interface H3EventContext {
    hlUser?: AuthUser | null
  }
}
