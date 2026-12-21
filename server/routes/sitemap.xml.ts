import { SITEMAP } from '../graphql/queries'

interface Node { __typename: string; slug: string; uri: string; modifiedGmt?: string | null }
interface Result { contentNodes: { pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: Node[] } }

// WordPress pages whose first path segment clashes with a built-in Nuxt route are never listed.
const RESERVED = new Set(['login', 'register', 'dashboard', 'editor', 'forgot-password', 'reset-password', 'verify-email', 'blog', 'api'])
const esc = (s: string) => s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]!)

export default defineCachedEventHandler(
    async (event) => {
        const site = (useRuntimeConfig(event).public.siteUrl || getRequestURL(event).origin).replace(/\/+$/, '')
        const urls = new Map<string, string | undefined>([['/', undefined], ['/blog', undefined]])

        let after: string | null = null
        for (let i = 0; i < 20; i++) { // up to 2,000 URLs. Beyond that, split into a sitemap index.
            const { contentNodes }: Result = await wpGql<Result>(event, SITEMAP, { after })
            for (const n of contentNodes.nodes) {
                const path = n.__typename === 'Post' ? `/blog/${n.slug}` : n.slug === 'home' ? '/' : n.uri.replace(/\/+$/, '')
                const first = path.split('/')[1] ?? ''
                if (!/^\/[A-Za-z0-9/_-]*$/.test(path) || (first && RESERVED.has(first) && n.__typename !== 'Post')) continue
                urls.set(path || '/', n.modifiedGmt ? `${n.modifiedGmt.replace(/Z$/, '')}Z` : undefined)
            }
            if (!contentNodes.pageInfo.hasNextPage) break
            after = contentNodes.pageInfo.endCursor
        }

        const body = [...urls]
            .map(([path, mod]) => `  <url><loc>${esc(site + path)}</loc>${mod ? `<lastmod>${esc(mod)}</lastmod>` : ''}</url>`)
            .join('\n')

        setResponseHeader(event, 'content-type', 'application/xml; charset=utf-8')
        return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`
    },
    { maxAge: 3600, swr: true, getKey: () => 'sitemap' },
)