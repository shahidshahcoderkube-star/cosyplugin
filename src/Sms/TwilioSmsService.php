<?php

namespace Cosy\Appointments\Sms;

use Cosy\Appointments\Common\LogManager;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * TWILIO SMS SERVICE
 *
 * Handles E.164 phone normalization, Twilio REST API message dispatch via wp_remote_post(),
 * and Provider-only booking confirmation SMS notifications (1 message per booking).
 */
class TwilioSmsService
{
    public const DEFAULT_BOOKING_SMS_TEMPLATE = 'Hi {provider_name}, you have a CosyChats booking (#{order_id}) with {customer_name}. Please check your email for details.';

    private const LEGACY_CUSTOMER_SMS_TEMPLATE = 'Hi {customer_name}, you have a CosyChats booking (#{order_id}) with {provider_name}. Please check your email for full details.';

    /**
     * Resolve the configured Provider booking confirmation SMS template.
     * Automatically upgrades the legacy Customer-first default if stored untouched.
     */
    public static function get_booking_sms_template(): string
    {
        $template = trim((string) get_option('cosy_twilio_booking_sms_template', ''));
        if ($template === '' || $template === self::LEGACY_CUSTOMER_SMS_TEMPLATE) {
            return self::DEFAULT_BOOKING_SMS_TEMPLATE;
        }

        return $template;
    }

    /**
     * Validate a phone number string for Twilio Admin Settings / Test SMS.
     */
    public static function is_valid_phone_input(string $phone): bool
    {
        $trimmed = trim($phone);
        if ($trimmed === '') {
            return false;
        }

        // Allow digits, spaces, hyphens, parentheses, and an optional leading +
        if (!preg_match('/^\+?[0-9\s\-\(\)\.]{7,25}$/', $trimmed)) {
            return false;
        }

        $digits = preg_replace('/\D+/', '', $trimmed);
        return strlen($digits) >= 7 && strlen($digits) <= 15;
    }

    /**
     * Normalize a raw telephone number into strict E.164 format (e.g., +12345678900).
     */
    public static function format_e164(string $raw_phone): string
    {
        $phone = trim($raw_phone);
        if ($phone === '') {
            return '';
        }

        // Strip formatting characters except leading +
        $has_plus = strpos($phone, '+') === 0;
        $digits   = preg_replace('/\D+/', '', $phone);

        if ($digits === '') {
            return '';
        }

        $default_cc = self::get_default_country_code_digits();

        if ($has_plus) {
            $e164 = '+' . $digits;
        } elseif (strpos($digits, '00') === 0 && strlen($digits) > 4) {
            // Convert international 00 prefix to +
            $e164 = '+' . substr($digits, 2);
        } elseif (strpos($digits, '0') === 0) {
            // Local number with leading 0 requires a configured default country code
            if ($default_cc === '') {
                return '';
            }
            $e164 = '+' . $default_cc . substr($digits, 1);
        } elseif ($default_cc !== '') {
            if (strpos($digits, $default_cc) === 0 && strlen($digits) >= 10) {
                $e164 = '+' . $digits;
            } else {
                $e164 = '+' . $default_cc . $digits;
            }
        } else {
            $e164 = '+' . $digits;
        }

        if (!preg_match('/^\+[1-9]\d{7,14}$/', $e164)) {
            return '';
        }

        return $e164;
    }

    /**
     * Get configured default country calling code digits without leading + (empty if unset).
     */
    private static function get_default_country_code_digits(): string
    {
        $raw_cc = (string) get_option('cosy_twilio_default_country_code', '');
        return preg_replace('/\D+/', '', $raw_cc);
    }

    /**
     * Check whether Twilio SMS delivery is enabled and all required credentials exist.
     */
    public static function is_configured(): bool
    {
        if (!get_option('cosy_twilio_enabled', 0)) {
            return false;
        }

        $sid   = trim((string) get_option('cosy_twilio_account_sid', ''));
        $token = trim((string) get_option('cosy_twilio_auth_token', ''));
        $from  = trim((string) get_option('cosy_twilio_from_number', ''));

        return $sid !== '' && $token !== '' && $from !== '';
    }

