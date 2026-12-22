# WordNuxt: Nuxt 4 + headless WordPress, auth first

Build headless WordPress using Nuxt 4, Tailwind 4 (Vite plugin), Zod, `nuxt-security`. Nothing else.
COmes with basic Authentication. People register on the Nuxt site and become real WordPress users. Their WordPress role decides what they can do on the frontend.

```
Browser ──(sealed httpOnly cookie)──▶ Nuxt server ──(API key + session token)──▶ WordPress + headless-auth plugin
```

## Security model

| Concern                          | How it is handled                                                                                                                                                                         |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tokens in the browser            | None. The WP session token lives inside an encrypted, signed, `httpOnly`, `SameSite=Lax`, `__Host-` cookie. JS cannot read it.                                                            |
| Who can call WP's auth endpoints | Only the Nuxt server. Every `headless/v1` route needs `X-Headless-Key` (constant-time compare). Missing/short key = plugin refuses everything.                                            |
| Sessions                         | WordPress's own `WP_Session_Tokens` (hashed at rest, expiring, revocable). Logout and password reset destroy them in WP. A replayed old cookie stops working.                             |
| Roles and capabilities           | Resolved live from WP on every request. Change a role in wp-admin and it applies on the next request.                                                                                     |
| Privilege escalation             | Role at signup is chosen in PHP, from an allowlist, and is refused if the role holds any admin-grade capability. Request bodies are strict Zod objects, so a smuggled `role` is rejected. |
| CSRF                             | `SameSite=Lax` plus a strict Origin/Fetch-Metadata check on every state-changing `/api` call.                                                                                             |
| Brute force                      | Per-IP limits in Nuxt, plus three WP-side buckets on login (IP, account+IP, account). Register/forgot/verify/resend are limited too.                                                      |
| User enumeration                 | Register, forgot-password and resend always answer the same. Login errors are generic. `/wp/v2/users`, author archives and the users sitemap are closed to the public.                    |
| Email verification               | 24h single-use SHA-256-hashed token; login is blocked until confirmed. Disable with `HEADLESS_REQUIRE_EMAIL_VERIFICATION=false`.                                                          |
| Passwords                        | 12-128 chars, no composition rules (NIST 800-63B). Reset signs out every other session.                                                                                                   |
| Headers                          | CSP with per-request nonce and `strict-dynamic`, HSTS, `frame-ancestors 'none'`, `nosniff`, COOP, Permissions-Policy, `no-store` on `/api`.                                               |
| Upstream errors                  | Only messages from our plugin (codes `hl_*`) reach the browser. Everything else becomes a generic message; details are logged server-side.                                                |
| Boot safety                      | In production the server refuses to start without https URLs, a 32+ char API key and a 32+ char session secret.                                                                           |
| wp-admin                         | Users whose roles are all `hl_*` are kept out of wp-admin, the admin bar and Application Passwords. XML-RPC is off.                                                                       |

## Required WordPress plugins

Install only what the features you use need.

