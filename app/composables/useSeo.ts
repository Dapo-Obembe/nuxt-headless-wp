export interface SeoInput {
    title: string
    description?: string | null
    /** Canonical path (+ query if it matters). Defaults to the current path without its query string. */
    path?: string
    image?: string | null
    type?: 'website' | 'article'
    /** ISO dates, for articles */
    publishedTime?: string
    modifiedTime?: string
    noindex?: boolean
    /** One or more JSON-LD objects (see app/utils/schema.ts) */
    jsonLd?: Record<string, unknown> | Record<string, unknown>[]
}

/** Absolute URL of this site (NUXT_PUBLIC_SITE_URL, falling back to the request origin in dev). */
export function useSiteUrl() {
    const configured = useRuntimeConfig().public.siteUrl
    return (configured || useRequestURL().origin).replace(/\/+$/, '')
}

/** One call per page: title, description, canonical, Open Graph, Twitter card, robots, JSON-LD. */
export function useSeo(source: MaybeRefOrGetter<SeoInput>) {
    const { siteName } = useRuntimeConfig().public
    const route = useRoute()
    const site = useSiteUrl()
    const s = computed(() => toValue(source))
    const canonical = computed(() => site + (s.value.path ?? route.path))

    useSeoMeta({
        title: () => s.value.title,
        description: () => s.value.description || undefined,
        ogTitle: () => s.value.title,
        ogDescription: () => s.value.description || undefined,
        ogType: () => s.value.type ?? 'website',
        ogUrl: canonical,
        ogSiteName: siteName,
        ogImage: () => s.value.image || undefined,
        twitterCard: () => (s.value.image ? 'summary_large_image' : 'summary'),
        robots: () => (s.value.noindex ? 'noindex, nofollow' : undefined),
        articlePublishedTime: () => s.value.publishedTime,
        articleModifiedTime: () => s.value.modifiedTime,
    })

    useHead({
        link: [{ rel: 'canonical', href: canonical }],
        script: computed(() => {
            const ld = s.value.jsonLd
            if (!ld) return []
            // JSON from WordPress data: escape "<" so nothing can ever close the <script> tag early.
            return [{ type: 'application/ld+json', innerHTML: JSON.stringify(ld).replace(/</g, '\\u003c') }]
        }),
    })
}