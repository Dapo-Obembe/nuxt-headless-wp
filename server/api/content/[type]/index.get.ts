import { z } from 'zod'
import { contentTypes } from '../../../graphql/registry'

const listQuery = z.object({
  first: z.coerce.number().int().min(1).max(24).default(10),
  after: z.string().regex(/^[A-Za-z0-9+/=_-]{1,200}$/).optional(),
})

export default defineCachedEventHandler(
  async (event) => {
    const type = getRouterParam(event, 'type') ?? ''
    const def = Object.hasOwn(contentTypes, type) ? contentTypes[type] : undefined
    if (!def?.list) throw createError({ statusCode: 404, statusMessage: 'Not found.' })

    const vars = parseQuery(event, listQuery)
    const data = await wpGql<Record<string, unknown>>(event, def.list.query, vars)
    return shapeContent(data[def.list.rootField], def)
  },
  {
    maxAge: 60,
    swr: true,
    // Key from VALIDATED values, so random query strings can't fill the cache.
    getKey: (event) => {
      const q = listQuery.safeParse(getQuery(event))
      return `${getRouterParam(event, 'type')}:${q.success ? `${q.data.first}:${q.data.after ?? ''}` : 'invalid'}`
    },
  },
)