| Feature                                                            | Plugins needed                                                                                                                     |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Register, login, logout, email verification, password reset, roles | **Headless Auth** (`wordpress/headless-auth/`). Works without WPGraphQL.                                                           |
| Blog and pages (`/blog`, `[...slug]`)                              | [WPGraphQL](https://wordpress.org/plugins/wp-graphql/)                                                                             |
| ACF fields on pages and posts                                      | WPGraphQL and [WPGraphQL for ACF](https://wordpress.org/plugins/wpgraphql-acf/) (turn on **Show in GraphQL** for each field group) |
| Create, update and delete posts (editor page)                      | WPGraphQL, plus a signed-in user whose role can edit posts                                                                         |
| Block-editor content as structured data (optional)                 | WPGraphQL Content Blocks. Not needed for plain `content`.                                                                          |

Auth-only setups can skip WPGraphQL. Without it, `/blog` and the editor's post list return a 502 because there is nothing to query.

**Headless Auth setup:** copy `wordpress/headless-auth/` into `wp-content/plugins/` and activate it. Then add these to `wp-config.php`:

```php
define( 'HEADLESS_API_KEY',      'paste: openssl rand -hex 32' );
define( 'HEADLESS_FRONTEND_URL', 'https://app.example.com' );
```

**WPGraphQL hardening:** turn off public introspection and debug mode, and allow `/graphql` only from your Nuxt server's IP.

## Required Plugins for Ecommerce projects

- Woocommerce
- WooGraphQL(Pro supports subscription or bundles)
- Payment gateway (already supports Paystack)

## Setup

### 1. WordPress

1. Copy `wordpress/headless-auth/` to `wp-content/plugins/` and activate it (PHP 8.1+, WP 6.5+).
2. In `wp-config.php`:
   ```php
   define( 'HEADLESS_API_KEY',      'paste: openssl rand -hex 32' );
   define( 'HEADLESS_FRONTEND_URL', 'https://app.example.com' );
   ```
3. Install an SMTP plugin so `wp_mail()` really delivers verification and reset emails.
4. Serve WordPress over HTTPS only. The key travels in a header.

### 2. Nuxt

```bash
cp .env.example .env     # fill in the three secrets
npm install
npm run dev
```

Production: `npm run build && npm start`, or `docker build -t wordnuxt .`. Needs Node 24+.

## Roles and frontend operations

Roles are defined in `Roles::definitions()` and filterable. In a `wp-content/mu-plugins/my-roles.php`:

```php
add_filter( 'headless_roles', function ( array $roles ) {
    $roles['hl_moderator'] = array(
        'label' => 'Moderator',
        'caps'  => array( 'read' => true, 'hl_view_dashboard' => true, 'hl_moderate' => true ),
    );
    return $roles;
} );
```

- Roles are re-synced automatically when the definition changes.
- Capabilities starting with `hl_` are sent to the frontend automatically. Core ones need `headless_exposed_capabilities`.
- Visitors can only register into `headless_registrable_roles` (default: `hl_member`). Promote people in wp-admin.

Gate things by capability (not role name):

```ts
// page:    definePageMeta({ middleware: 'auth', capabilities: ['hl_moderate'] })
// UI:      const { can } = useAuth();   <button v-if="can('hl_moderate')">
// server:  await requireCapability(event, 'hl_moderate')   // in any server/api route
```

`can()` only shapes the UI. Always call `requireCapability` in the server route, and let WordPress enforce its own caps (see `server/graphql/operations.ts`, which runs mutations as the user).

## Content (WPGraphQL only)

All content comes from WPGraphQL. The browser never sends GraphQL and never talks to WordPress: it asks Nuxt for a **named, registered** thing, and Nuxt runs a fixed query.

| You want to…                                                                 | Touch only                                                                                                            |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Add or change an ACF field group (groups, tabs, repeaters, flexible content) | `server/graphql/acf.ts` (one fragment per group). Tabs are display-only in ACF, so they never appear in GraphQL       |
| Add a content type (page, post, a CPT)                                       | write its query in `server/graphql/queries.ts`, register it in `server/graphql/registry.ts`                           |
| Add a signed-in action (create, update, delete…)                             | write the mutation in `server/graphql/operations.ts`, register it in `registry.ts` (capability + strict input schema) |
| Show it                                                                      | `useContent('page', uri)`, `useContentList('post')`, `useOp().mutate('post.create', input)`                           |

Public reads: `GET /api/content/:type/:id` and `GET /api/content/:type` (cached 60 s, anonymous).
Signed-in: `GET /api/op/:name` (queries) and `POST /api/op/:name` (mutations), run as the user.
Update and delete are just mutations with their own names; there are no separate PUT/DELETE routes.

Content security, enforced in code:

- Only registered types and operations exist; ids are matched against allow-list patterns before anything reaches WordPress.
- HTML fields (block-editor `content`, `excerpt`, ACF WYSIWYG) are sanitised on the server. List every HTML field name under `html:` in `registry.ts`; `<SafeHtml>` is the only component allowed to use `v-html` (`grep -rn v-html app | grep -v SafeHtml` should return nothing).
- Titles are entity-decoded so they render as text through `{{ }}`.
- ACF links go through `safeHref()`; images must be https.
- Public handlers are anonymous and ignore cookies, so private data cannot be cached or leaked. Signed-in operations are never cached.
- GraphQL errors are logged server-side and replaced by a generic message. WordPress "not allowed" errors become a 403.

WordPress side: install WPGraphQL and WPGraphQL for ACF (plus WPGraphQL Content Blocks if you want blocks as data), turn off public introspection and debug mode, and allow `/graphql` only from your Nuxt server's IP. Do not query `author` or `users`.

## Production checklist

- [ ] HTTPS everywhere; set `NUXT_TRUST_PROXY=true` only behind a proxy that overwrites `X-Forwarded-*`.
- [ ] Add your WordPress media origin to `img-src` in `nuxt.config.ts` if you render WP images.
- [ ] Multiple Nuxt instances: give `nuxt-security`'s rate limiter a shared storage driver (default is in-memory, per instance).
- [ ] Never render WP HTML with `v-html` unless sanitised; the demo uses text interpolation only.
- [ ] Rotate `NUXT_SESSION_SECRET` to sign everyone out. Rotate the API key on both sides at once.
- [ ] Run `npm run audit:prod` in CI. Nine moderate advisories are open in Nuxt's own build toolchain (`minimatch` via nitropack). They are not in the runtime bundle. Re-check after each Nuxt release.

## What was verified

`vue-tsc` typecheck and production build pass; the plugin passes `php -l`. The Nuxt server was exercised against a mock of the plugin's API: CSRF blocking, validation, cookie flags, live role change, forged-status rejection, logout revocation, replay/tampered cookies, rate limiting and boot guard.
The PHP plugin was **not** run inside a live WordPress install, so do a smoke test of register, verify, login, reset on staging before launch.

## Known limits

No 2FA, no idle timeout (sessions are absolute: 7 days by default), and sessions are not tied to device fingerprints. The `authenticate` filter chain still runs, so a 2FA/lockout plugin on the WP side will apply, but its custom prompts are not surfaced to the frontend.
