<?php
/**
 * Headless-Auth REST Routes
 * 
 * @since 2026
 * @author Dapo Obembe
 */

declare( strict_types=1 );

namespace HeadlessAuth;

use WP_Error;
use WP_REST_Request;
use WP_REST_Response;
use WP_Session_Tokens;
use WP_User;

defined( 'ABSPATH' ) || exit;

/**
 * REST namespace /wp-json/headless/v1. Every route requires the server key
 * (Guard::require_key / require_session), so browsers can never call these directly.
 */
final class Routes {

	public static function boot(): void {
		add_action( 'rest_api_init', array( self::class, 'register' ) );
	}

	public static function register(): void {
		$public = array(
			'register'            => 'register_user',
			'login'               => 'login',
			'verify-email'        => 'verify_email',
			'resend-verification' => 'resend_verification',
			'forgot-password'     => 'forgot_password',
			'reset-password'      => 'reset_password',
		);
		foreach ( $public as $path => $method ) {
			register_rest_route(
				'headless/v1',
				'/' . $path,
				array(
					'methods'             => 'POST',
					'callback'            => array( self::class, $method ),
					'permission_callback' => array( Guard::class, 'require_key' ),
				)
			);
		}
		register_rest_route( 'headless/v1', '/me', array(
			'methods'             => 'GET',
			'callback'            => array( self::class, 'me' ),
			'permission_callback' => array( Guard::class, 'require_session' ),
		) );
		register_rest_route( 'headless/v1', '/logout', array(
			'methods'             => 'POST',
			'callback'            => array( self::class, 'logout' ),
			'permission_callback' => array( Guard::class, 'require_session' ),
		) );
	}

	/* ------------------------------------------------------------ register */

	public static function register_user( WP_REST_Request $req ) {
		$ip = Guard::client_ip();
		$ok = Guard::throttle( "register:ip:$ip", 5, HOUR_IN_SECONDS );
		if ( is_wp_error( $ok ) ) {
			return $ok;
		}

		$p     = (array) $req->get_json_params();
		$email = sanitize_email( (string) ( $p['email'] ?? '' ) );
		$name  = sanitize_text_field( (string) ( $p['displayName'] ?? '' ) );
		$pass  = (string) ( $p['password'] ?? '' );

		if ( ! is_email( $email ) || strlen( $email ) > 100
			|| mb_strlen( $name ) < 2 || mb_strlen( $name ) > 60
			|| strlen( $pass ) < 12 || strlen( $pass ) > 128 ) {
			return self::invalid();
		}

		// Same answer whether or not the account exists (no email enumeration).
		if ( email_exists( $email ) || username_exists( $email ) ) {
			wp_hash_password( $pass ); // roughly equalise timing with the create path
			return self::accepted();
		}

		$user_id = wp_insert_user( array(
			'user_login'           => $email,
			'user_email'           => $email,
			'user_pass'            => $pass,
			'display_name'         => $name,
			'nickname'             => $name,
			'user_nicename'        => 'member-' . strtolower( wp_generate_password( 8, false ) ), // never derived from the email
			'role'                 => Roles::registration_role(), // chosen here, never by the client
			'show_admin_bar_front' => 'false',
		) );
		if ( is_wp_error( $user_id ) ) {
			return self::invalid();
		}

		if ( Config::require_verification() ) {
			self::send_verification( (int) $user_id, $email );
		}
		do_action( 'headless_user_registered', (int) $user_id );
		return self::accepted();
	}

	/* --------------------------------------------------------------- login */

