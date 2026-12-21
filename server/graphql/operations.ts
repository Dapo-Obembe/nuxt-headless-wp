import { gql } from '../utils/gql'

// Signed-in operations (run as the user; WordPress enforces its own capabilities on top).
// Select only what the UI needs: the response goes straight back to the browser.

// Verify `stati` in GraphiQL for your WPGraphQL version.
export const MY_POSTS = gql`
  query MyPosts($author: Int!) {
    posts(first: 20, where: { author: $author, stati: [DRAFT, PENDING, PUBLISH] }) {
      nodes { databaseId title status date }
    }
  }
`

export const CREATE_POST = gql`
  mutation CreatePost($title: String!, $content: String) {
    createPost(input: { title: $title, content: $content, status: DRAFT }) {
      post { databaseId status }
    }
  }
`

export const UPDATE_POST = gql`
  mutation UpdatePost($id: ID!, $title: String, $content: String) {
    updatePost(input: { id: $id, title: $title, content: $content }) {
      post { databaseId title status }
    }
  }
`

export const DELETE_POST = gql`
  mutation DeletePost($id: ID!) {
    deletePost(input: { id: $id }) { deletedId }
  }
`
