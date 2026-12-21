import type { H3Event } from 'h3'

/** Fetch one public node (page, post, CPT): 404 when missing, sanitised when found. */
export async function getNode<T>(
  event: H3Event,
  query: string,
  variables: Record<string, unknown>,
  rootField: string,
  shape: Shape,
): Promise<T> {
  const data = await wpGql<Record<string, T | null>>(event, query, variables)
  const node = data[rootField]
  if (!node) throw createError({ statusCode: 404, statusMessage: 'Not found.' })
  return shapeContent(node, shape)
}