	public static function login( WP_REST_Request $req ) {
		$ip    = Guard::client_ip();
		$p     = (array) $req->get_json_params();
		$email = sanitize_email( (string) ( $p['email'] ?? '' ) );
		$pass  = (string) ( $p['password'] ?? '' );

		// Three buckets: per IP, per account+IP (no targeted lockout DoS), per account overall.
		$acct_ip = 'login:acct:' . strtolower( $email ) . ":$ip";
		foreach ( array(
			array( "login:ip:$ip", 20, 15 * MINUTE_IN_SECONDS ),
			array( $acct_ip, 5, 15 * MINUTE_IN_SECONDS ),
			array( 'login:acct:' . strtolower( $email ), 30, HOUR_IN_SECONDS ),
		) as [ $bucket, $limit, $window ] ) {
			$ok = Guard::throttle( $bucket, $limit, $window );
			if ( is_wp_error( $ok ) ) {
				return $ok;
			}
		}

		if ( '' === $email || '' === $pass || strlen( $pass ) > 128 ) {
			return self::bad_credentials();
		}

		// Goes through the normal `authenticate` filters, so other security plugins still apply.
		$user = wp_authenticate( $email, $pass );
		if ( is_wp_error( $user ) || ! $user instanceof WP_User ) {
			return self::bad_credentials();
		}
		if ( Guard::is_pending( $user->ID ) ) {
			return new WP_Error( 'hl_email_unverified', 'Confirm your email first. Check your inbox for the link.', array( 'status' => 403 ) );
		}

		Guard::reset_throttle( $acct_ip );
		$token = WP_Session_Tokens::get_instance( $user->ID )->create( time() + Config::session_ttl() );
		do_action( 'wp_login', $user->user_login, $user );

		return array(
			'uid'   => $user->ID,
			'token' => $token,
			'user'  => self::payload( $user ),
		);
	}

	public static function me() {
		$user = Guard::session_user();
		return $user ? self::payload( $user ) : new WP_Error( 'hl_unauthorized', 'Please sign in again.', array( 'status' => 401 ) );
	}

	public static function logout() {
		$creds = Guard::session_credentials();
		if ( $creds ) {
			WP_Session_Tokens::get_instance( $creds[0] )->destroy( $creds[1] );
		}
		return array( 'ok' => true );
	}

	/* ------------------------------------------------------ email verification */

	public static function verify_email( WP_REST_Request $req ) {
		$ok = Guard::throttle( 'verify:ip:' . Guard::client_ip(), 20, HOUR_IN_SECONDS );
		if ( is_wp_error( $ok ) ) {
			return $ok;
		}
		$p     = (array) $req->get_json_params();
		$uid   = (int) ( $p['uid'] ?? 0 );
		$token = (string) ( $p['token'] ?? '' );
		$meta  = $uid > 0 ? get_user_meta( $uid, '_hl_verify', true ) : null;

		if ( ! is_array( $meta ) || (int) $meta['exp'] < time() || ! hash_equals( (string) $meta['hash'], hash( 'sha256', $token ) ) ) {
			return new WP_Error( 'hl_invalid_link', 'This link is invalid or has expired.', array( 'status' => 400 ) );
		}
		delete_user_meta( $uid, '_hl_verify' );
		do_action( 'headless_email_verified', $uid );
		return array( 'ok' => true );
	}

	public static function resend_verification( WP_REST_Request $req ) {
		$p     = (array) $req->get_json_params();
		$email = sanitize_email( (string) ( $p['email'] ?? '' ) );
		foreach ( array( array( 'resend:ip:' . Guard::client_ip(), 5 ), array( 'resend:acct:' . strtolower( $email ), 3 ) ) as [ $bucket, $limit ] ) {
			$ok = Guard::throttle( $bucket, $limit, HOUR_IN_SECONDS );
			if ( is_wp_error( $ok ) ) {
				return $ok;
			}
		}
		$user = is_email( $email ) ? get_user_by( 'email', $email ) : false;
		if ( $user && Guard::is_pending( $user->ID ) ) {
			self::send_verification( $user->ID, $user->user_email );
		}
		return self::accepted();
	}

