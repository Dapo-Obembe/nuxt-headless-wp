import { gql } from '../utils/gql'

/**
 * ACF LIVES HERE AND ONLY HERE. One fragment per field group.
 *
 * - Tabs and accordions are display-only in ACF: they never appear in GraphQL. Just select the fields inside.
 * - A Group is a nested object, a Repeater is a list, Flexible Content is a list of layouts (use __typename).
 * - Open  GraphQL > GraphiQL IDE  in wp-admin and copy the real field and type names. Those below are examples
 *   (shapes follow WPGraphQL for ACF 2.x).
 * - Adding a group = add a fragment here, then spread it (...Name) in the matching query in queries.ts.
 * - WYSIWYG fields: add their field name to `html` for that content type in registry.ts.
 */

export const PAGE_ACF = gql`
  fragment PageAcf on Page {
    pageFields {
      headline
      intro
      heroImage { node { sourceUrl altText mediaDetails { width height } } }
      seo { title description }
      features { icon title text }
      sections {
        __typename
        ... on PageFields_Sections_Hero { heading subheading link { url title } }
        ... on PageFields_Sections_TextBlock { body }
      }
    }
  }
`

export const POST_ACF = gql`
  fragment PostAcf on Post {
    postFields { subtitle readingTime }
  }
`
