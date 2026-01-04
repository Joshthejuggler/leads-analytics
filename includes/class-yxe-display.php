<?php

class YXE_Display
{

    private $google_client;

    public function __construct($google_client)
    {
        $this->google_client = $google_client;
        add_shortcode('yxe_leads_dashboard', array($this, 'render_dashboard'));
        add_action('wp_enqueue_scripts', array($this, 'enqueue_scripts'));
        add_action('admin_enqueue_scripts', array($this, 'enqueue_scripts'));
    }

    public function enqueue_scripts()
    {
        wp_enqueue_script('chart-js', 'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js', array(), '4.4.0', true);
        wp_enqueue_script('wordcloud2', 'https://cdnjs.cloudflare.com/ajax/libs/wordcloud2.js/1.2.2/wordcloud2.min.js', array(), '1.2.2', true);
        wp_enqueue_script('yxe-charts', YXE_LEADS_URL . 'assets/js/yxe-charts.js', array('chart-js', 'wordcloud2', 'jquery'), '1.1.7', true);
        wp_enqueue_style('dashicons');
        wp_enqueue_style('yxe-styles', YXE_LEADS_URL . 'assets/css/yxe-styles.css', array('dashicons'), '1.1.7');

        // Critical CSS Fix for Caching Issues
        $inline_css = "
            .yxe-preset-dropdown { display: none !important; }
            .yxe-header-controls .yxe-preset-buttons { display: flex !important; gap: 8px !important; flex-wrap: wrap !important; }
            .yxe-header-controls .yxe-preset-btn { margin: 4px !important; }
            @media (max-width: 768px) {
                .yxe-preset-buttons { display: none !important; }
                .yxe-preset-dropdown { display: block !important; }
            }
        ";
        wp_add_inline_style('yxe-styles', $inline_css);

        wp_localize_script('yxe-charts', 'yxeData', array(
            'ajax_url' => admin_url('admin-ajax.php'),
        ));
    }

