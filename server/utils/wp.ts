import type { H3Event } from 'h3'
import type { FetchError } from 'ofetch'

interface WpOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  /** true = call the site root (e.g. /graphql) instead of /wp-json */
  root?: boolean
  body?: Record<string, unknown>
  /** Extra request headers (e.g. the WooCommerce cart session). Our security headers always win. */
  headers?: Record<string, string>
  /** Called with the response headers, so callers can read things like `woocommerce-session`. */
  onHeaders?: (h: Headers) => void
  query?: Record<string, string | number>
  session?: { uid: number; token: string }
}

const GENERIC: Record<number, string> = {
  400: 'Bad request.',
  401: 'Please sign in again.',
  403: 'You are not allowed to do that.',
  404: 'Not found.',
  409: 'Conflict.',
  422: 'Some details are invalid.',
  429: 'Too many attempts. Try again later.',
}

function clientIp(event: H3Event): string {
  const trust = useRuntimeConfig(event).trustProxy === true
  return getRequestIP(event, { xForwardedFor: trust }) ?? ''
}

/**
 * Single door to WordPress. Adds the server-to-server key, the real client IP
 * (for WP-side throttling) and, optionally, the user's session token.
 */
export async function wp<T>(event: H3Event, path: string, opts: WpOptions = {}): Promise<T> {
  const config = useRuntimeConfig(event)
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Headless-Key': config.wpApiKey,
    'X-Headless-Client-IP': clientIp(event),
  }
  if (opts.session) headers['X-Headless-Session'] = `${opts.session.uid}.${opts.session.token}`

  try {
    const res = await $fetch.raw<T>(`${opts.root ? '' : '/wp-json'}${path}`, {
      baseURL: config.wpUrl,
      method: opts.method ?? 'GET',
      body: opts.body,
      query: opts.query,
      headers: { ...opts.headers, ...headers }, // ours last, so callers can never override the key or session
      timeout: 8000,
      retry: 0,
      redirect: 'error', // never follow redirects with our secret attached
    })
    opts.onHeaders?.(res.headers)
    return res._data as T
  } catch (err) {
    throw toHttpError(err as FetchError)
  }
}

/** Only messages from our own plugin (codes prefixed `hl_`) reach the browser. */
function toHttpError(err: FetchError) {
  const status = err.response?.status
  const data = err.data as { code?: string; message?: string } | undefined

  if (!status || status >= 500) {
    console.error('[wp] upstream failure', { status, code: data?.code, cause: err.cause ?? err.message })
    return createError({ statusCode: 502, statusMessage: 'Service temporarily unavailable.' })
  }
  const safe = data?.code?.startsWith('hl_') ? data.message : undefined
  return createError({
    statusCode: status,
    statusMessage: safe ?? GENERIC[status] ?? 'Request failed.',
    data: { code: data?.code?.startsWith('hl_') ? data.code : undefined },
  })
}