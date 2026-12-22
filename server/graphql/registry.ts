import { z } from 'zod'
import type { AuthUser } from '#shared/types'
import { createPostSchema } from '#shared/schemas/auth'
import { postIdSchema, updatePostSchema } from '#shared/schemas/content'
import { checkoutSchema } from '#shared/schemas/checkout'
import { PAGE, POST, POSTS } from './queries'
import { CREATE_POST, DELETE_POST, MY_POSTS, UPDATE_POST } from './operations'
import { PRODUCT, CART, ADD_TO_CART, SET_QTY, REMOVE_ITEM, PRODUCTS, CHECKOUT } from './shop'

/* ------------------------------------------------------------------ public content */

export interface ContentType {
  /** One item, fetched by URL id. `idPattern` is the allow-list for what may reach WordPress. */
  single: {
    query: string
    rootField: string
    variable: string
    idPattern: RegExp
    toVariable?: (id: string) => string
  }
  /** Optional paginated list. */
  list?: { query: string; rootField: string }
  /** HTML fields. Sanitised, and the only fields you may render with <SafeHtml>. Includes ACF WYSIWYG names. */
  html: string[]
  /** Plain-text fields WordPress entity-encodes (titles). Decoded for use with {{ }}. */
  text?: string[]
}

/** ADD A CONTENT TYPE: write its query in queries.ts, then register it here. Nothing else changes. */
export const contentTypes: Record<string, ContentType> = {
  page: {
    single: {
      query: PAGE,
      rootField: 'page',
      variable: 'uri',
      idPattern: /^[a-z0-9][a-z0-9/-]{0,199}$/,
      toVariable: (id) => `/${id}/`,
    },
    html: ['body'], // ← ACF WYSIWYG fields on pages
    text: ['title'],
  },
  post: {
    single: { query: POST, rootField: 'post', variable: 'slug', idPattern: /^[a-z0-9-]{1,200}$/ },
    list: { query: POSTS, rootField: 'posts' },
    html: ['content', 'excerpt'], // block editor + excerpt (+ any ACF WYSIWYG)
    text: ['title'],
  },
  product: {
    single: { query: PRODUCT, rootField: 'product', variable: 'slug', idPattern: /^[a-z0-9-]{1,200}$/ },
    list: { query: PRODUCTS, rootField: 'products' },
    html: ['description', 'shortDescription'],
    text: ['name'],
  },
}

/* ---------------------------------------------------------- signed-in operations */

export interface Operation {
  kind: 'query' | 'mutation'
  doc: string
  /** Capability the user must hold (checked here, and again by WordPress). */
  capability?: string /* omit = open to guests */
  /** Input schema. Strict, so unknown keys are rejected. */
  input: z.ZodType
  cart?: boolean
  /** Map validated input (+ user) to GraphQL variables. Defaults to the input itself. */
  variables?: (input: Record<string, unknown>, user: AuthUser | null) => Record<string, unknown>
  /** Root field of the GraphQL response to return. */
  result: string
}

export const operations: Record<string, Operation> = {
  'post.mine': {
    kind: 'query', doc: MY_POSTS, capability: 'edit_posts', result: 'posts',
    input: z.strictObject({}),
    variables: (_i, user) => ({ author: user?.id }),
  },
  'post.create': {
    kind: 'mutation', doc: CREATE_POST, capability: 'edit_posts', result: 'createPost',
    input: createPostSchema,
  },
  'post.update': {
    kind: 'mutation', doc: UPDATE_POST, capability: 'edit_posts', result: 'updatePost',
    input: updatePostSchema,
    variables: (i) => ({ ...i, id: globalId('post', Number(i.id)) }),
  },
  'post.delete': {
    kind: 'mutation', doc: DELETE_POST, capability: 'edit_posts', result: 'deletePost',
    input: postIdSchema,
    variables: (i) => ({ id: globalId('post', Number(i.id)) }),
  },
  /* Woocommerce operations */
  'cart.get': { kind: 'query', doc: CART, cart: true, result: 'cart', input: z.strictObject({}) },
  'cart.add': {
    kind: 'mutation', doc: ADD_TO_CART, cart: true, result: 'addToCart',
    input: z.strictObject({ productId: z.number().int().positive(), quantity: z.number().int().min(1).max(20).default(1) })
  },
  'cart.qty': {
    kind: 'mutation', doc: SET_QTY, cart: true, result: 'updateItemQuantities',
    input: z.strictObject({ key: z.string().regex(/^[a-f0-9]{32}$/), quantity: z.number().int().min(0).max(20) })
  },
  'cart.remove': {
    kind: 'mutation', doc: REMOVE_ITEM, cart: true, result: 'removeItemsFromCart',
    input: z.strictObject({ key: z.string().regex(/^[a-f0-9]{32}$/) })
  },
  'checkout.place': { kind: 'mutation', doc: CHECKOUT, cart: true, result: 'checkout', input: checkoutSchema },
}
