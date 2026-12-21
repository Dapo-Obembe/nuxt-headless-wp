import { registerSchema } from '#shared/schemas/auth'

export default defineEventHandler(async (event) => {
  const input = await parseBody(event, registerSchema)
  // WordPress creates the user (role chosen server-side, never by the client).
  // The response is identical whether or not the email already exists.
  await wp(event, '/headless/v1/register', {
    method: 'POST',
    body: input,
  })

  setResponseStatus(event, 202)
  return { message: 'Check your email to confirm your account, then sign in.' }
})
