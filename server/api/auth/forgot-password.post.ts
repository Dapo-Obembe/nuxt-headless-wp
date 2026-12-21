import { emailOnlySchema } from '#shared/schemas/auth'

export default defineEventHandler(async (event) => {
  const input = await parseBody(event, emailOnlySchema)
  await wp(event, '/headless/v1/forgot-password', {
    method: 'POST',
    body: input,
  })
  setResponseStatus(event, 202)
  return { message: 'If that email has an account, a reset link is on its way.' }
})
