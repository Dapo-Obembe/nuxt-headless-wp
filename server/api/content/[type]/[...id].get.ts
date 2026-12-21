import { contentTypes } from '../../../graphql/registry'

export default defineCachedEventHandler(
  async (event) => {
    const type = getRouterParam(event, 'type') ?? ''
    const id = (getRouterParam(event, 'id') ?? '').replace(/^\/+|\/+$/g, '')
    const def = Object.hasOwn(contentTypes, type) ? contentTypes[type] : undefined
    if (!def || !def.single.idPattern.test(id)) throw createError({ statusCode: 404, statusMessage: 'Not found.' })

    const { query, rootField, variable, toVariable } = def.single
    return getNode(event, query, { [variable]: toVariable ? toVariable(id) : id }, rootField, def)
  },
  { maxAge: 60, swr: true, getKey: (event) => event.path.split('?')[0] ?? event.path },
)
