import { gql } from '../utils/gql'
import { PAGE_ACF, POST_ACF } from './acf'

// Pages carry ACF only. The block editor (`content`) is used for posts only.
export const PAGE = gql`
  ${PAGE_ACF}
  query Page($uri: ID!) {
    page(id: $uri, idType: URI) {
      databaseId
      slug
      title
      ...PageAcf
    }
  }
`

export const POST = gql`
  ${POST_ACF}
  query Post($slug: ID!) {
    post(id: $slug, idType: SLUG) {
      databaseId
      slug
      title
      date
      content
      featuredImage { node { sourceUrl altText mediaDetails { width height } } }
      ...PostAcf
    }
  }
`

export const POSTS = gql`
  ${POST_ACF}
  query Posts($first: Int!, $after: String) {
    posts(first: $first, after: $after) {
      pageInfo { hasNextPage endCursor }
      nodes {
        databaseId
        slug
        title
        date
        excerpt
        featuredImage { node { sourceUrl altText } }
        ...PostAcf
      }
    }
  }
`
// Every public page and post for sitemap.xml. 100 per request, paginated by cursor.
export const SITEMAP = gql`
  query Sitemap($after: String) {
  contentNodes(first: 100, after: $after, where: { contentTypes: [PAGE, POST] }) {
      pageInfo { hasNextPage endCursor }
      nodes { __typename slug uri modifiedGmt }
  }
}
`
