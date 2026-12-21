import type { H3Event } from 'h3'
import { operations } from '../graphql/registry'

/**
 * Runs a registered signed-in operation. The browser sends only a NAME and validated input,
 * never GraphQL, so it cannot run arbitrary queries against WordPress.
 */
export async function runOperation(event: H3Event, kind: 'query' | 'mutation') {
  const name = getRouterParam(event, 'name') ?? ''
  const op = Object.hasOwn(operations, name) ? operations[name] : undefined
  if (!op || op.kind !== kind) throw createError({ statusCode: 404, statusMessage: 'Unknown operation.' })

  const user = await requireCapability(event, op.capability)
  const input = (kind === 'mutation' ? await parseBody(event, op.input) : parseQuery(event, op.input)) as Record<string, unknown>

  const data = await wpGql<Record<string, unknown>>(event, op.doc, op.variables ? op.variables(input, user) : input, { auth: true })
  return data[op.result]
}
