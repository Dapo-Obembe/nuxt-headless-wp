// schema.org JSON-LD builders. Add more (FAQPage, Quiz, Course…) the same way.
const iso = (s: string) => (s.endsWith('Z') ? s : `${s}Z`) // WPGraphQL *Gmt dates have no timezone suffix

export const websiteLd = (o: { name: string; url: string }) => ({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: o.name,
    url: o.url,
})

export const articleLd = (o: {
    url: string; headline: string; description?: string; image?: string | null
    published?: string; modified?: string; siteName: string; siteUrl: string
}) => ({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: o.headline,
    description: o.description || undefined,
    image: o.image ? [o.image] : undefined,
    datePublished: o.published ? iso(o.published) : undefined,
    dateModified: o.modified ? iso(o.modified) : o.published ? iso(o.published) : undefined,
    mainEntityOfPage: { '@type': 'WebPage', '@id': o.url },
    publisher: { '@type': 'Organization', name: o.siteName, url: o.siteUrl },
})

export const breadcrumbLd = (items: { name: string; url: string }[]) => ({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: it.url })),
})