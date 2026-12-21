<?php
/**
 * Plugin Name:       Headless Auth
 * Author:            Dapo Obembe
 * Description:       Secure registration, login, email verification, password reset and role bridge for a headless Nuxt frontend. Users created on the frontend are real WordPress users.
 * Version:           1.0.0
 * Requires at least: 7.2
 * Requires PHP:      8.1
 * License:           GPL-2.0-or-later
 * Text Domain:       headless-auth
 *
 * Required constants (wp-config.php, above "That's all, stop editing!"):
 *   define( 'HEADLESS_API_KEY',      '<64 hex chars: openssl rand -hex 32>' );
 *   define( 'HEADLESS_FRONTEND_URL', 'https://app.example.com' );
 * Optional:
 *   define( 'HEADLESS_SESSION_TTL', 7 * DAY_IN_SECONDS );
 *   define( 'HEADLESS_REQUIRE_EMAIL_VERIFICATION', true );
 */

declare( strict_types=1 );

namespace HeadlessAuth;

defined( 'ABSPATH' ) || exit;

const VERSION = '1.0.0';

require_once __DIR__ . '/includes/class-config.php';
require_once __DIR__ . '/includes/class-guard.php';
require_once __DIR__ . '/includes/class-roles.php';
require_once __DIR__ . '/includes/class-routes.php';
require_once __DIR__ . '/includes/class-hardening.php';

Guard::boot();
Roles::boot();
Routes::boot();
Hardening::boot();

register_activation_hook( __FILE__, array( Roles::class, 'sync_now' ) );
