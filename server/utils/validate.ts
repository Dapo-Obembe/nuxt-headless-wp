import { z } from 'zod'
import type { H3Event } from 'h3'

/** Parse + validate a JSON body. Never echoes input back, only field messages. */
export async function parseBody<T extends z.ZodType>(event: H3Event, schema: T): Promise<z.infer<T>> {
  const raw = await readBody(event).catch(() => undefined)
  const result = schema.safeParse(raw)
  if (!result.success) {
    throw createError({
      statusCode: 422,
      statusMessage: 'Validation failed',
      data: { fieldErrors: z.flattenError(result.error).fieldErrors },
    })
  }
  return result.data
}

/** Validate the query string. Same rule as bodies: unknown or malformed input is refused, never echoed. */
export function parseQuery<T extends z.ZodType>(event: H3Event, schema: T): z.infer<T> {
  const result = schema.safeParse(getQuery(event))
  if (!result.success) throw createError({ statusCode: 400, statusMessage: 'Invalid query.' })
  return result.data
}
