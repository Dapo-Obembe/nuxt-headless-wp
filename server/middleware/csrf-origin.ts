/**
 * CSRF defence for the cookie-authenticated API, layered with SameSite=Lax:
 * every state-changing /api request must come from our own origin.
 * Non-browser callers (curl, no Origin/Fetch-Metadata) are rejected on purpose:
 * this API exists only for this frontend.
 */
const SAFE = new Set(['GET', 'HEAD', 'OPTIONS'])

export default defineEventHandler((event) => {
  if (SAFE.has(event.method)) return
  if (!event.path.startsWith('/api/')) return

  const config = useRuntimeConfig(event)
  const trust = config.trustProxy === true
  const expected = config.public.siteUrl
    ? new URL(config.public.siteUrl).origin
    : getRequestURL(event, { xForwardedHost: trust, xForwardedProto: trust }).origin

  const origin = getRequestHeader(event, 'origin')
  const fetchSite = getRequestHeader(event, 'sec-fetch-site')

  const ok = origin
    ? origin === expected
    : fetchSite === 'same-origin' // browsers omit Origin on some same-origin requests

  if (!ok) throw createError({ statusCode: 403, statusMessage: 'Cross-origin request blocked.' })

  if (event.path.startsWith('/api/paystack/webhook')) return // Except paystack webhook from origin check.
})