	private static function send_verification( int $uid, string $email ): void {
		$token = bin2hex( random_bytes( 32 ) );
		update_user_meta( $uid, '_hl_verify', array( 'hash' => hash( 'sha256', $token ), 'exp' => time() + DAY_IN_SECONDS ) );
		$url = Config::frontend_url() . '/verify-email?uid=' . $uid . '&token=' . $token;
		self::mail( $email, 'Confirm your email', "Confirm your email address to finish creating your account:\n\n$url\n\nThis link expires in 24 hours. If you did not sign up, you can ignore this message." );
	}

	/* --------------------------------------------------------- password reset */

	public static function forgot_password( WP_REST_Request $req ) {
		$p     = (array) $req->get_json_params();
		$email = sanitize_email( (string) ( $p['email'] ?? '' ) );
		foreach ( array( array( 'forgot:ip:' . Guard::client_ip(), 5 ), array( 'forgot:acct:' . strtolower( $email ), 3 ) ) as [ $bucket, $limit ] ) {
			$ok = Guard::throttle( $bucket, $limit, HOUR_IN_SECONDS );
			if ( is_wp_error( $ok ) ) {
				return $ok;
			}
		}
		$user = is_email( $email ) ? get_user_by( 'email', $email ) : false;
		if ( $user && ! Guard::is_pending( $user->ID ) && apply_filters( 'allow_password_reset', true, $user->ID ) ) {
			$key = get_password_reset_key( $user );
			if ( ! is_wp_error( $key ) ) {
				$url = Config::frontend_url() . '/reset-password?login=' . rawurlencode( $user->user_login ) . '&key=' . rawurlencode( $key );
				self::mail( $user->user_email, 'Reset your password', "Someone asked to reset the password for this account. To choose a new one, open:\n\n$url\n\nThe link works once and expires soon. If this wasn't you, ignore this message; your password has not changed." );
			}
		}
		return self::accepted();
	}

	public static function reset_password( WP_REST_Request $req ) {
		$ok = Guard::throttle( 'reset:ip:' . Guard::client_ip(), 10, HOUR_IN_SECONDS );
		if ( is_wp_error( $ok ) ) {
			return $ok;
		}
		$p    = (array) $req->get_json_params();
		$pass = (string) ( $p['password'] ?? '' );
		if ( strlen( $pass ) < 12 || strlen( $pass ) > 128 ) {
			return self::invalid();
		}
		$user = check_password_reset_key( (string) ( $p['key'] ?? '' ), sanitize_user( (string) ( $p['login'] ?? '' ) ) );
		if ( is_wp_error( $user ) ) {
			return new WP_Error( 'hl_invalid_link', 'This link is invalid or has expired.', array( 'status' => 400 ) );
		}
		reset_password( $user, $pass );
		WP_Session_Tokens::get_instance( $user->ID )->destroy_all(); // sign out everywhere
		return array( 'ok' => true );
	}

	/* --------------------------------------------------------------- helpers */

	/** What the frontend gets to know about a user. Nothing else leaves WordPress. */
	private static function payload( WP_User $user ): array {
		return array(
			'id'           => $user->ID,
			'email'        => $user->user_email,
			'displayName'  => $user->display_name,
			'roles'        => array_values( $user->roles ),
			'capabilities' => Roles::exposed_capabilities( $user ),
		);
	}

	private static function mail( string $to, string $subject, string $body ): void {
		$site = wp_specialchars_decode( get_bloginfo( 'name' ), ENT_QUOTES );
		wp_mail( $to, "[$site] $subject", $body );
	}

	private static function accepted(): WP_REST_Response {
		return new WP_REST_Response( array( 'ok' => true ), 202 );
	}

	private static function invalid(): WP_Error {
		return new WP_Error( 'hl_invalid', 'Some details are invalid.', array( 'status' => 422 ) );
	}

	private static function bad_credentials(): WP_Error {
		return new WP_Error( 'hl_invalid_credentials', 'Incorrect email or password.', array( 'status' => 401 ) );
	}
}
