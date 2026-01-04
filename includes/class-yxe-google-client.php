<?php

class YXE_Google_Client
{

    private $sheet_id;
    private $service_account;

    public function __construct()
    {
        $options = get_option('yxe_leads_settings');
        $this->sheet_id = isset($options['google_sheet_id']) ? $options['google_sheet_id'] : '';
        $json = isset($options['service_account_json']) ? $options['service_account_json'] : '';
        $this->service_account = json_decode($json, true);
    }

    public function get_data()
    {
        if (empty($this->sheet_id) || empty($this->service_account)) {
            return new WP_Error('missing_config', 'Missing Sheet ID or Service Account JSON');
        }

        $token = $this->get_access_token();
        if (is_wp_error($token)) {
            return $token;
        }

        $url = "https://sheets.googleapis.com/v4/spreadsheets/{$this->sheet_id}/values/A:Z";
        $args = array(
            'headers' => array(
                'Authorization' => 'Bearer ' . $token,
            ),
        );

        $response = wp_remote_get($url, $args);

        if (is_wp_error($response)) {
            return $response;
        }

        $body = wp_remote_retrieve_body($response);
        $data = json_decode($body, true);

        if (isset($data['error'])) {
            return new WP_Error('api_error', $data['error']['message']);
        }

        return isset($data['values']) ? $data['values'] : array();
    }

    private function get_access_token()
    {
        $transient_key = 'yxe_google_access_token';
        $token = get_transient($transient_key);

        if ($token) {
            return $token;
        }

        $header = array(
            'alg' => 'RS256',
            'typ' => 'JWT',
        );

        $now = time();
        $claim = array(
            'iss' => $this->service_account['client_email'],
            'scope' => 'https://www.googleapis.com/auth/spreadsheets.readonly',
            'aud' => 'https://oauth2.googleapis.com/token',
            'exp' => $now + 3600,
            'iat' => $now,
        );

        $jwt = $this->encode_jwt($header, $claim, $this->service_account['private_key']);

        $response = wp_remote_post(
            'https://oauth2.googleapis.com/token',
            array(
                'body' => array(
                    'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
                    'assertion' => $jwt,
                ),
            )
        );

        if (is_wp_error($response)) {
            return $response;
        }

        $body = wp_remote_retrieve_body($response);
        $data = json_decode($body, true);

        if (isset($data['access_token'])) {
            set_transient($transient_key, $data['access_token'], 3500);
            return $data['access_token'];
        }

        return new WP_Error('auth_failed', 'Failed to get access token');
    }

    private function encode_jwt($header, $payload, $key)
    {
        $header_encoded = $this->base64url_encode(json_encode($header));
        $payload_encoded = $this->base64url_encode(json_encode($payload));
        $string_to_sign = "$header_encoded.$payload_encoded";

        $signature = '';
        openssl_sign($string_to_sign, $signature, $key, OPENSSL_ALGO_SHA256);
        $signature_encoded = $this->base64url_encode($signature);

        return "$header_encoded.$payload_encoded.$signature_encoded";
    }

    private function base64url_encode($data)
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }
}
