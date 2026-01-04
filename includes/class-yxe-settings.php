<?php

class YXE_Settings
{

    public function __construct()
    {
        add_action('admin_menu', array($this, 'add_admin_menu'));
        add_action('admin_init', array($this, 'register_settings'));
        add_action('wp_ajax_yxe_test_connection', array($this, 'handle_test_connection'));
    }

    public function add_admin_menu()
    {
        add_menu_page(
            'Leads Analytics Settings',
            'Analytics',
            'manage_options',
            'yxe_leads',
            array($this, 'settings_page_html')
        );
    }

    public function register_settings()
    {
        register_setting('yxe_leads_options', 'yxe_leads_settings');

        add_settings_section(
            'yxe_leads_general_section',
            'General Settings',
            null,
            'yxe_leads'
        );

        add_settings_field(
            'google_sheet_id',
            'Google Sheet ID',
            array($this, 'google_sheet_id_callback'),
            'yxe_leads',
            'yxe_leads_general_section'
        );

        add_settings_field(
            'service_account_json',
            'Service Account JSON',
            array($this, 'service_account_json_callback'),
            'yxe_leads',
            'yxe_leads_general_section'
        );
    }

    public function google_sheet_id_callback()
    {
        $options = get_option('yxe_leads_settings');
        $value = isset($options['google_sheet_id']) ? $options['google_sheet_id'] : '';
        echo '<input type="text" name="yxe_leads_settings[google_sheet_id]" value="' . esc_attr($value) . '" class="regular-text">';
    }

    public function service_account_json_callback()
    {
        $options = get_option('yxe_leads_settings');
        $value = isset($options['service_account_json']) ? $options['service_account_json'] : '';
        echo '<textarea name="yxe_leads_settings[service_account_json]" class="large-text code" rows="10">' . esc_textarea($value) . '</textarea>';
        echo '<p class="description">Paste the entire content of your Service Account JSON key file here.</p>';
    }

    public function handle_test_connection()
    {
        if (!current_user_can('manage_options')) {
            wp_send_json_error('Unauthorized');
        }

        // We need to make sure the Google Client class is available
        if (!class_exists('YXE_Google_Client')) {
            require_once plugin_dir_path(dirname(__FILE__)) . 'includes/class-yxe-google-client.php';
        }

        $client = new YXE_Google_Client();
        $data = $client->get_data();

        if (is_wp_error($data)) {
            wp_send_json_error($data->get_error_message());
        }

        wp_send_json_success('Connection successful! Found ' . count($data) . ' rows.');
    }

    public function settings_page_html()
    {
        if (!current_user_can('manage_options')) {
            return;
        }
        ?>
        <div class="wrap">
            <h1><?php echo esc_html(get_admin_page_title()); ?></h1>
            <form action="options.php" method="post">
                <?php
                settings_fields('yxe_leads_options');
                do_settings_sections('yxe_leads');
                submit_button('Save Settings');
                ?>
            </form>

            <hr>

            <h2>Test Connection</h2>
            <p>Click the button below to test the connection to Google Sheets using the saved settings.</p>
            <button id="yxe-test-connection" class="button button-secondary">Test Connection</button>
            <span id="yxe-test-spinner" class="spinner" style="float: none;"></span>
            <div id="yxe-test-result" style="margin-top: 10px;"></div>

            <script>
                jQuery(document).ready(function ($) {
                    $('#yxe-test-connection').on('click', function (e) {
                        e.preventDefault();
                        var $btn = $(this);
                        var $spinner = $('#yxe-test-spinner');
                        var $result = $('#yxe-test-result');

                        $btn.prop('disabled', true);
                        $spinner.addClass('is-active');
                        $result.html('');

                        $.post(ajaxurl, {
                            action: 'yxe_test_connection'
                        }, function (response) {
                            $btn.prop('disabled', false);
                            $spinner.removeClass('is-active');

                            if (response.success) {
                                $result.html('<div class="notice notice-success inline"><p>' + response.data + '</p></div>');
                            } else {
                                $result.html('<div class="notice notice-error inline"><p>Error: ' + response.data + '</p></div>');
                            }
                        });
                    });
                });
            </script>
        </div>
        <?php
    }
}
