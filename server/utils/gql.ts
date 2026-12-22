import type { H3Event } from 'h3'

interface GqlResponse<T> {
  data?: T | null
  errors?: { message: string }[]
}

/** Tag for GraphQL strings (editors give you syntax highlighting). It just joins the pieces. */
export const gql = (strings: TemplateStringsArray, ...values: unknown[]) =>
  strings.reduce((out, s, i) => out + s + (values[i] ?? ''), '')

/**
 * THE one function that talks to WPGraphQL. Everything else builds on it.
 *  auth: true    runs as the signed-in user, so WordPress enforces their capabilities
 *  auth: false   anonymous: WordPress only returns public, published content
 *  partial: true tolerates field-level errors (e.g. one ACF field the visitor may not see)
 *  cart: true    attaches the visitor's WooCommerce cart session (guests included)
 */
export async function wpGql<T>(
  event: H3Event,
  query: string,
  variables: Record<string, unknown> = {},
  opts: { auth?: boolean; partial?: boolean; cart?: boolean } = {},
): Promise<T> {
  const session = opts.auth ? await requireSessionCredentials(event) : undefined

  // The WooCommerce cart token lives in its own sealed httpOnly cookie, never in browser JavaScript.
  const cart = opts.cart
    ? await useSession<{ token?: string }>(event, {
      name: import.meta.dev ? 'hl_cart' : '__Host-hl_cart',
      password: useRuntimeConfig(event).sessionSecret,
      maxAge: 60 * 60 * 24 * 2, // WooCommerce sessions last about 2 days
      cookie: { httpOnly: true, secure: !import.meta.dev, sameSite: 'lax', path: '/' },
    })
    : undefined

  const seen: { token?: string } = {}
  const res = await wp<GqlResponse<T>>(event, '/graphql', {
    root: true,
    method: 'POST',
    body: { query, variables },
    session,
    headers: cart?.data.token ? { 'woocommerce-session': `Session ${cart.data.token}` } : undefined,
    onHeaders: (h) => {
      const t = h.get('woocommerce-session')
      if (t) seen.token = t.replace(/^Session /, '')
    },
  })
  if (cart && seen.token && seen.token !== cart.data.token) await cart.update({ token: seen.token })

  if (res.errors?.length && (!res.data || !opts.partial)) {
    const messages = res.errors.slice(0, 3).map((e) => e.message)
    console.error('[graphql]', messages) // details stay in the server log
    // WordPress said "not allowed" (e.g. editing someone else's post): tell the UI, without echoing WP's text.
    if (messages.some((m) => /not allowed|permission|must be logged in|sorry, you/i.test(m))) {
      throw createError({ statusCode: 403, statusMessage: 'You are not allowed to do that.' })
    }
    throw createError({ statusCode: 502, statusMessage: 'Content is unavailable right now.' })
  }
  return res.data as T
}

/** WPGraphQL mutations want the global (relay) ID, not the numeric one. */
export const globalId = (type: string, databaseId: number) => Buffer.from(`${type}:${databaseId}`).toString('base64')