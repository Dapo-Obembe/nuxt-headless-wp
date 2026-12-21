// Fail fast at boot: a misconfigured auth server must not start.
export default defineNitroPlugin(() => {
  if (import.meta.dev) return
  const c = useRuntimeConfig()
  const problems: string[] = []

  if (!c.wpUrl.startsWith('https://')) problems.push('NUXT_WP_URL must be an https:// URL')
  if (c.wpApiKey.length < 32) problems.push('NUXT_WP_API_KEY must be at least 32 characters')
  if (c.sessionSecret.length < 32) problems.push('NUXT_SESSION_SECRET must be at least 32 characters')
  if (!c.public.siteUrl.startsWith('https://')) problems.push('NUXT_PUBLIC_SITE_URL must be an https:// URL')
  if (!c.public.indexable) console.warn('[seo] NUXT_PUBLIC_INDEXABLE is not true: search engines are blocked. Fine for staging, wrong for the live site.')

  if (problems.length) {
    throw new Error(`Invalid configuration:\n - ${problems.join('\n - ')}`)
  }
})
