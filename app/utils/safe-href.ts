/** ACF URL/Link fields can hold `javascript:`. Vue does not block that in :href, so filter it. */
export function safeHref(url: unknown): string {
  if (typeof url !== 'string') return '#'
  return /^(https?:|mailto:|tel:|\/(?!\/))/i.test(url) ? url : '#'
}
