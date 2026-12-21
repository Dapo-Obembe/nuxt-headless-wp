import type { H3Event } from 'h3'

interface AuthSession {
  uid?: number
  /** Opaque WordPress session token. Lives only inside the sealed, httpOnly cookie. */
  token?: string
}

/**
 * Encrypted + signed (iron) cookie session. The browser can neither read nor forge it,
 * and JavaScript never sees the WordPress token.
 */
export function authSession(event: H3Event) {
  const config = useRuntimeConfig(event)
  return useSession<AuthSession>(event, {
    name: import.meta.dev ? 'hl_session' : '__Host-hl_session', // __Host- => Secure, Path=/, no Domain
    password: config.sessionSecret,
    maxAge: config.sessionMaxAge,
    cookie: { httpOnly: true, secure: !import.meta.dev, sameSite: 'lax', path: '/' },
  })
}
