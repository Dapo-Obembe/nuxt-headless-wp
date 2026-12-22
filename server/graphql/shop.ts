import { gql } from '../utils/gql'

const PRODUCT_CARD = gql`
  fragment ProductCard on Product {
    databaseId slug name
    image { sourceUrl altText mediaDetails { width height } }
    ... on ProductWithPricing { price(format: RAW) regularPrice(format: RAW) salePrice(format: RAW) }
    ... on InventoryProduct { stockStatus }
  }
`
export const PRODUCT = gql`${PRODUCT_CARD} query Product($slug: ID!) { product(id: $slug, idType: SLUG) { ...ProductCard shortDescription description } }`
export const PRODUCTS = gql`${PRODUCT_CARD} query Products($first: Int!, $after: String) { products(first: $first, after: $after) { pageInfo { hasNextPage endCursor } nodes { ...ProductCard } } }`

export const CART = gql`query Cart { cart { contentsCount subtotal total contents { nodes { key quantity total product { node { databaseId name slug } } } } } }`
export const ADD_TO_CART = gql`mutation Add($productId: Int!, $quantity: Int) { addToCart(input: { productId: $productId, quantity: $quantity }) { cart { contentsCount total } } }`
export const SET_QTY = gql`mutation Qty($key: ID!, $quantity: Int!) { updateItemQuantities(input: { items: [{ key: $key, quantity: $quantity }] }) { cart { contentsCount total } } }`
export const REMOVE_ITEM = gql`mutation Rm($key: ID!) { removeItemsFromCart(input: { keys: [$key] }) { cart { contentsCount total } } }`
export const CHECKOUT = gql`
  mutation Checkout($billing: CustomerAddressInput!) {
    checkout(input: { paymentMethod: "hl_paystack", billing: $billing, isPaid: false }) {
      order { databaseId orderKey status total }
    }
  }
`