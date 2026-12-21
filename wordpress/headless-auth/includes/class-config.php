<?php
/**
 * Headless-Auth Configurations
 * 
 * @since 2026
 * @author Dapo Obembe
 */

declare( strict_types=1 );

namespace HeadlessAuth;

defined( 'ABSPATH' ) || exit;

final class Config {

	/** Shared secret between Nuxt's server and WordPress. Empty string = plugin refuses everything (fail closed). */
	public static function api_key(): string {
		$key = defined( 'HEADLESS_API_KEY' ) ? (string) constant( 'HEADLESS_API_KEY' ) : '';
		return strlen( $key ) >= 32 ? $key : '';
	}

	public static function frontend_url(): string {
		return defined( 'HEADLESS_FRONTEND_URL' ) ? untrailingslashit( esc_url_raw( (string) constant( 'HEADLESS_FRONTEND_URL' ) ) ) : '';
	}

	public static function session_ttl(): int {
		$ttl = defined( 'HEADLESS_SESSION_TTL' ) ? (int) constant( 'HEADLESS_SESSION_TTL' ) : 7 * DAY_IN_SECONDS;
		return max( HOUR_IN_SECONDS, $ttl );
	}

	public static function require_verification(): bool {
		return ! defined( 'HEADLESS_REQUIRE_EMAIL_VERIFICATION' ) || (bool) constant( 'HEADLESS_REQUIRE_EMAIL_VERIFICATION' );
	}
}