    /**
     * Send an SMS via Twilio REST API.
     *
     * @param string $to_raw  Destination mobile number.
     * @param string $message SMS body text.
     * @return array{success: bool, sid: string, error: string}
     */
    public static function send_sms(string $to_raw, string $message): array
    {
        $sid   = trim((string) get_option('cosy_twilio_account_sid', ''));
        $token = trim((string) get_option('cosy_twilio_auth_token', ''));
        $from  = self::format_e164((string) get_option('cosy_twilio_from_number', ''));
        $to    = self::format_e164($to_raw);
        $body  = trim($message);

        if ($sid === '' || $token === '' || $from === '') {
            return [
                'success' => false,
                'sid'     => '',
                'error'   => __('Twilio credentials (Account SID, Auth Token, or From Number) are missing.', 'cosy-appointments'),
            ];
        }

        if ($to === '') {
            return [
                'success' => false,
                'sid'     => '',
                'error'   => __('Recipient telephone number is missing or invalid.', 'cosy-appointments'),
            ];
        }

        if ($body === '') {
            return [
                'success' => false,
                'sid'     => '',
                'error'   => __('SMS message body cannot be empty.', 'cosy-appointments'),
            ];
        }

        $endpoint = sprintf('https://api.twilio.com/2010-04-01/Accounts/%s/Messages.json', rawurlencode($sid));
        $response = wp_remote_post($endpoint, [
            'timeout' => 15,
            'headers' => [
                'Authorization' => 'Basic ' . base64_encode($sid . ':' . $token),
                'Content-Type'  => 'application/x-www-form-urlencoded; charset=utf-8',
            ],
            'body' => [
                'From' => $from,
                'To'   => $to,
                'Body' => $body,
            ],
        ]);

        if (is_wp_error($response)) {
            return [
                'success' => false,
                'sid'     => '',
                'error'   => $response->get_error_message(),
            ];
        }

        $status_code = (int) wp_remote_retrieve_response_code($response);
        $raw_resp    = wp_remote_retrieve_body($response);
        $decoded     = json_decode($raw_resp, true);

        if ($status_code >= 200 && $status_code < 300 && !empty($decoded['sid'])) {
            return [
                'success' => true,
                'sid'     => (string) $decoded['sid'],
                'error'   => '',
            ];
        }

        $twilio_err = !empty($decoded['message'])
            ? (string) $decoded['message']
            : sprintf(__('Twilio API returned HTTP %d.', 'cosy-appointments'), $status_code);

        return [
            'success' => false,
            'sid'     => '',
            'error'   => $twilio_err,
        ];
    }

    /**
     * Send booking confirmation SMS to Provider only (1 SMS per booking, no Customer SMS or reminders).
     *
     * @param int $order_id Appointment post ID.
     * @return bool         True if SMS sent successfully, false otherwise.
     */
    public static function send_provider_booking_sms(int $order_id): bool
    {
        if ($order_id <= 0 || !self::is_configured()) {
            return false;
        }

        // Guarantee at most 1 confirmation SMS per booking across concurrent WorldPay redirects + webhooks
        $sent_meta_key = 'cosy_sms_sent_provider';
        if (get_post_meta($order_id, $sent_meta_key, true)) {
            return false;
        }

        $appt = get_post($order_id);
        if (!$appt || $appt->post_type !== 'cosy_appointment') {
            return false;
        }

        $provider_id    = (int) get_post_meta($order_id, 'cosy_provider_id', true);
        $provider_user  = $provider_id > 0 ? get_userdata($provider_id) : null;
        $provider_phone = '';
        if ($provider_id > 0) {
            $provider_phone = (string) (get_user_meta($provider_id, 'prov_phone', true) ?: get_user_meta($provider_id, 'phone', true));
        }
        if ($provider_phone === '') {
            $provider_phone = (string) get_post_meta($order_id, 'cosy_provider_phone', true);
        }

        if (trim($provider_phone) === '') {
            LogManager::log(
                'orders',
                'sms_skipped_no_phone',
                sprintf(__('Provider booking SMS skipped for Order #%d: provider has no phone number saved.', 'cosy-appointments'), $order_id),
                $provider_id ?: null
            );
            return false;
        }

        $provider_name = trim((string) get_post_meta($order_id, 'cosy_provider_name', true));
        if ($provider_name === '' && $provider_user) {
            $provider_name = trim((string) ($provider_user->first_name ?: $provider_user->display_name));
        }
        if ($provider_name === '') {
            $provider_name = __('there', 'cosy-appointments');
        }

        $customer_id = (int) get_post_meta($order_id, 'cosy_customer_id', true);
        if ($customer_id <= 0) {
            $customer_id = (int) $appt->post_author;
        }
        $customer_user = $customer_id > 0 ? get_userdata($customer_id) : null;
        $customer_name = trim((string) get_post_meta($order_id, 'cosy_customer_name', true));
        if ($customer_name === '' && $customer_user) {
            $customer_name = trim((string) ($customer_user->display_name ?: $customer_user->first_name));
        }
        if ($customer_name === '') {
            $customer_name = __('a CosyChats customer', 'cosy-appointments');
        }

        $start_date   = (string) get_post_meta($order_id, 'cosy_start_date', true);
        $service_name = (string) get_post_meta($order_id, 'cosy_service_name', true);

        $message = strtr(self::get_booking_sms_template(), [
            '{provider_name}' => $provider_name,
            '{customer_name}' => $customer_name,
            '{order_id}'      => (string) $order_id,
            '{start_date}'    => $start_date,
            '{service_name}'  => $service_name,
        ]);

        // Set lock flag before external HTTP request to reduce concurrent webhook + redirect race duplicates
        update_post_meta($order_id, $sent_meta_key, 'sending');

        $result = self::send_sms($provider_phone, $message);
        if ($result['success']) {
            update_post_meta($order_id, $sent_meta_key, current_time('mysql'));
            update_post_meta($order_id, 'cosy_twilio_last_sid', $result['sid']);

            LogManager::log(
                'orders',
                'sms_booking_sent',
                sprintf(__('Twilio confirmation SMS sent to Provider (%s) for Order #%d. SID: %s', 'cosy-appointments'), $provider_phone, $order_id, $result['sid']),
                $provider_id ?: null
            );
            return true;
        }

        delete_post_meta($order_id, $sent_meta_key);
        LogManager::log(
            'orders',
            'sms_booking_failed',
            sprintf(__('Twilio confirmation SMS failed for Provider (%s) on Order #%d: %s', 'cosy-appointments'), $provider_phone, $order_id, $result['error']),
            $provider_id ?: null
        );
        return false;
    }
}