    public function render_dashboard()
    {
        $data = $this->google_client->get_data();

        if (is_wp_error($data)) {
            return '<div class="notice notice-error"><p>' . esc_html($data->get_error_message()) . '</p></div>';
        }

        // Process data
        $leads = $this->process_data($data);

        ob_start();
        ?>
        <div class="yxe-leads-dashboard">
            <!-- Leads Analytics v1.1.9 - Inline CSS Fix Applied -->
            <!-- Filter Bar -->
            <!-- Enterprise Header -->
            <div class="yxe-header-container">
                <div class="yxe-header-title-group">
                    <h2 class="yxe-header-title">Lead Statistics</h2>
                    <span class="yxe-header-subtitle">Overview of your performance</span>
                </div>

                <div class="yxe-header-controls">
                    <!-- Unified Filter Pill -->
                    <div class="yxe-filter-pill">
                        <!-- Button Group (Desktop) -->
                        <div class="yxe-pill-section yxe-preset-buttons">
                            <button type="button" class="yxe-preset-btn active" data-preset="all_time">All Time</button>
                            <button type="button" class="yxe-preset-btn" data-preset="7days">7D</button>
                            <button type="button" class="yxe-preset-btn" data-preset="14days">14D</button>
                            <button type="button" class="yxe-preset-btn" data-preset="30days">30D</button>
                            <button type="button" class="yxe-preset-btn" data-preset="90days">90D</button>
                            <button type="button" class="yxe-preset-btn" data-preset="this_year">This Year</button>
                            <button type="button" class="yxe-preset-btn" data-preset="last_year">Last Year</button>
                        </div>

                        <!-- Dropdown (Mobile) -->
                        <div class="yxe-pill-section yxe-preset-dropdown">
                            <select id="yxeDatePreset" class="yxe-pill-select">
                                <option value="custom">Custom</option>
                                <option value="all_time" selected>All Time</option>
                                <option value="last_year">Last Year</option>
                                <option value="this_year">This Year</option>
                                <option value="90days">Past 90 Days</option>
                                <option value="30days">Past 30 Days</option>
                                <option value="14days">Past 14 Days</option>
                                <option value="7days">Past 7 Days</option>
                            </select>
                        </div>

                        <div class="yxe-pill-divider"></div>

                        <div class="yxe-pill-section yxe-date-inputs">
                            <div class="yxe-micro-input">
                                <label for="yxeStartDate">FROM</label>
                                <input type="date" id="yxeStartDate">
                            </div>
                            <div class="yxe-micro-divider"></div>
                            <div class="yxe-micro-input">
                                <label for="yxeEndDate">TO</label>
                                <input type="date" id="yxeEndDate">
                            </div>
                        </div>
                    </div>

                    <!-- Compare Toggle -->
                    <div class="yxe-header-toggle">
                        <label class="yxe-switch-sm">
                            <input type="checkbox" id="yxeCompareToggle">
                            <span class="yxe-slider-sm round"></span>
                        </label>
                        <span class="yxe-toggle-label">Compare</span>
                    </div>

                    <!-- Reset -->
                    <button id="yxeResetFilter" class="yxe-header-reset" title="Reset Filters">
                        <span class="dashicons dashicons-image-rotate"></span>
                    </button>
                </div>
            </div>

            <!-- Helper Text Row -->
            <div class="yxe-header-message-row">
                <div id="yxeCompareHelper" class="yxe-header-helper" style="display: none;">
                    Comparing to the previous period of equal length.
                </div>
            </div>

            <!-- Trend Analysis Card -->
            <div class="yxe-card-grid">
                <!-- 2. Current Month Projection (Trend Analysis) -->
                <div id="yxeTrendAnalysis" class="yxe-card-full"
                    style="background: linear-gradient(135deg, #2C3E50 0%, #4A90E2 100%); color: #fff; padding: 25px; border-radius: 12px; margin-bottom: 25px; box-shadow: 0 4px 15px rgba(44, 62, 80, 0.3); display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 20px;">

                    <!-- 1. Projection Block (Left) -->
                    <div style="flex: 1; min-width: 200px;">
                        <h3 id="yxeCardTitle"
                            style="margin: 0 0 10px 0; font-size: 1.1em; opacity: 0.9; color: #C4D600; text-transform: uppercase; letter-spacing: 1px;">
                            Current Month Projection</h3>
                        <div style="font-size: 2.8em; font-weight: 700; line-height: 1.1;">
                            <span id="yxeProjectionValue">--</span>
                            <span id="yxeMetricLabel" style="font-size: 0.4em; opacity: 0.8; font-weight: 400;">Leads</span>
                        </div>
                        <div id="yxeTrendIndicator" style="margin-top: 8px; font-size: 0.95em; opacity: 0.9; font-weight: 500;">
                            <span id="yxeTrendText">--</span>
                        </div>
                    </div>



                    <!-- 3. Actuals (Right) -->
                    <div style="flex: 0 0 auto; text-align: right; min-width: 160px;">
                        <div style="margin-bottom: 15px;">
                            <div id="yxeActualLabel"
                                style="font-size: 0.85em; opacity: 0.7; text-transform: uppercase; letter-spacing: 0.5px;">
                                Current Month Actual</div>
                            <div id="yxeCurrentActual" style="font-size: 1.8em; font-weight: bold;">--</div>
                        </div>
                        <div>
                            <div id="yxeLastLabel"
                                style="font-size: 0.85em; opacity: 0.7; text-transform: uppercase; letter-spacing: 0.5px;">
                                Last Month Actual</div>
                            <div id="yxeLastMonthActual" style="font-size: 1.8em; font-weight: bold; opacity: 0.9;">--</div>
                        </div>
                    </div>
                </div>

            </div>

            <!-- Goal Settings & Revenue (New Section) -->
            <div class="yxe-card-grid" id="yxeGoalSettingsSection">
                <div class="yxe-card yxe-card-full" style="background: #fff; border: 1px solid #eee; padding: 20px;">
                    <div
                        style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 30px;">

                        <!-- Explanation & Inputs -->
                        <div style="flex: 1; min-width: 300px;">
                            <h3 style="margin: 0 0 10px 0; color: #333; font-size: 1.1em;">Goal Settings</h3>
                            <p style="font-size: 0.9em; color: #666; margin-bottom: 20px; line-height: 1.5;">
                                Set your <strong>Monthly Goal</strong> to track progress, and adjust the <strong>Avg. Lead
                                    Value</strong> to update your <strong>Projected Revenue</strong>.
                            </p>

                            <div style="display: flex; gap: 20px; align-items: center;">
                                <div>
                                    <label
                                        style="font-size: 0.85em; color: #555; display: block; margin-bottom: 5px; font-weight: 500;">Monthly
                                        Goal</label>
                                    <input type="number" id="yxeGoalInput" value="100"
                                        style="border: 1px solid #ccc; border-radius: 4px; padding: 12px; width: 100px; font-size: 1em; color: #333; height: 48px; box-sizing: border-box; line-height: 1.5;">
                                </div>
                                <div>
                                    <label
                                        style="font-size: 0.85em; color: #555; display: block; margin-bottom: 5px; font-weight: 500;">Avg.
                                        Lead Value ($)</label>
                                    <input type="number" id="yxeValueInput" value="50"
                                        style="border: 1px solid #ccc; border-radius: 4px; padding: 12px; width: 100px; font-size: 1em; color: #333; height: 48px; box-sizing: border-box; line-height: 1.5;">
                                </div>
                            </div>
                        </div>

                        <!-- Revenue & Progress Summary -->
                        <div id="yxeGoalContainer"
                            style="flex: 1; min-width: 300px; background: #f8f9fa; padding: 20px; border-radius: 8px; border: 1px solid #eee;">
                            <div
                                style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                                <div>
                                    <div
                                        style="font-size: 0.85em; color: #666; text-transform: uppercase; letter-spacing: 0.5px;">
                                        Projected Revenue</div>
                                    <div id="yxeProjectedRevenue" style="font-size: 2em; font-weight: bold; color: #2C3E50;">$0
                                    </div>
                                </div>
                                <div style="text-align: right;">
                                    <div style="font-size: 0.85em; color: #666; margin-bottom: 5px;">Goal Progress</div>
                                    <div id="yxeGoalPercent" style="font-size: 1.2em; font-weight: bold; color: #10B981;">0%
                                    </div>
                                </div>
                            </div>

                            <!-- Progress Bar -->
                            <div id="yxeProgressBarContainer"
                                style="width: 100%; height: 8px; background: #e0e0e0; border-radius: 4px; overflow: hidden;">
                                <div id="yxeGoalBar"
                                    style="width: 0%; height: 100%; background: linear-gradient(90deg, #10B981, #34D399); border-radius: 4px; transition: width 0.6s ease;">
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </div>

            <!-- Smart Insights Row -->
            <div id="yxeSmartInsights" class="yxe-card-grid" style="grid-template-columns: repeat(3, 1fr);">
                <!-- Populated by JS -->
            </div>

            <!-- Keyword Insights Row -->
            <div id="yxeKeywordInsights" class="yxe-card-full" style="margin-bottom: 30px;">
                <!-- Populated by JS -->
            </div>

            <!-- Advanced Lead Insights (Full Width) -->
            <div class="yxe-card-grid">
                <div class="yxe-card yxe-card-full" style="background: #f9f9f9; border: 1px solid #eee;">
                    <h2 style="margin-bottom: 20px; border-bottom: 2px solid #ddd; padding-bottom: 10px; color: #333;">Advanced
                        Lead Insights</h2>

                    <div class="yxe-insights-container" style="display: flex; flex-direction: column; gap: 20px;">
                        <!-- Top Row: KPI Cards (4 Columns) -->
                        <div class="yxe-kpi-row" style="width: 100%;">
                            <div id="yxeSummaryMetrics"
                                style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px;">
                                <!-- Metrics injected by JS -->
                            </div>
                        </div>

                        <!-- Bottom Row: Charts (2x2 Grid) -->
                        <div class="yxe-charts-grid"
                            style="width: 100%; display: grid; grid-template-columns: repeat(auto-fit, minmax(450px, 1fr)); gap: 20px;">
                            <!-- Chart 1: High-Intent Events -->
                            <div
                                style="background: #fff; padding: 15px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); position: relative;">
                                <div
                                    style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                                    <h3 style="margin: 0; font-size: 1em; color: #333;">High-Intent Events by Type</h3>
                                    <span class="dashicons dashicons-editor-expand"
                                        onclick="yxeExpandChart('yxeKeywordChart', 'High-Intent Events by Type')"
                                        style="cursor: pointer; color: #888; opacity: 0.7;" title="Expand Chart"></span>
                                </div>
                                <canvas id="yxeKeywordChart" height="200"></canvas>
                            </div>

                            <!-- Chart 2: High-Intent by Source -->
                            <div
                                style="background: #fff; padding: 15px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); position: relative;">
                                <div
                                    style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                                    <h3 style="margin: 0; font-size: 1em; color: #333;">High-Intent Events by Source</h3>
                                    <span class="dashicons dashicons-editor-expand"
                                        onclick="yxeExpandChart('yxeLandingPageChart', 'High-Intent Events by Source')"
                                        style="cursor: pointer; color: #888; opacity: 0.7;" title="Expand Chart"></span>
                                </div>
                                <canvas id="yxeLandingPageChart" height="200"></canvas>
                            </div>

                            <!-- Chart 3: High-Intent by Traffic Type -->
                            <div
                                style="background: #fff; padding: 15px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); position: relative;">
                                <div
                                    style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                                    <h3 style="margin: 0; font-size: 1em; color: #333;">High-Intent Events by Traffic Type</h3>
                                    <span class="dashicons dashicons-editor-expand"
                                        onclick="yxeExpandChart('yxeQualityChart', 'High-Intent Events by Traffic Type')"
                                        style="cursor: pointer; color: #888; opacity: 0.7;" title="Expand Chart"></span>
                                </div>
                                <canvas id="yxeQualityChart" height="200"></canvas>
                            </div>

                            <!-- Mini Chart: Conversions Trend -->
                            <div
                                style="background: #fff; padding: 25px; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.05); min-height: 300px; display: flex; flex-direction: column; position: relative;">
                                <div
                                    style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                                    <h3 style="margin: 0; font-size: 1.1em; color: #333; font-weight: 600;">Daily High-Intent
                                        Events</h3>
                                    <span class="dashicons dashicons-editor-expand"
                                        onclick="yxeExpandChart('yxeDeviceEventChart', 'Daily High-Intent Events')"
                                        style="cursor: pointer; color: #888; opacity: 0.7;" title="Expand Chart"></span>
                                </div>
                                <div style="flex: 1; position: relative;">
                                    <canvas id="yxeDeviceEventChart"></canvas>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>



            <!-- Main Chart -->
            <div class="yxe-card-grid">
                <div class="yxe-card yxe-card-full">
                    <h2>Monthly Trends</h2>
                    <p style="font-size: 0.9em; color: #697386; margin: -10px 0 15px 0;">Track your lead volume over time to
                        identify seasonal patterns and growth trends.</p>
                    <canvas id="yxeLeadsChart" width="400" height="150"></canvas>
                </div>
            </div>

            <!-- Secondary Charts -->
            <div class="yxe-card-grid">
                <div class="yxe-card">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                        <h2 style="border:none; margin:0; padding:0;">Search Terms</h2>
                    </div>
                    <hr style="margin: 10px 0 15px 0; border: 0; border-top: 2px solid #f0f0f0;">
                    <p style="font-size: 0.9em; color: #697386; margin: 0 0 15px 0;">Most common search terms people use to find
                        your business—larger words indicate higher frequency.</p>
                    <canvas id="yxeWordCloud" width="400" height="300" style="width: 100%;"></canvas>
                </div>
                <div class="yxe-card">
                    <h2>Traffic Sources</h2>
                    <p style="font-size: 0.9em; color: #697386; margin: -10px 0 15px 0;">Where your leads come from (Google,
                        Facebook, direct visits, etc.).</p>
                    <canvas id="yxeTrafficSourceChart" width="400" height="300"></canvas>
                </div>
                <div class="yxe-card">
                    <h2>Traffic Type</h2>
                    <p style="font-size: 0.9em; color: #697386; margin: -10px 0 15px 0;">Breakdown of organic search vs. paid
                        advertising traffic.</p>
                    <canvas id="yxeTrafficTypeChart" width="400" height="300"></canvas>
                </div>
                <div class="yxe-card">
                    <h2>Device Type</h2>
                    <p style="font-size: 0.9em; color: #697386; margin: -10px 0 15px 0;">Mobile vs. desktop visitors—optimize
                        your site for the devices your audience uses most.</p>
                    <canvas id="yxeDeviceTypeChart" width="400" height="300"></canvas>
                </div>
            </div>

            <!-- Website Events (Full Width) -->
            <div class="yxe-card-grid">
                <div class="yxe-card yxe-card-full">
                    <h2>Website Events</h2>
                    <p style="font-size: 0.9em; color: #697386; margin: -10px 0 15px 0;">Track specific actions visitors take on
                        your site (form submissions, button clicks, page views).</p>
                    <canvas id="yxeWebsiteEventChart" width="400" height="200"></canvas>
                </div>
            </div>

            <!-- Bottom Chart -->
            <div class="yxe-card-grid">
                <div class="yxe-card yxe-card-full">
                    <h2>Leads by Day of Week</h2>
                    <p style="font-size: 0.9em; color: #697386; margin: -10px 0 15px 0;">Identify which days generate the most
                        leads to optimize your marketing schedule.</p>
                    <canvas id="yxeDayOfWeekChart" width="400" height="150"></canvas>
                </div>
            </div>
            <!-- Chart Modal -->
            <div id="yxeChartModal"
                style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.8); z-index: 99999; align-items: center; justify-content: center;">
                <div
                    style="background: #fff; width: 90%; max-width: 1000px; height: 80%; border-radius: 12px; padding: 30px; position: relative; display: flex; flex-direction: column;">
                    <span class="dashicons dashicons-no-alt"
                        onclick="document.getElementById('yxeChartModal').style.display='none'"
                        style="position: absolute; top: 15px; right: 15px; font-size: 25px; cursor: pointer; color: #666;"></span>
                    <h2 id="yxeModalTitle" style="margin-top: 0; margin-bottom: 20px; font-size: 1.5em; color: #333;">Chart
                        Detail</h2>
                    <div style="flex: 1; position: relative; width: 100%;">
                        <canvas id="yxeModalCanvas"></canvas>
                    </div>
                </div>
            </div>

