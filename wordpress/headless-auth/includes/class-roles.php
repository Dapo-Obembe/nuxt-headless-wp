<?php
/**
 * Headless-Auth User Roles.
 * 
 * Create user roles for your use.
 * 
 * @since 2026
 * @author Dapo Obembe
 */

declare( strict_types=1 );

namespace HeadlessAuth;

use WP_User;

defined( 'ABSPATH' ) || exit;

final class Roles {

	/** A self-registered account may never be given a role holding any of these. */
	private const DANGEROUS = array(
		'manage_options', 'edit_users', 'create_users', 'delete_users', 'promote_users', 'list_users',
		'install_plugins', 'activate_plugins', 'edit_plugins', 'delete_plugins', 'update_plugins',
		'install_themes', 'switch_themes', 'edit_themes', 'update_core', 'edit_files',
		'unfiltered_html', 'unfiltered_upload', 'import', 'export', 'manage_network',
	);

	public static function boot(): void {
		add_action( 'init', array( self::class, 'sync' ), 5 );
	}

	/**
	 * ROLE REGISTRY. Add or change roles here, or from your own mu-plugin:
	 *
	 *   add_filter( 'headless_roles', function ( array $roles ) {
	 *       $roles['hl_moderator'] = array(
	 *           'label' => 'Moderator',
	 *           'caps'  => array( 'read' => true, 'hl_view_dashboard' => true, 'hl_moderate' => true ),
	 *       );
	 *       return $roles;
	 *   } );
	 *
	 * Convention: custom roles start with `hl_`, custom capabilities start with `hl_`.
	 * Capabilities starting with `hl_` are automatically visible to the frontend.
	 *
	 * @return array<string,array{label:string,caps:array<string,bool>}>
	 */
	public static function definitions(): array {
		return (array) apply_filters(
			'headless_roles',
			array(
				'hl_member'  => array(
					'label' => 'Member',
					'caps'  => array( 'read' => true, 'hl_view_dashboard' => true ),
				),
				'hl_creator' => array(
					'label' => 'Creator',
					'caps'  => array( 'read' => true, 'hl_view_dashboard' => true, 'edit_posts' => true, 'upload_files' => true ),
				),
			)
		);
	}

	/** Roles a visitor may end up with by registering. Default: member only. */
	public static function registrable(): array {
		return (array) apply_filters( 'headless_registrable_roles', array( 'hl_member' ) );
	}

	public static function registration_role(): string {
		$role = (string) apply_filters( 'headless_default_registration_role', 'hl_member' );
		if ( ! in_array( $role, self::registrable(), true ) || ! self::is_safe_role( $role ) ) {
			return 'hl_member';
		}
		return $role;
	}

	private static function is_safe_role( string $slug ): bool {
		$role = get_role( $slug );
		if ( ! $role ) {
			return false;
		}
		foreach ( self::DANGEROUS as $cap ) {
			if ( $role->has_cap( $cap ) ) {
				return false;
			}
		}
		return true;
	}

	/** Re-creates roles only when the definitions change (so wp-admin edits survive otherwise). */
	public static function sync( bool $force = false ): void {
		$defs = self::definitions();
		$hash = md5( (string) wp_json_encode( $defs ) );
		if ( ! $force && get_option( 'hl_roles_hash' ) === $hash ) {
			return;
		}
		foreach ( $defs as $slug => $def ) {
			remove_role( $slug );
			add_role( $slug, (string) $def['label'], (array) $def['caps'] );
		}
		update_option( 'hl_roles_hash', $hash, false );
	}

	public static function sync_now(): void {
		self::sync( true );
	}

	/**
	 * The ONLY capabilities the browser is told about. Used for UX (show/hide buttons);
	 * authorization is always re-checked server-side.
	 *
	 * @return string[]
	 */
	public static function exposed_capabilities( WP_User $user ): array {
		$allow = (array) apply_filters( 'headless_exposed_capabilities', array( 'read', 'edit_posts', 'publish_posts', 'upload_files' ) );
		$out   = array();
		foreach ( $user->allcaps as $cap => $granted ) {
			if ( ! $granted || in_array( $cap, $user->roles, true ) ) {
				continue; // skip role names that WP mirrors into allcaps
			}
			if ( in_array( $cap, $allow, true ) || str_starts_with( (string) $cap, 'hl_' ) ) {
				$out[] = (string) $cap;
			}
		}
		sort( $out );
		return $out;
	}

	/** Users whose roles are all `hl_*` live on the frontend; they don't need wp-admin. */
	public static function is_frontend_only( WP_User $user ): bool {
		$only = ! empty( $user->roles );
		foreach ( $user->roles as $role ) {
			if ( ! str_starts_with( $role, 'hl_' ) ) {
				$only = false;
			}
		}
		return (bool) apply_filters( 'headless_frontend_only_user', $only, $user );
	}
}
