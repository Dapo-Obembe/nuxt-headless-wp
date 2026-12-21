import { verifyEmailSchema } from '#shared/schemas/auth'

export default defineEventHandler(async (event) => {
  const input = await parseBody(event, verifyEmailSchema)
  await wp(event, '/headless/v1/verify-email', { method: 'POST', body: input })
  return { message: 'Email confirmed. You can sign in now.' }
})