            <script>
                // Simple inline script to expose the expand function globally if needed, 
                // but main logic will be in yxe-charts.js. 
                // We define a placeholder here to prevent errors if JS loads late.
                window.yxeExpandChart = window.yxeExpandChart || function () { console.log('Chart JS not loaded yet'); };
            </script>
        </div>
        <?php
        wp_localize_script('yxe-charts', 'yxeChartData', array('leads' => $leads));
        return ob_get_clean();
    }

    private function process_data($rows)
    {
        // Assume Row 1 is headers
        $headers = array_map('strtolower', $rows[0]);
        $date_idx = array_search('date', $headers);

        $source_idx = array_search('source', $headers);
        $medium_idx = array_search('medium', $headers);
        $traffic_type_idx = array_search('traffic type', $headers);
        $referrer_idx = array_search('refferer', $headers);
        $search_term_idx = array_search('search term', $headers);
        $device_type_idx = array_search('device type', $headers); // Column J
        $website_event_idx = array_search('website event', $headers); // Column K

        // Fallbacks
        if ($search_term_idx === false)
            $search_term_idx = 2; // Column C
        if ($referrer_idx === false)
            $referrer_idx = 5; // Column F
        if ($device_type_idx === false)
            $device_type_idx = 9; // Column J (0-indexed)
        if ($website_event_idx === false)
            $website_event_idx = 10; // Column K (0-indexed)

        if ($date_idx === false) {
            return array();
        }

        $leads = array();

        // Skip header
        for ($i = 1; $i < count($rows); $i++) {
            $row = $rows[$i];
            if (!isset($row[$date_idx]))
                continue;

            $date = $row[$date_idx];
            $timestamp = strtotime($date);
            if (!$timestamp)
                continue;

            // Determine Type (Organic/Paid)
            $row_text = '';
            if ($source_idx !== false && isset($row[$source_idx]))
                $row_text .= ' ' . $row[$source_idx];
            if ($medium_idx !== false && isset($row[$medium_idx]))
                $row_text .= ' ' . $row[$medium_idx];
            if ($traffic_type_idx !== false && isset($row[$traffic_type_idx]))
                $row_text .= ' ' . $row[$traffic_type_idx];
            $row_text = strtolower($row_text);

            $type = 'other';
            if (strpos($row_text, 'organic') !== false) {
                $type = 'organic';
            } elseif (strpos($row_text, 'paid') !== false || strpos($row_text, 'cpc') !== false || strpos($row_text, 'ppc') !== false) {
                $type = 'paid';
            } elseif (strpos($row_text, 'direct') !== false || strpos($row_text, '(none)') !== false) {
                $type = 'direct';
            }

            // Traffic Type (Raw)
            $traffic_type = 'Unknown';
            if ($traffic_type_idx !== false && isset($row[$traffic_type_idx])) {
                $traffic_type = trim($row[$traffic_type_idx]);
                if (empty($traffic_type))
                    $traffic_type = 'Unknown';
            }

            // Device Type
            $device_type = 'Unknown';
            if ($device_type_idx !== false && isset($row[$device_type_idx])) {
                $device_type = trim($row[$device_type_idx]);
                if (empty($device_type))
                    $device_type = 'Unknown';
            }

            // Website Event
            $website_event = '';
            if ($website_event_idx !== false && isset($row[$website_event_idx])) {
                $website_event = trim($row[$website_event_idx]);
            }

            // Search Term
            $term = '';
            if ($search_term_idx !== false && isset($row[$search_term_idx])) {
                $raw_term = strtolower(trim($row[$search_term_idx]));
                $term = preg_replace('/[^a-z0-9\s]/', '', $raw_term);
            }

            // Referrer
            $referrer = '';
            if ($referrer_idx !== false && isset($row[$referrer_idx])) {
                $url = trim($row[$referrer_idx]);
                if (!empty($url)) {
                    $domain = parse_url($url, PHP_URL_HOST);
                    if ($domain) {
                        $referrer = str_replace('www.', '', $domain);
                    }
                }
            }

            // Submitting Page
            $submitting_page = '';
            $submitting_page_idx = array_search('submitting page', $headers);
            if ($submitting_page_idx === false)
                $submitting_page_idx = 8; // Fallback
            if (isset($row[$submitting_page_idx])) {
                $submitting_page = trim($row[$submitting_page_idx]);
            }

            // Source
            $source = '';
            if ($source_idx !== false && isset($row[$source_idx])) {
                $source = trim($row[$source_idx]);
            }

            // Medium
            $medium = '';
            if ($medium_idx !== false && isset($row[$medium_idx])) {
                $medium = trim($row[$medium_idx]);
            }

            $leads[] = array(
                'date' => date('Y-m-d', $timestamp),
                'type' => $type,
                'traffic_type' => $traffic_type,
                'device_type' => $device_type,
                'website_event' => $website_event,
                'search_term' => $term, // Renamed from 'term' to match JS expectation
                'referrer' => $referrer,
                'source' => $source,
                'medium' => $medium,
                'submitting_page' => $submitting_page
            );
        }

        return $leads;
    }
}
