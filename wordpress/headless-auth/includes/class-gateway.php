<?php
/**
 * Woocommerce payment gateway Extension
 * 
 * @since 2026
 * @author Dapo Obembe
 */

namespace HeadlessAuth;

defined( 'ABSPATH' ) || exit;

class HL_Paystack_Gateway extends \WC_Payment_Gateway {
	public function __construct() {
		$this->id           = 'hl_paystack';
		$this->method_title = 'Paystack (headless)';
		$this->has_fields   = false;
		$this->init_form_fields();
		$this->init_settings();
		$this->title   = 'Pay with Paystack';
		$this->enabled = $this->get_option( 'enabled' );
	}
	public function init_form_fields() {
		$this->form_fields = array( 'enabled' => array( 'title' => 'Enable', 'type' => 'checkbox', 'default' => 'no' ) );
	}
	/** The money moves in Nuxt + Paystack. WooCommerce only needs the order to exist, unpaid. */
	public function process_payment( $order_id ) {
		$order = wc_get_order( $order_id );
		$order->update_status( 'pending', 'Awaiting Paystack payment.' );
		return array( 'result' => 'success', 'redirect' => '' );
	}
}