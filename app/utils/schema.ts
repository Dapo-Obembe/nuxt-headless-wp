
// schema.org JSON-LD builders.
// Add more (FAQPage, Quiz, Course…) the same way.

const iso = (s: string) =>
    /(?:Z|[+-]\d{2}:\d{2})$/i.test(s) ? s : `${s}Z`

export const websiteLd = (o: { name: string; url: string }) => ({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: o.name,
    url: o.url,
})

export const articleLd = (o: {
    url: string
    headline: string
    description?: string
    image?: string | null
    published?: string
    modified?: string
    siteName: string
    siteUrl: string
}) => ({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: o.headline,
    description: o.description || undefined,
    image: o.image ? [o.image] : undefined,
    datePublished: o.published ? iso(o.published) : undefined,
    dateModified: o.modified
        ? iso(o.modified)
        : o.published ? iso(o.published) : undefined,
    mainEntityOfPage: { '@type': 'WebPage', '@id': o.url },
    publisher: {
        '@type': 'Organization',
        name: o.siteName,
        url: o.siteUrl,
    },
})

export const breadcrumbLd = (
    items: { name: string; url: string }[]
) => ({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: it.name,
        item: it.url,
    })),
})

// SHOP ARCHIVE
export const shopLd = (o: {
    name: string
    url: string
    description?: string
    products: {
        name: string
        url: string
        image?: string | null
    }[]
}) => ({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: o.name,
    url: o.url,
    description: o.description || undefined,
    mainEntity: {
        '@type': 'ItemList',
        itemListElement: o.products.map((product, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            item: {
                '@type': 'Product',
                name: product.name,
                url: product.url,
                image: product.image || undefined,
            },
        })),
    },
})

// SINGLE PRODUCT
export const productLd = (o: {
    name: string
    url: string
    description?: string
    image?: string | null
    sku?: string | null
    price?: string | number | null
    currency: string
    stockStatus?: string | null
    brand?: string
}) => {
    const price = Number(o.price)

    const availabilityMap: Record<string, string> = {
        IN_STOCK: 'https://schema.org/InStock',
        OUT_OF_STOCK: 'https://schema.org/OutOfStock',
        ON_BACKORDER: 'https://schema.org/BackOrder',
    }

    return {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: o.name,
        url: o.url,
        description: o.description || undefined,
        image: o.image ? [o.image] : undefined,
        sku: o.sku || undefined,
        brand: o.brand
            ? { '@type': 'Brand', name: o.brand }
            : undefined,
        offers: Number.isFinite(price) && price >= 0
            ? {
                '@type': 'Offer',
                url: o.url,
                price: price.toFixed(2),
                priceCurrency: o.currency,
                availability: availabilityMap[o.stockStatus || '']
                    || undefined,
                itemCondition: 'https://schema.org/NewCondition',
            }
            : undefined,
    }
}
