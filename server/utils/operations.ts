import type { H3Event } from 'h3'
import { operations } from '../graphql/registry'

/**
 * Runs a registered signed-in operation. The browser sends only a NAME and validated input,
 * never GraphQL, so it cannot run arbitrary queries against WordPress.
 */
export async function runOperation(
  event: H3Event,
  kind: 'query' | 'mutation'
) {
  const name = getRouterParam(event, 'name') ?? ''

  const op = Object.hasOwn(operations, name)
    ? operations[name]
    : undefined

  if (!op || op.kind !== kind) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Unknown operation.'
    })
  }

  const user = op.capability
    ? await requireCapability(event, op.capability)
    : await getUser(event)

  const input: Record<string, unknown> = await readBody(event)

  const data = await wpGql<Record<string, unknown>>(
    event,
    op.doc,
    op.variables ? op.variables(input, user) : input,
    {
      auth: !!user,
      cart: op.cart
    }
  )

  return data
}