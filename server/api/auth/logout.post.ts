export default defineEventHandler(async (event) => {
  const session = await authSession(event)
  const { uid, token } = session.data

  // Revoke server-side first, so a stolen cookie is useless even if clearing fails.
  if (uid && token) {
    await wp(event, '/headless/v1/logout', { method: 'POST', session: { uid, token } }).catch(() => {})
  }
  await session.clear()
  return { ok: true }
})
