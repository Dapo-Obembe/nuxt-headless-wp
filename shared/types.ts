export interface AuthUser {
  id: number
  email: string
  displayName: string
  roles: string[]
  /** Whitelisted capabilities only (see HeadlessAuth Roles::exposed_capabilities). UX hint, not authorization. */
  capabilities: string[]
}

export interface WpImage {
  node?: { sourceUrl: string; altText?: string | null; mediaDetails?: { width?: number | null; height?: number | null } | null } | null
}

/* Handling the woo images pages */
export interface WpImageData {
  sourceUrl: string
  altText?: string | null
  mediaDetails?: {
    width?: number | null
    height?: number | null
  } | null
}

/** Shape of /api/content/page/*. Mirror the ACF fragment in server/graphql/acf.ts. */
export interface WpPage {
  title: string
  slug: string
  pageFields?: {
    headline?: string | null
    intro?: string | null
    heroImage?: WpImage | null
    seo?: { title?: string | null; description?: string | null } | null
    features?: { icon?: string | null; title?: string | null; text?: string | null }[] | null
    sections?: ({ __typename: string } & Record<string, unknown>)[] | null
  } | null
}

export interface WpPost {
  databaseId: number
  slug: string
  title: string
  date: string
  dateGmt?: string
  modifiedGmt?: string
  excerpt?: string
  content?: string
  featuredImage?: WpImage | null
  postFields?: { subtitle?: string | null; readingTime?: number | null } | null
}

export interface WpConnection<T> {
  pageInfo: { hasNextPage: boolean; endCursor: string | null }
  nodes: T[]
}



export interface WpProduct {
  databaseId: number
  sku?: string | null
  slug: string
  name: string

  image?: WpImageData | null

  price?: string | null
  regularPrice?: string | null
  salePrice?: string | null

  stockStatus?: string | null

  shortDescription?: string | null
  description?: string | null
}
