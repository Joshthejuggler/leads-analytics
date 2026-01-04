<?php
/**
 * Plugin Name: Leads Analytics
 * Description: Connects to Google Sheets to visualize lead statistics.
 * Version: 1.1.9
 * Author: Digital Workhorse
 */

if (!defined('ABSPATH')) {
	exit;
}

// Define plugin constants
define('YXE_LEADS_PATH', plugin_dir_path(__FILE__));
define('YXE_LEADS_URL', plugin_dir_url(__FILE__));

// Include required files
require_once YXE_LEADS_PATH . 'includes/class-yxe-settings.php';
require_once YXE_LEADS_PATH . 'includes/class-yxe-google-client.php';
require_once YXE_LEADS_PATH . 'includes/class-yxe-display.php';

// Initialize classes
function yxe_leads_init()
{
	$settings = new YXE_Settings();
	$google_client = new YXE_Google_Client();
	$display = new YXE_Display($google_client);
}
add_action('plugins_loaded', 'yxe_leads_init');
