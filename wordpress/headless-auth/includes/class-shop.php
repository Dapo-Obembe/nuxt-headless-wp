<?php
/**
 * Woocommerce-specific class
 * 
 * @since 2026
 * @author Dapo Obembe
 */

declare( strict_types=1 );

namespace HeadlessAuth;

use WP_Error;

defined( 'ABSPATH' ) || exit;

add_action( 'plugins_loaded', static function () {
	if ( ! class_exists( 'WC_Payment_Gateway' ) ) {
		return;
	}
	require_once __DIR__ . '/class-gateway.php'; // defines HL_Paystack_Gateway, below
	add_filter( 'woocommerce_payment_gateways', static fn( $g ) => array_merge( $g, array( 'HeadlessAuth\HL_Paystack_Gateway' ) ) );
}, 20 );

add_action( 'rest_api_init', static function () {
	if ( ! function_exists( 'wc_get_order' ) ) {
		return;
	}
	// Called by Nuxt before talking to Paystack: who may pay, how much, and a reference WE generate.
	register_rest_route( 'headless/v1', '/orders/(?P<id>\d+)/payment-init', array(
		'methods' => 'POST', 'permission_callback' => array( Guard::class, 'require_key' ),
		'callback' => static function ( $req ) {
			$ok = Guard::throttle( 'payinit:' . Guard::client_ip(), 20, HOUR_IN_SECONDS );
			if ( is_wp_error( $ok ) ) {
				return $ok;
			}
			$order = wc_get_order( (int) $req['id'] );
			$p     = (array) $req->get_json_params();
			$user  = Guard::session_user();
			$owns  = $order && ( ( $user && (int) $order->get_customer_id() === $user->ID )
				|| hash_equals( (string) $order->get_order_key(), (string) ( $p['orderKey'] ?? '' ) ) );
			if ( ! $order || ! $owns || 'hl_paystack' !== $order->get_payment_method() || ! $order->needs_payment() ) {
				return new WP_Error( 'hl_not_found', 'Order not found.', array( 'status' => 404 ) );
			}
			$ref = 'hl_' . $order->get_id() . '_' . bin2hex( random_bytes( 8 ) );
			$order->update_meta_data( '_hl_paystack_ref', $ref );
			$order->save();
			return array(
				'reference'  => $ref,
				'amountKobo' => (int) round( (float) $order->get_total() * 100 ),
				'currency'   => $order->get_currency(),
				'email'      => $order->get_billing_email(),
			);
		},
	) );

	// Called by Nuxt ONLY after it verified the payment with Paystack. WordPress re-checks everything.
	register_rest_route( 'headless/v1', '/orders/(?P<id>\d+)/payment-confirm', array(
		'methods' => 'POST', 'permission_callback' => array( Guard::class, 'require_key' ),
		'callback' => static function ( $req ) {
			$order = wc_get_order( (int) $req['id'] );
			$p     = (array) $req->get_json_params();
			if ( ! $order || 'hl_paystack' !== $order->get_payment_method() ) {
				return new WP_Error( 'hl_not_found', 'Order not found.', array( 'status' => 404 ) );
			}
			if ( $order->is_paid() ) {
				return array( 'ok' => true ); // idempotent: Paystack can call twice
			}
			$expected = (int) round( (float) $order->get_total() * 100 );
			if ( ! hash_equals( (string) $order->get_meta( '_hl_paystack_ref' ), (string) ( $p['reference'] ?? '' ) )
				|| (int) ( $p['amountKobo'] ?? 0 ) !== $expected
				|| strtoupper( (string) ( $p['currency'] ?? '' ) ) !== $order->get_currency() ) {
				$order->add_order_note( 'Paystack confirmation rejected: reference, amount or currency mismatch.' );
				return new WP_Error( 'hl_mismatch', 'Payment does not match the order.', array( 'status' => 409 ) );
			}
			$order->payment_complete( (string) $p['reference'] );
			return array( 'ok' => true );
		},
	) );
} );

// Registered customers also become WooCommerce customers, and still stay out of wp-admin.
add_action( 'headless_user_registered', static function ( int $uid ) {
	$user = get_userdata( $uid );
	if ( $user ) {
		$user->add_role( 'customer' );
	}
} );
add_filter( 'headless_frontend_only_user', static fn( $only, $u ) => $only || ! array_diff( $u->roles, array( 'customer', 'hl_member', 'hl_creator' ) ), 10, 2 );