import type { WpConnection } from '#shared/types'

type Query = Record<string, string | number | undefined>

/** One public item, e.g. useContent<WpPage>('page', 'about/team'). Throws a real 404/500 page on failure. */
export async function useContent<T>(type: string, id: MaybeRefOrGetter<string>) {
  const { data, error } = await useFetch<T>(() => `/api/content/${type}/${toValue(id)}`)
  if (error.value) throw createError({ statusCode: error.value.statusCode ?? 500, fatal: true })
  return data as Ref<T>
}

/** A paginated list, e.g. useContentList<WpPost>('post', { first: 10 }). */
export function useContentList<T>(type: string, query?: MaybeRefOrGetter<Query>) {
  return useFetch<WpConnection<T>>(() => `/api/content/${type}`, { query })
}

/** Signed-in operations by NAME (see server/graphql/registry.ts). Queries use GET, mutations POST. */
export function useOp() {
  return {
    query: <T>(name: string, input?: Query) => $fetch<T>(`/api/op/${name}`, { query: input }),
    mutate: <T>(name: string, input: object = {}) => $fetch<T>(`/api/op/${name}`, { method: 'POST', body: input }),
  }
}
