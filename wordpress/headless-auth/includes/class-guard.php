<?php
/**
 * Headless-Auth Guards
 * 
 * @since 2026
 * @author Dapo Obembe
 */

declare( strict_types=1 );

namespace HeadlessAuth;

use WP_Error;
use WP_Session_Tokens;
use WP_User;

defined( 'ABSPATH' ) || exit;

/**
 * Everything that decides "is this caller allowed in?":
 *  - server-to-server key check (only the Nuxt server may call us)
 *  - session token -> user resolution (so core REST endpoints work as that user)
 *  - throttling
 */
final class Guard {

	private static ?WP_User $session_user = null;
	private static bool $resolved         = false;

	public static function boot(): void {
		add_filter( 'determine_current_user', array( self::class, 'determine_user' ), 20 );
		add_action( 'admin_notices', array( self::class, 'config_notice' ) );
	}

	/* ---------- server-to-server key ---------- */

	public static function key_is_valid(): bool {
		$expected = Config::api_key();
		$given    = isset( $_SERVER['HTTP_X_HEADLESS_KEY'] ) ? (string) $_SERVER['HTTP_X_HEADLESS_KEY'] : '';
		return '' !== $expected && '' !== $given && hash_equals( $expected, $given );
	}

	/** permission_callback for public-but-key-gated routes. */
	public static function require_key() {
		return self::key_is_valid() ? true : new WP_Error( 'hl_forbidden', 'Forbidden.', array( 'status' => 403 ) );
	}

	/** permission_callback for routes needing a signed-in user. */
	public static function require_session() {
		if ( ! self::key_is_valid() ) {
			return new WP_Error( 'hl_forbidden', 'Forbidden.', array( 'status' => 403 ) );
		}
		return self::session_user() ? true : new WP_Error( 'hl_unauthorized', 'Please sign in again.', array( 'status' => 401 ) );
	}

	/* ---------- session token ---------- */

	/** @return array{0:int,1:string}|null */
	public static function session_credentials(): ?array {
		$raw = isset( $_SERVER['HTTP_X_HEADLESS_SESSION'] ) ? (string) $_SERVER['HTTP_X_HEADLESS_SESSION'] : '';
		if ( 1 !== preg_match( '/^(\d{1,10})\.([A-Za-z0-9]{20,64})$/', $raw, $m ) ) {
			return null;
		}
		return array( (int) $m[1], $m[2] );
	}

	/** Valid, unexpired WP session token + verified email => the user. Memoised. */
	public static function session_user(): ?WP_User {
		if ( self::$resolved ) {
			return self::$session_user;
		}
		self::$resolved = true;

		$creds = self::session_credentials();
		if ( ! $creds || ! self::key_is_valid() ) {
			return null;
		}
		[ $uid, $token ] = $creds;

		$user = get_userdata( $uid );
		if ( ! $user || self::is_pending( $uid ) ) {
			return null;
		}
		// WP stores only a hash of the token; verify() also enforces expiry.
		if ( ! WP_Session_Tokens::get_instance( $uid )->verify( $token ) ) {
			return null;
		}
		return self::$session_user = $user;
	}

	/** Lets core endpoints (e.g. /wp/v2/posts) run as the session's user with real capability checks. */
	public static function determine_user( $user_id ) {
		if ( $user_id || ! isset( $_SERVER['HTTP_X_HEADLESS_SESSION'] ) ) {
			return $user_id;
		}
		$user = self::session_user();
		return $user ? $user->ID : $user_id;
	}

	public static function is_pending( int $uid ): bool {
		return (bool) get_user_meta( $uid, '_hl_verify', true );
	}

	/* ---------- client IP & throttling ---------- */

	public static function client_ip(): string {
		if ( self::key_is_valid() && isset( $_SERVER['HTTP_X_HEADLESS_CLIENT_IP'] ) ) {
			$ip = filter_var( (string) $_SERVER['HTTP_X_HEADLESS_CLIENT_IP'], FILTER_VALIDATE_IP );
			if ( $ip ) {
				return $ip;
			}
		}
		return isset( $_SERVER['REMOTE_ADDR'] ) ? (string) $_SERVER['REMOTE_ADDR'] : '0.0.0.0';
	}

	/** Fixed-window counter. Returns true, or a 429 WP_Error once $limit hits inside $window seconds. */
	public static function throttle( string $bucket, int $limit, int $window ) {
		$key  = 'hl_t_' . substr( hash( 'sha256', $bucket ), 0, 40 );
		$data = get_transient( $key );
		$now  = time();

		if ( ! is_array( $data ) || ! isset( $data['c'], $data['s'] ) || $now - (int) $data['s'] >= $window ) {
			$data = array( 'c' => 0, 's' => $now );
		}
		if ( (int) $data['c'] >= $limit ) {
			return new WP_Error( 'hl_rate_limited', 'Too many attempts. Try again later.', array( 'status' => 429 ) );
		}
		$data['c']++;
		set_transient( $key, $data, max( 1, $window - ( $now - (int) $data['s'] ) ) );
		return true;
	}

	public static function reset_throttle( string $bucket ): void {
		delete_transient( 'hl_t_' . substr( hash( 'sha256', $bucket ), 0, 40 ) );
	}

	/* ---------- admin ---------- */

	public static function config_notice(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}
		if ( '' === Config::api_key() || '' === Config::frontend_url() ) {
			echo '<div class="notice notice-error"><p><strong>Headless Auth:</strong> define <code>HEADLESS_API_KEY</code> (32+ chars) and <code>HEADLESS_FRONTEND_URL</code> in wp-config.php. Until then every headless endpoint refuses requests.</p></div>';
		}
	}
}
