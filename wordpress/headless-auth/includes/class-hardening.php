<?php
/**
 * Headless-Auth Hardening.
 * 
 * @since 2026
 * @author Dapo Obembe
 */

declare( strict_types=1 );

namespace HeadlessAuth;

defined( 'ABSPATH' ) || exit;

/** Small WordPress-side defaults that suit a headless install. Each can be filtered off. */
final class Hardening {

	public static function boot(): void {
		// 1. Stop username/user enumeration through the REST API, author archives and sitemaps.
		add_filter( 'rest_endpoints', array( self::class, 'limit_user_endpoints' ) );
		add_action( 'template_redirect', array( self::class, 'block_author_archives' ) );
		add_filter( 'wp_sitemaps_add_provider', static fn( $provider, $name ) => 'users' === $name ? false : $provider, 10, 2 );

		// 2. XML-RPC is a brute-force amplifier (system.multicall) and a headless site has no use for it.
		if ( apply_filters( 'headless_disable_xmlrpc', true ) ) {
			add_filter( 'xmlrpc_enabled', '__return_false' );
		}

		// 3. Frontend-only members never need wp-admin, the admin bar or application passwords.
		add_action( 'admin_init', array( self::class, 'keep_members_out_of_admin' ) );
		add_filter( 'show_admin_bar', array( self::class, 'hide_admin_bar' ) );
		add_filter( 'wp_is_application_passwords_available_for_user', array( self::class, 'no_app_passwords' ), 10, 2 );
	}

	public static function limit_user_endpoints( array $endpoints ): array {
		if ( ! current_user_can( 'list_users' ) ) {
			unset( $endpoints['/wp/v2/users'], $endpoints['/wp/v2/users/(?P<id>[\d]+)'] );
		}
		return $endpoints;
	}

	public static function block_author_archives(): void {
		if ( is_author() || isset( $_GET['author'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
			wp_safe_redirect( home_url( '/' ), 301 );
			exit;
		}
	}

	public static function keep_members_out_of_admin(): void {
		if ( wp_doing_ajax() || wp_doing_cron() || ! is_user_logged_in() ) {
			return;
		}
		if ( Roles::is_frontend_only( wp_get_current_user() ) && Config::frontend_url() ) {
			wp_redirect( Config::frontend_url() . '/dashboard' ); // phpcs:ignore WordPress.Security.SafeRedirect -- trusted constant
			exit;
		}
	}

	public static function hide_admin_bar( $show ) {
		return ( is_user_logged_in() && Roles::is_frontend_only( wp_get_current_user() ) ) ? false : $show;
	}

	public static function no_app_passwords( $available, $user ) {
		return Roles::is_frontend_only( $user ) ? false : $available;
	}
}
