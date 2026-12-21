import { emailOnlySchema } from '#shared/schemas/auth'

export default defineEventHandler(async (event) => {
  const input = await parseBody(event, emailOnlySchema)
  await wp(event, '/headless/v1/resend-verification', {
    method: 'POST',
    body: input,
  })
  setResponseStatus(event, 202)
  return { message: 'If that account needs confirming, a new link is on its way.' }
})
