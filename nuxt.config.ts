import tailwindcss from '@tailwindcss/vite'

const isDev = process.env.NODE_ENV !== 'production'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: isDev },
  modules: ['nuxt-security'],
  css: ['~/assets/css/main.css'],
  vite: { plugins: [tailwindcss()] },

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
    },
  },

  // Everything outside `public` is server-only and never reaches the browser.
  runtimeConfig: {
    wpUrl: '', // NUXT_WP_URL
    wpApiKey: '', // NUXT_WP_API_KEY
    sessionSecret: '', // NUXT_SESSION_SECRET
    sessionMaxAge: 60 * 60 * 24 * 7, // NUXT_SESSION_MAX_AGE
    trustProxy: false, // NUXT_TRUST_PROXY
    public: {
      siteUrl: '', // NUXT_PUBLIC_SITE_URL
      siteName: 'WordNuxt', // NUXT_PUBLIC_SITE_NAME
      indexable: false, // NUXT_PUBLIC_INDEXABLE: true ONLY on the live site (staging stays hidden from search)
    },
    paystackSecret: '' // NUXT_PAYSTACK_SECRET
  },

  // Authenticated pages must never be shared-cache or prerender candidates.
  routeRules: {
    '/api/**': { headers: { 'cache-control': 'no-store' } },
    '/dashboard': { ssr: true, headers: { 'cache-control': 'private, no-store' } },
    '/editor': { ssr: true, headers: { 'cache-control': 'private, no-store' } },

    // Tight per-IP throttles on credential endpoints (on top of WordPress-side limits).
    '/api/auth/login': { security: { rateLimiter: { tokensPerInterval: 8, interval: 60_000 } } },
    '/api/auth/register': { security: { rateLimiter: { tokensPerInterval: 5, interval: 60_000 } } },
    '/api/auth/forgot-password': { security: { rateLimiter: { tokensPerInterval: 5, interval: 60_000 } } },
    '/api/auth/reset-password': { security: { rateLimiter: { tokensPerInterval: 5, interval: 60_000 } } },
    '/api/auth/resend-verification': { security: { rateLimiter: { tokensPerInterval: 3, interval: 60_000 } } },
  },

  security: {
    // Global ceiling; the routeRules above tighten it for sensitive endpoints.
    rateLimiter: { tokensPerInterval: 150, interval: 60_000 },
    requestSizeLimiter: { maxRequestSizeInBytes: 256_000, maxUploadFileRequestInBytes: 256_000 },
    headers: {
      // `unsafe-none` so WordPress-hosted media can be embedded. Tighten to
      // 'require-corp' if you only serve same-origin or CORP-enabled assets.
      xFrameOptions: 'DENY',
      crossOriginEmbedderPolicy: 'unsafe-none',
      strictTransportSecurity: { maxAge: 31_536_000, includeSubdomains: true, preload: false },
      contentSecurityPolicy: {
        'base-uri': ["'none'"],
        'form-action': ["'self'"],
        'frame-ancestors': ["'none'"],
        'object-src': ["'none'"],
        'connect-src': ["'self'"],
        // Add your WordPress media origin here, e.g. 'https://cms.example.com'
        'img-src': ["'self'", 'data:'], // + your WordPress media origin, e.g. 'https://cms.example.com'
        // Nonce-based; the browser never needs to talk to WordPress directly.
        'script-src': ["'self'", "'nonce-{{nonce}}'", "'strict-dynamic'"],
        'upgrade-insecure-requests': !isDev,
      },
    },
  },
})
