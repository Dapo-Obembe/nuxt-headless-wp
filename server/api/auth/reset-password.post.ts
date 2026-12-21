import { resetPasswordSchema } from '#shared/schemas/auth'

export default defineEventHandler(async (event) => {
  const input = await parseBody(event, resetPasswordSchema)
  // WordPress also destroys every existing session for this user on password change.
  await wp(event, '/headless/v1/reset-password', { method: 'POST', body: input })
  await (await authSession(event)).clear()
  return { message: 'Password updated. Sign in with your new password.' }
})
