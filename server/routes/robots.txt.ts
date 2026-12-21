const PRIVATE = ['/api/', '/login', '/register', '/forgot-password', '/reset-password', '/verify-email', '/dashboard', '/editor']

export default defineEventHandler((event) => {
    const cfg = useRuntimeConfig(event).public
    const site = (cfg.siteUrl || getRequestURL(event).origin).replace(/\/+$/, '')
    setResponseHeader(event, 'content-type', 'text/plain; charset=utf-8')

    if (!cfg.indexable) return 'User-agent: *\nDisallow: /\n'
    return ['User-agent: *', ...PRIVATE.map((p) => `Disallow: ${p}`), '', `Sitemap: ${site}/sitemap.xml`, ''].join('\n')
})