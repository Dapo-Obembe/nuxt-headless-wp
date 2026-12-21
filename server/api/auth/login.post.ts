import { loginSchema } from '#shared/schemas/auth'
import type { AuthUser } from '#shared/types'

interface LoginResponse {
  uid: number
  token: string
  user: AuthUser
}

export default defineEventHandler(async (event) => {
  const input = await parseBody(event, loginSchema)
  const result = await wp<LoginResponse>(event, '/headless/v1/login', { method: 'POST', body: input })

  // Fresh session on every login (prevents session fixation).
  const session = await authSession(event)
  await session.clear()
  await session.update({ uid: result.uid, token: result.token })

  return { user: result.user }
})
