
// Placeholder for external JS if needed.
// Currently chart logic is inline in class-yxe-display.php to easily pass PHP data.
jQuery(document).ready(function ($) {
    let leads = [];
    console.log('Checking yxeChartData:', typeof yxeChartData);
    if (typeof yxeChartData !== 'undefined' && yxeChartData.leads) {
        leads = yxeChartData.leads;
        console.log('Leads loaded:', leads.length);

        // Brand Colors
        const brandColors = {
            primary: '#C4D600',   // Lime Green
            secondary: '#2C3E50', // Navy
            accent: '#4A90E2',    // Blue
            comparison: '#E0E0E0', // Light Gray for previous period
            text: '#333333',
            grid: '#f0f0f0'
        };

        // Chart Instances
        let leadsChart = null;
        let trafficChart = null;
        let dayChart = null;

        // DOM Elements
        const startDateInput = document.getElementById('yxeStartDate');
        const endDateInput = document.getElementById('yxeEndDate');
        const resetBtn = document.getElementById('yxeResetFilter');
        const presetSelect = document.getElementById('yxeDatePreset');

        // Sync button group with preset select
        function syncPresetButtons() {
            if (!presetSelect) return;
            const current = presetSelect.value;

            document.querySelectorAll('.yxe-preset-btn').forEach(btn => {
                const isActive = btn.dataset.preset === current;
                btn.classList.toggle('active', isActive);
            });
        }

        // Add click listeners to button group
        document.querySelectorAll('.yxe-preset-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault(); // Prevent any form submission

                const preset = btn.dataset.preset;
                if (presetSelect) {
                    presetSelect.value = preset;
                    // Trigger change event to run existing logic
                    const ev = new Event('change');
                    presetSelect.dispatchEvent(ev);
                }
                syncPresetButtons();
            });
        });

        // Ensure buttons reflect initial state
        syncPresetButtons();

        // Listen for changes on the select to update buttons (e.g. when set to 'custom')
        if (presetSelect) {
            presetSelect.addEventListener('change', syncPresetButtons);
        }

        function setDateRange(start, end) {
            startDateInput.value = start;
            endDateInput.value = end;
            updateCharts();
        }

        function formatDate(date) {
            return date.toISOString().split('T')[0];
        }

        if (presetSelect) {
            presetSelect.addEventListener('change', function () {
                const val = this.value;
                const today = new Date();
                let start = '';
                let end = formatDate(today);

                if (val === 'all_time') {
                    start = '';
                    end = '';
                } else if (val === 'custom') {
                    return; // Do nothing
                } else {
                    const d = new Date();
                    if (val === '7days') {
                        d.setDate(d.getDate() - 7);
                        start = formatDate(d);
                    } else if (val === '14days') {
                        d.setDate(d.getDate() - 14);
                        start = formatDate(d);
                    } else if (val === '30days') {
                        d.setDate(d.getDate() - 30);
                        start = formatDate(d);
                    } else if (val === '90days') {
                        d.setDate(d.getDate() - 90);
                        start = formatDate(d);
                    } else if (val === 'this_year') {
                        start = new Date(today.getFullYear(), 0, 1).toISOString().split('T')[0];
                    } else if (val === 'last_year') {
                        start = new Date(today.getFullYear() - 1, 0, 1).toISOString().split('T')[0];
                        end = new Date(today.getFullYear() - 1, 11, 31).toISOString().split('T')[0];
                    }
                }

                setDateRange(start, end);
            });
        }

        if (startDateInput && endDateInput) {
            startDateInput.addEventListener('change', () => {
                if (presetSelect) presetSelect.value = 'custom';
                updateCharts();
            });
            endDateInput.addEventListener('change', () => {
                if (presetSelect) presetSelect.value = 'custom';
                updateCharts();
            });
        }

        if (resetBtn) {
            // Function to toggle reset button visibility on mobile
            function updateResetButtonVisibility() {
                const isMobile = window.innerWidth <= 768;
                const hasPresetFilter = presetSelect && presetSelect.value !== 'all_time' && presetSelect.value !== '';
                const hasCustomDates = (startDateInput && startDateInput.value) || (endDateInput && endDateInput.value);
                const isFiltered = hasPresetFilter || hasCustomDates;

                if (isMobile) {
                    resetBtn.style.display = isFiltered ? 'flex' : 'none';
                } else {
                    resetBtn.style.display = 'flex'; // Always show on desktop
                }
            }

            // Update on page load
            updateResetButtonVisibility();

            // Update on window resize
            window.addEventListener('resize', updateResetButtonVisibility);

            // Update when filters change
            if (presetSelect) {
                presetSelect.addEventListener('change', updateResetButtonVisibility);
            }
            if (startDateInput) {
                startDateInput.addEventListener('change', updateResetButtonVisibility);
            }
            if (endDateInput) {
                endDateInput.addEventListener('change', updateResetButtonVisibility);
            }

            resetBtn.addEventListener('click', () => {
                startDateInput.value = '';
                endDateInput.value = '';
                if (presetSelect) presetSelect.value = 'all_time';
                updateResetButtonVisibility(); // Hide after reset on mobile
                updateCharts();
            });
        }



        // Goal Persistence (Moved from updatePerformanceCard to prevent duplicate listeners)
        const goalInput = document.getElementById('yxeGoalInput');
        const valueInput = document.getElementById('yxeValueInput');

        if (goalInput && valueInput) {
            // Ensure inputs have default values if empty
            if (!goalInput.value || goalInput.value === '') {
                goalInput.value = '100';
            }
            if (!valueInput.value || valueInput.value === '') {
                valueInput.value = '50';
            }

            // Load saved settings from localStorage (only if valid)
            const savedGoal = localStorage.getItem('yxeGoal');
            const savedValue = localStorage.getItem('yxeValue');

            if (savedGoal && savedGoal !== '' && !isNaN(parseInt(savedGoal))) {
                goalInput.value = savedGoal;
            }
            if (savedValue && savedValue !== '' && !isNaN(parseInt(savedValue))) {
                valueInput.value = savedValue;
            }

            // Save on input (immediate update)
            goalInput.addEventListener('input', () => {
                console.log('Goal input changed:', goalInput.value);
                if (goalInput.value && goalInput.value !== '') {
                    localStorage.setItem('yxeGoal', goalInput.value);
                }
                updateCharts();
            });
            valueInput.addEventListener('input', () => {
                console.log('Value input changed:', valueInput.value);
                if (valueInput.value && valueInput.value !== '') {
                    localStorage.setItem('yxeValue', valueInput.value);
                }
                updateCharts();
            });
        }
        // The original startDateInput and endDateInput declarations are now part of the Date Filter Logic section.
        const cloudCanvas = document.getElementById('yxeWordCloud');

        // Initialize Dates
        if (leads.length > 0) {
            // Sort leads by date
            leads.sort((a, b) => new Date(a.date) - new Date(b.date));
        }

        function processLeads(filteredLeads) {
            const stats = {
                monthly: {},
                wordCounts: {},
                trafficSources: {},
                trafficTypes: {},
                deviceTypes: {},
                websiteEvents: {},
                dayOfWeek: { 'Sun': 0, 'Mon': 0, 'Tue': 0, 'Wed': 0, 'Thu': 0, 'Fri': 0, 'Sat': 0 }
            };

            const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

            filteredLeads.forEach(lead => {
                // Monthly Stats
                const date = new Date(lead.date);
                const month = lead.date.substring(0, 7); // YYYY-MM

                if (!stats.monthly[month]) stats.monthly[month] = { organic: 0, paid: 0, direct: 0 };
                if (lead.type === 'organic') stats.monthly[month].organic++;
                else if (lead.type === 'paid') stats.monthly[month].paid++;
                else if (lead.type === 'direct') stats.monthly[month].direct++;

                // Word Cloud
                if (lead.search_term) {
                    if (!stats.wordCounts[lead.search_term]) stats.wordCounts[lead.search_term] = 0;
                    stats.wordCounts[lead.search_term]++;
                }

                // Traffic Sources
                if (lead.referrer) {
                    if (!stats.trafficSources[lead.referrer]) stats.trafficSources[lead.referrer] = 0;
                    stats.trafficSources[lead.referrer]++;
                }

                // Traffic Types
                if (lead.traffic_type) {
                    const type = lead.traffic_type.toLowerCase();
                    if (!stats.trafficTypes[type]) stats.trafficTypes[type] = 0;
                    stats.trafficTypes[type]++;
                }

                // Device Types
                if (lead.device_type) {
                    const device = lead.device_type; // Keep case? Usually Title Case in sheet
                    if (!stats.deviceTypes[device]) stats.deviceTypes[device] = 0;
                    stats.deviceTypes[device]++;
                }

                // Website Events
                if (lead.website_event) {
                    const event = lead.website_event;
                    if (!stats.websiteEvents[event]) stats.websiteEvents[event] = 0;
                    stats.websiteEvents[event]++;
                }

                // Day of Week
                // Note: getDay() returns 0 for Sunday
                // We need to be careful with timezone, but assuming YYYY-MM-DD is local enough for this purpose
                // To avoid timezone issues with pure dates, append T12:00:00
                const dayIndex = new Date(lead.date + 'T12:00:00').getDay();
                stats.dayOfWeek[days[dayIndex]]++;
            });

            return stats;
        }

        function updateSmartInsights(data, compareStart, compareEnd, leads) {
            const container = document.getElementById('yxeSmartInsights');
            if (!container) return;
            container.innerHTML = ''; // Clear

            const hasComparison = !!(compareStart && compareEnd && leads);
            let prevLeads = [];
            if (hasComparison) {
                prevLeads = leads.filter(l => l.date >= compareStart && l.date <= compareEnd);
            }

            const getTrendHtml = (currentVal, prevVal, currentCount, prevCount) => {
                if (!hasComparison) return '';

                if (currentVal === prevVal) {
                    // Same item, show % change
                    if (prevCount === 0) return '<div style="font-size: 0.85em; color: #10B981; margin-top: 4px; font-weight: 500;">New!</div>';

                    const diff = currentCount - prevCount;
                    const percent = Math.round((diff / prevCount) * 100);
                    const isUp = diff >= 0;
                    const color = isUp ? '#10B981' : '#EF4444'; // Green / Red
                    const icon = isUp ? '📈' : '📉';
                    const text = isUp ? 'Up' : 'Down';

                    return `<div style="font-size: 0.85em; color: ${color}; margin-top: 4px; font-weight: 500;">
                        ${icon} ${text} ${Math.abs(percent)}% <span style="color: #999; font-weight: 400;">vs previous</span>
                    </div>`;
                } else {
                    // Different item, show previous
                    return `<div style="font-size: 0.85em; color: #666; margin-top: 4px;">
                        <span style="color: #999;">Previously:</span> <strong>${prevVal}</strong> (${prevCount})
                    </div>`;
                }
            };

            const createCard = (icon, title, value, subtext, color, trendHtml = '') => {
                const div = document.createElement('div');
                div.className = 'yxe-card';
                div.style.borderLeft = `4px solid ${color}`;
                div.style.display = 'flex';
                div.style.flexDirection = 'column';

                div.innerHTML = `
                    <div>
                        <div style="display: flex; align-items: center; margin-bottom: 10px;">
                            <span style="font-size: 1.5em; margin-right: 10px;">${icon}</span>
                            <h3 style="margin: 0; font-size: 1em; color: #666;">${title}</h3>
                        </div>
                        <div style="font-size: 1.4em; font-weight: bold; color: #333;">${value}</div>
                        ${trendHtml}
                        <div style="font-size: 0.8em; color: #888; margin-top: 8px;">${subtext}</div>
                    </div>
                `;
                return div;
            };

            // 1. Top Channel
            let topSource = 'N/A';
            let topSourceCount = 0;
            Object.entries(data.trafficSources).forEach(([source, count]) => {
                if (count > topSourceCount) {
                    topSource = source;
                    topSourceCount = count;
                }
            });

            let sourceTrend = '';
            if (hasComparison) {
                const prevSources = {};
                prevLeads.forEach(l => {
                    const s = l.source || 'Direct';
                    prevSources[s] = (prevSources[s] || 0) + 1;
                });
                let prevTopSource = 'N/A';
                let prevTopSourceCount = 0;
                Object.entries(prevSources).forEach(([s, c]) => {
                    if (c > prevTopSourceCount) {
                        prevTopSource = s;
                        prevTopSourceCount = c;
                    }
                });
                sourceTrend = getTrendHtml(topSource, prevTopSource, topSourceCount, prevTopSourceCount);
            }

            if (topSource !== 'N/A') {
                container.appendChild(createCard('🏆', 'Top Channel', topSource, `${topSourceCount} leads generated`, '#4BC0C0', sourceTrend));
            }

            // 2. Busiest Day
            let topDay = 'N/A';
            let topDayCount = 0;
            Object.entries(data.dayOfWeek).forEach(([day, count]) => {
                if (count > topDayCount) {
                    topDay = day;
                    topDayCount = count;
                }
            });

            let dayTrend = '';
            if (hasComparison) {
                const prevDays = {};
                prevLeads.forEach(l => {
                    const d = new Date(l.date).toLocaleDateString('en-US', { weekday: 'short' });
                    prevDays[d] = (prevDays[d] || 0) + 1;
                });
                let prevTopDay = 'N/A';
                let prevTopDayCount = 0;
                Object.entries(prevDays).forEach(([d, c]) => {
                    if (c > prevTopDayCount) {
                        prevTopDay = d;
                        prevTopDayCount = c;
                    }
                });
                dayTrend = getTrendHtml(topDay, prevTopDay, topDayCount, prevTopDayCount);
            }

            if (topDay !== 'N/A') {
                container.appendChild(createCard('📅', 'Busiest Day', topDay, `${topDayCount} leads on average`, '#FFCE56', dayTrend));
            }

            // 3. Top Search Terms
            const sortedTerms = Object.entries(data.wordCounts)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 3);

            if (sortedTerms.length > 0) {
                let termsHtml = '<div style="font-size: 0.9em; color: #333;">';
                sortedTerms.forEach(([term, count], index) => {
                    termsHtml += `<div style="margin-bottom: 4px;">${index + 1}. <strong>${term}</strong> (${count})</div>`;
                });
                termsHtml += '</div>';

                let termComparison = '';
                if (hasComparison) {
                    const prevTerms = {};
                    prevLeads.forEach(l => {
                        if (l.search_term) {
                            prevTerms[l.search_term] = (prevTerms[l.search_term] || 0) + 1;
                        }
                    });
                    const prevSorted = Object.entries(prevTerms).sort((a, b) => b[1] - a[1]);
                    if (prevSorted.length > 0) {
                        // For terms, just show previous top simply at bottom, no complex trend logic for list
                        termComparison = `<div style="font-size: 0.75em; color: #999; margin-top: 8px; padding-top: 4px; border-top: 1px dashed #eee;">Prev Top: <strong>${prevSorted[0][0]}</strong> (${prevSorted[0][1]})</div>`;
                    }
                }

                const div = document.createElement('div');
                div.className = 'yxe-card';
                div.style.borderLeft = `4px solid #36A2EB`;
                div.style.display = 'flex';
                div.style.flexDirection = 'column';

                div.innerHTML = `
                    <div>
                        <div style="display: flex; align-items: center; margin-bottom: 10px;">
                            <span style="font-size: 1.5em; margin-right: 10px;">🔍</span>
                            <h3 style="margin: 0; font-size: 1em; color: #666;">Top Search Terms</h3>
                        </div>
                        ${termsHtml}
                        ${termComparison}
                    </div>
                `;
                container.appendChild(div);
            }
        }

        function updateKeywordInsights(data, start, end, compareStart, compareEnd, leads) {
            const container = document.getElementById('yxeKeywordInsights');
            if (!container) return;
            container.innerHTML = ''; // Clear

            if (!leads || !Array.isArray(leads)) {
                console.warn('No leads data available for Keyword Insights');
                return;
            }

            const hasComparison = !!(compareStart && compareEnd && leads);
            let prevLeads = [];
            if (hasComparison) {
                prevLeads = leads.filter(l => l.date >= compareStart && l.date <= compareEnd);
            }

            // 1. Aggregate Current Data
            const currentKeywords = {};
            const currentLandingPages = {}; // keyword -> { page: count }

            // Filter leads for current period manually since 'data' is already aggregated
            // We need raw leads to get landing page info per keyword
            const currentLeads = leads.filter(l => {
                // If start/end are empty, include all (or handle as needed)
                if (!start && !end) return true;

                const d = new Date(l.date);
                const s = start ? new Date(start) : null;
                const e = end ? new Date(end) : null;

                return (!s || d >= s) && (!e || d <= e);
            });

            currentLeads.forEach(l => {
                if (l.search_term) {
                    const term = l.search_term.toLowerCase();
                    currentKeywords[term] = (currentKeywords[term] || 0) + 1;

                    if (!currentLandingPages[term]) currentLandingPages[term] = {};
                    const page = l.landing_page || '/';
                    currentLandingPages[term][page] = (currentLandingPages[term][page] || 0) + 1;
                }
            });

            // 2. Aggregate Previous Data
            const prevKeywords = {};
            if (hasComparison) {
                prevLeads.forEach(l => {
                    if (l.search_term) {
                        const term = l.search_term.toLowerCase();
                        prevKeywords[term] = (prevKeywords[term] || 0) + 1;
                    }
                });
            }

            // 3. Build Table Data
            let tableData = Object.entries(currentKeywords).map(([term, count]) => {
                const prevCount = prevKeywords[term] || 0;
                const diff = count - prevCount;
                const percent = prevCount > 0 ? Math.round((diff / prevCount) * 100) : 100;

                // Find top landing page
                let topPage = '-';
                let topPageCount = 0;
                if (currentLandingPages[term]) {
                    Object.entries(currentLandingPages[term]).forEach(([p, c]) => {
                        if (c > topPageCount) {
                            topPage = p === '/' ? 'Home' : p;
                            topPageCount = c;
                        }
                    });
                }

                return {
                    term,
                    count,
                    prevCount,
                    diff,
                    percent,
                    topPage
                };
            });

            // Sort by count descending
            tableData.sort((a, b) => b.count - a.count);

            // Take top 10
            tableData = tableData.slice(0, 10);

            if (tableData.length === 0) {
                container.innerHTML = '<div style="padding: 20px; text-align: center; color: #666;">No keyword data available for this period.</div>';
                return;
            }

            // 4. Render Table
            let rows = '';
            tableData.forEach(row => {
                let trendHtml = '<span style="color: #999;">-</span>';
                if (hasComparison) {
                    if (row.prevCount === 0) {
                        trendHtml = '<span style="color: #10B981; font-weight: 500;">New!</span>';
                    } else if (row.diff > 0) {
                        trendHtml = `<span style="color: #10B981;">↑ ${row.percent}%</span>`;
                    } else if (row.diff < 0) {
                        trendHtml = `<span style="color: #EF4444;">↓ ${Math.abs(row.percent)}%</span>`;
                    } else {
                        trendHtml = '<span style="color: #666;">=</span>';
                    }
                }

                rows += `
                    <tr style="border-bottom: 1px solid #eee;">
                        <td style="padding: 12px 15px; color: #333; font-weight: 500;">${row.term}</td>
                        <td style="padding: 12px 15px; color: #333;">${row.count}</td>
                        <td style="padding: 12px 15px;">${trendHtml}</td>
                        <td style="padding: 12px 15px; color: #666; font-size: 0.9em;">${row.topPage}</td>
                    </tr>
                `;
            });

            container.innerHTML = `
                <div style="padding: 20px;">
                    <h3 style="margin: 0 0 5px 0; color: #333; font-size: 1.2em;">Organic Keyword Movement</h3>
                    <p style="font-size: 0.9em; color: #697386; margin: 0 0 20px 0;">Track which keywords are driving your organic search traffic and how they're trending over time.</p>
                    <div style="overflow-x: auto;">
                        <table style="width: 100%; border-collapse: collapse; text-align: left;">
                            <thead>
                                <tr style="background-color: #f8f9fa; color: #666; font-size: 0.9em; text-transform: uppercase; letter-spacing: 0.5px;">
                                    <th style="padding: 12px 15px; font-weight: 600;">Keyword</th>
                                    <th style="padding: 12px 15px; font-weight: 600;">Leads</th>
                                    <th style="padding: 12px 15px; font-weight: 600;">Change</th>
                                    <th style="padding: 12px 15px; font-weight: 600;">Top Landing Page</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${rows}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        }
        // Comparison Elements
        const compareToggle = document.getElementById('yxeCompareToggle');
        const compareContainer = document.getElementById('yxeCompareContainer');
        const comparePreset = document.getElementById('yxeComparePreset');
        const compareCustomInputs = document.getElementById('yxeCompareCustomInputs');
        const compareStartInput = document.getElementById('yxeCompareStart');
        const compareEndInput = document.getElementById('yxeCompareEnd');

        // Toggle Compare UI
        // Helper Text Logic
        const compareHelper = document.getElementById('yxeCompareHelper');
        if (compareToggle) {
            compareToggle.addEventListener('change', () => {
                if (compareToggle.checked) {
                    if (compareHelper) compareHelper.style.display = 'block';
                } else {
                    if (compareHelper) compareHelper.style.display = 'none';
                }
                updateCharts();
            });
        }

        if (comparePreset) {
            comparePreset.addEventListener('change', () => {
                compareCustomInputs.style.display = comparePreset.value === 'custom' ? 'flex' : 'none';
                updateCharts();
            });
        }

        if (compareStartInput) compareStartInput.addEventListener('change', updateCharts);
        if (compareEndInput) compareEndInput.addEventListener('change', updateCharts);

        function updatePerformanceCard(data, allData, start, end, compareStart, compareEnd, compareLabel, leads) {
            console.log('updatePerformanceCard', { start, end, compareStart, compareEnd, compareLabel, leadsCount: leads ? leads.length : 'undefined' });

            const projectionEl = document.getElementById('yxeProjectionValue');
            const trendEl = document.getElementById('yxeTrendText');
            const currentActualEl = document.getElementById('yxeCurrentActual');
            const lastMonthActualEl = document.getElementById('yxeLastMonthActual');
            const trendCard = document.getElementById('yxeTrendAnalysis');

            // Labels
            const cardTitle = document.getElementById('yxeCardTitle');
            const metricLabel = document.getElementById('yxeMetricLabel');
            const actualLabel = document.getElementById('yxeActualLabel');
            const lastLabel = document.getElementById('yxeLastLabel');
            const progressBarContainer = document.getElementById('yxeProgressBarContainer');

            // Goal Elements
            const goalInput = document.getElementById('yxeGoalInput');
            const valueInput = document.getElementById('yxeValueInput');
            const goalPercentEl = document.getElementById('yxeGoalPercent');
            const goalBar = document.getElementById('yxeGoalBar');
            const revenueEl = document.getElementById('yxeProjectedRevenue');
            const goalSettingsSection = document.getElementById('yxeGoalSettingsSection');

            if (!projectionEl) return;

            if (!projectionEl) return;

            // Note: Goal inputs are handled in the main init block to avoid duplicate listeners
            // We just read the current values here for calculation

            const today = new Date();
            const currentMonthStart = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];

            // Determine Mode: Projection (This Month) vs Summary (Custom/Other)
            // Projection Mode if: No filter OR Start date is 1st of current month AND End date is empty or today
            // AND Comparison is NOT active (if user wants to compare this month to last year, show summary mode)
            let isProjectionMode = (!start && !end) || (start === currentMonthStart && (!end || end === today.toISOString().split('T')[0]));

            if (compareToggle && compareToggle.checked) {
                isProjectionMode = false; // Force summary mode if comparing
            }

            if (isProjectionMode) {
                // --- PROJECTION MODE ---
                cardTitle.textContent = 'Current Month Projection';
                metricLabel.textContent = 'leads projected';
                actualLabel.textContent = 'Current Month Actual';
                lastLabel.textContent = 'Last Month Actual';
                if (progressBarContainer) progressBarContainer.style.display = 'block';

                // Show Goal Settings section in Projection Mode
                if (goalSettingsSection) goalSettingsSection.style.display = 'block';

                const currentMonthKey = today.toISOString().substring(0, 7); // YYYY-MM
                const lastMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
                const lastMonthKey = lastMonthDate.toISOString().substring(0, 7);

                const currentMonthData = allData.monthly[currentMonthKey] || { organic: 0, paid: 0, direct: 0 };
                const lastMonthData = allData.monthly[lastMonthKey] || { organic: 0, paid: 0, direct: 0 };

                const currentTotal = currentMonthData.organic + currentMonthData.paid + currentMonthData.direct;
                const lastMonthTotal = lastMonthData.organic + lastMonthData.paid + lastMonthData.direct;

                currentActualEl.textContent = currentTotal;
                lastMonthActualEl.textContent = lastMonthTotal;

                const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
                const currentDay = today.getDate();

                let projectedTotal = currentTotal;
                if (currentDay < daysInMonth) {
                    const dailyAvg = currentTotal / currentDay;
                    projectedTotal = Math.round(currentTotal + (dailyAvg * (daysInMonth - currentDay)));
                }

                projectionEl.textContent = projectedTotal;

                // Goals
                const goal = parseInt(goalInput.value) || 100;
                const value = parseInt(valueInput.value) || 0;
                const revenue = projectedTotal * value;
                revenueEl.textContent = '$' + revenue.toLocaleString();

                const percentComplete = Math.min(Math.round((projectedTotal / goal) * 100), 100);
                console.log('Goal Progress Calculation:', { projectedTotal, goal, value, revenue, percentComplete });
                goalPercentEl.textContent = percentComplete + '%';
                goalBar.style.width = percentComplete + '%';

                // Trend
                if (lastMonthTotal > 0) {
                    const diff = projectedTotal - lastMonthTotal;
                    const percent = Math.round((diff / lastMonthTotal) * 100);
                    updateTrendUI(diff, percent, 'vs Last Month');
                } else {
                    resetTrendUI('No data for last month');
                }

            } else {
                // --- SUMMARY MODE ---
                cardTitle.textContent = 'Period Performance';
                metricLabel.textContent = 'leads in period';
                actualLabel.textContent = 'Total Leads';
                lastLabel.textContent = compareLabel || 'Previous Period';
                if (progressBarContainer) progressBarContainer.style.display = 'block'; // Keep visible

                // Hide Goal Settings section in Summary Mode (filters are active)
                if (goalSettingsSection) goalSettingsSection.style.display = 'none';

                // Calculate Total for Period
                // Use dayOfWeek sum as proxy for total filtered leads
                let totalLeads = Object.values(data.dayOfWeek).reduce((a, b) => a + b, 0);

                projectionEl.textContent = totalLeads;
                currentActualEl.textContent = totalLeads;

                // Revenue
                const value = parseInt(valueInput.value) || 0;
                const revenue = totalLeads * value;
                revenueEl.textContent = '$' + revenue.toLocaleString();

                // Goal Progress (added for Summary Mode)
                const goal = parseInt(goalInput.value) || 100;
                const percentComplete = goal > 0 ? Math.min(Math.round((totalLeads / goal) * 100), 100) : 0;
                console.log('Goal Progress Calculation (Summary):', { totalLeads, goal, goalInputValue: goalInput.value, value, revenue, percentComplete });
                if (goalPercentEl) goalPercentEl.textContent = percentComplete + '%';
                if (goalBar) goalBar.style.width = percentComplete + '%';

                // Previous Period Calculation
                let prevTotal = 0;
                let hasPrevData = false;

                if (compareStart && compareEnd) {
                    // Filter allData for previous period
                    if (leads) {
                        const prevLeads = leads.filter(lead => lead.date >= compareStart && lead.date <= compareEnd);
                        console.log('Comparison Filter:', { compareStart, compareEnd, found: prevLeads.length });
                        prevTotal = prevLeads.length;
                        hasPrevData = true;
                    } else {
                        console.warn('Leads array missing in updatePerformanceCard');
                    }
                } else if (start && end && !compareToggle.checked) {
                    // Default fallback if no explicit compare but range is set (auto prev period)
                    // Logic moved to updateCharts to pass explicit dates, but keep fallback here just in case
                    const startDate = new Date(start);
                    const endDate = new Date(end);
                    const duration = endDate - startDate;
                    const prevEndDt = new Date(startDate.getTime() - 86400000);
                    const prevStartDt = new Date(prevEndDt.getTime() - duration);
                    const pStart = prevStartDt.toISOString().split('T')[0];
                    const pEnd = prevEndDt.toISOString().split('T')[0];

                    const prevLeads = leads.filter(lead => lead.date >= pStart && lead.date <= pEnd);
                    prevTotal = prevLeads.length;
                    hasPrevData = true;
                }

                if (hasPrevData) {
                    lastMonthActualEl.textContent = prevTotal;
                    if (prevTotal > 0) {
                        const diff = totalLeads - prevTotal;
                        const percent = Math.round((diff / prevTotal) * 100);
                        updateTrendUI(diff, percent, compareLabel ? 'vs ' + compareLabel : 'vs Previous Period');
                    } else {
                        resetTrendUI('No data for comparison');
                    }
                } else {
                    lastMonthActualEl.textContent = '-';
                    resetTrendUI('No comparison data');
                }
            }

            function updateTrendUI(diff, percent, suffix) {
                // Always keep Brand Gradient
                trendCard.style.background = 'linear-gradient(135deg, #2C3E50 0%, #4A90E2 100%)';
                trendCard.style.color = 'white';

                // Ensure title is brand green
                const title = document.getElementById('yxeCardTitle');
                if (title) title.style.color = '#C4D600';

                if (diff >= 0) {
                    // Positive Trend: Green Text for indicator
                    trendEl.innerHTML = `📈 <span style="color: #C4D600;">Trending UP ${percent}%</span> ${suffix}`;
                } else {
                    // Negative Trend: Light Red/Pink Text for indicator (readable on dark bg)
                    trendEl.innerHTML = `📉 <span style="color: #FF8A80;">Trending DOWN ${Math.abs(percent)}%</span> ${suffix}`;
                }
            }

            function resetTrendUI(msg) {
                trendEl.textContent = msg;
                trendCard.style.background = 'linear-gradient(135deg, #2C3E50 0%, #4A90E2 100%)';
                trendCard.style.color = 'white';
                const title = document.getElementById('yxeCardTitle');
                if (title) title.style.color = '#C4D600';
                goalInput.style.color = 'white';
                goalInput.style.borderBottom = '1px solid rgba(255, 255, 255, 0.5)';
                valueInput.style.color = 'white';
                valueInput.style.borderBottom = '1px solid rgba(255, 255, 255, 0.5)';
            }
        }

        function updateCharts() {
            try {
                const start = startDateInput.value;
                const end = endDateInput.value;

                // Determine Comparison Dates
                let compareStart = null;
                let compareEnd = null;
                let compareLabel = '';

                if (compareToggle && compareToggle.checked) {
                    // Default: Previous Period (Auto-calculated)
                    if (start && end) {
                        const startDate = new Date(start);
                        const endDate = new Date(end);

                        const duration = endDate - startDate; // ms
                        // Subtract duration + 1 day to get previous period end
                        const prevEndDt = new Date(startDate.getTime() - 86400000);
                        const prevStartDt = new Date(prevEndDt.getTime() - duration);

                        compareStart = prevStartDt.toISOString().split('T')[0];
                        compareEnd = prevEndDt.toISOString().split('T')[0];
                        compareLabel = `Prev Period (${formatDateShort(compareStart)} - ${formatDateShort(compareEnd)})`;
                    }
                }


                // Filter for charts
                const filteredLeads = leads.filter(lead => {
                    return (!start || lead.date >= start) && (!end || lead.date <= end);
                });

                // Process filtered data for charts
                const data = processLeads(filteredLeads);

                // Process Comparison Data
                let prevData = null;
                if (compareStart && compareEnd && leads) {
                    const prevLeads = leads.filter(lead => lead.date >= compareStart && lead.date <= compareEnd);
                    if (prevLeads.length > 0) {
                        prevData = processLeads(prevLeads);
                    }
                }

                // Process ALL data for projections (independent of filter)
                const allData = processLeads(leads);

                // Update Performance Card
                try {
                    updatePerformanceCard(data, allData, start, end, compareStart, compareEnd, compareLabel, leads);
                } catch (e) { console.error('Error rendering Performance Card:', e); }

                try {
                    updateSmartInsights(data, compareStart, compareEnd, leads);
                } catch (e) { console.error('Error rendering Smart Insights:', e); }

                try {
                    updateKeywordInsights(data, start, end, compareStart, compareEnd, leads); // New Keyword Insights
                } catch (e) { console.error('Error rendering Keyword Insights:', e); }

                // 1. Monthly Chart
                try {
                    const labels = Object.keys(data.monthly).sort();
                    const organic = labels.map(m => data.monthly[m].organic);
                    const paid = labels.map(m => data.monthly[m].paid);
                    const direct = labels.map(m => data.monthly[m].direct || 0);

                    const ctx = document.getElementById('yxeLeadsChart').getContext('2d');
                    if (leadsChart) leadsChart.destroy();

                    leadsChart = new Chart(ctx, {
                        type: 'bar',
                        data: {
                            labels: labels,
                            datasets: [
                                { label: 'Organic', data: organic, backgroundColor: brandColors.primary },
                                { label: 'Paid', data: paid, backgroundColor: brandColors.accent },
                                { label: 'Direct', data: direct, backgroundColor: brandColors.secondary }
                            ]
                        },
                        options: {
                            responsive: true,
                            scales: { y: { beginAtZero: true } }
                        }
                    });
                } catch (e) {
                    console.error('Error rendering Leads Chart:', e);
                }

                // 2. Word Cloud
                try {
                    const entries = Object.entries(data.wordCounts);
                    if (entries.length > 0) {
                        // Find max count for normalization
                        const maxCount = Math.max(...entries.map(e => e[1]));
                        const minFontSize = 16;
                        const maxFontSize = 60;

                        const wordList = entries
                            .sort((a, b) => b[1] - a[1])
                            .slice(0, 50)
                            .map(([word, count]) => {
                                // Normalize size between min and max
                                let size = minFontSize;
                                if (maxCount > 1) {
                                    size = minFontSize + ((count / maxCount) * (maxFontSize - minFontSize));
                                }
                                return [word, size];
                            });

                        if (cloudCanvas) {
                            // Explicitly clear canvas to be safe
                            const ctx = cloudCanvas.getContext('2d');
                            ctx.clearRect(0, 0, cloudCanvas.width, cloudCanvas.height);

                            // Create Tooltip Element if it doesn't exist
                            let tooltip = document.getElementById('yxe-wc-tooltip');
                            if (!tooltip) {
                                tooltip = document.createElement('div');
                                tooltip.id = 'yxe-wc-tooltip';
                                tooltip.style.position = 'absolute';
                                tooltip.style.display = 'none';
                                tooltip.style.background = 'rgba(0, 0, 0, 0.8)';
                                tooltip.style.color = '#fff';
                                tooltip.style.padding = '5px 10px';
                                tooltip.style.borderRadius = '4px';
                                tooltip.style.fontSize = '12px';
                                tooltip.style.pointerEvents = 'none';
                                tooltip.style.zIndex = '1000';
                                document.body.appendChild(tooltip);
                            }

                            WordCloud(cloudCanvas, {
                                list: wordList,
                                gridSize: 8,
                                weightFactor: function (size) {
                                    return size; // Size is already calculated
                                },
                                fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
                                color: function (word, weight) {
                                    const colors = ['#2c3e50', '#34495e', '#2980b9', '#8e44ad', '#27ae60', '#d35400', '#c0392b'];
                                    return colors[Math.floor(Math.random() * colors.length)];
                                },
                                rotateRatio: 0,
                                backgroundColor: 'transparent',
                                shape: 'square',
                                drawOutOfBound: false,
                                hover: function (item, dimension, event) {
                                    if (item) {
                                        const word = item[0];
                                        // Find original count
                                        const originalCount = data.wordCounts[word];
                                        tooltip.innerText = `${word}: ${originalCount}`;
                                        tooltip.style.top = (event.pageY + 10) + 'px';
                                        tooltip.style.left = (event.pageX + 10) + 'px';
                                        tooltip.style.display = 'block';
                                        cloudCanvas.style.cursor = 'pointer';
                                    } else {
                                        tooltip.style.display = 'none';
                                        cloudCanvas.style.cursor = 'default';
                                    }
                                }
                            });
                        }
                    } else {
                        // Clear if no data
                        if (cloudCanvas) {
                            const ctx = cloudCanvas.getContext('2d');
                            ctx.clearRect(0, 0, cloudCanvas.width, cloudCanvas.height);
                        }
                    }
                } catch (e) {
                    console.error('Error rendering Word Cloud:', e);
                }

                // Helper to merge keys for comparison
                function getMergedKeys(obj1, obj2) {
                    const keys = new Set([...Object.keys(obj1 || {}), ...Object.keys(obj2 || {})]);
                    return Array.from(keys);
                }

                // 3. Traffic Sources
                try {
                    const trafficCtx = document.getElementById('yxeTrafficSourceChart');
                    if (trafficCtx) {
                        if (trafficChart) trafficChart.destroy();

                        if (prevData) {
                            // Comparison Mode (Bar Chart)
                            const allLabels = getMergedKeys(data.trafficSources, prevData.trafficSources)
                                .sort((a, b) => (data.trafficSources[b] || 0) - (data.trafficSources[a] || 0))
                                .slice(0, 10);

                            const currentData = allLabels.map(l => data.trafficSources[l] || 0);
                            const previousData = allLabels.map(l => prevData.trafficSources[l] || 0);

                            trafficChart = new Chart(trafficCtx, {
                                type: 'bar',
                                data: {
                                    labels: allLabels,
                                    datasets: [
                                        { label: 'Current', data: currentData, backgroundColor: '#36A2EB' },
                                        { label: 'Previous', data: previousData, backgroundColor: '#FF6384' }
                                    ]
                                },
                                options: {
                                    responsive: true,
                                    plugins: {
                                        legend: { position: 'bottom' },
                                        title: { display: true, text: 'Traffic Sources Comparison' }
                                    },
                                    scales: { y: { beginAtZero: true } }
                                }
                            });
                        } else {
                            // Standard Mode (Doughnut)
                            const trafficLabels = Object.keys(data.trafficSources).sort((a, b) => data.trafficSources[b] - data.trafficSources[a]).slice(0, 10);
                            const trafficData = trafficLabels.map(l => data.trafficSources[l]);

                            trafficChart = new Chart(trafficCtx, {
                                type: 'doughnut',
                                data: {
                                    labels: trafficLabels,
                                    datasets: [{
                                        label: 'Traffic Sources',
                                        data: trafficData,
                                        backgroundColor: [brandColors.primary, brandColors.secondary, brandColors.accent, '#FFCE56', '#9966FF'],
                                        hoverOffset: 4
                                    }]
                                },
                                options: {
                                    responsive: true,
                                    plugins: {
                                        legend: { position: 'bottom' },
                                        title: { display: true, text: 'Top Traffic Sources' }
                                    }
                                }
                            });
                        }
                    }
                } catch (e) {
                    console.error('Error rendering Traffic Chart:', e);
                }

                // 4. Traffic Types
                try {
                    const typeCtx = document.getElementById('yxeTrafficTypeChart');
                    let typeChart = Chart.getChart(typeCtx);

                    if (typeCtx) {
                        if (typeChart) typeChart.destroy();

                        if (prevData) {
                            // Comparison Mode (Bar Chart)
                            const allLabels = getMergedKeys(data.trafficTypes, prevData.trafficTypes)
                                .sort((a, b) => (data.trafficTypes[b] || 0) - (data.trafficTypes[a] || 0));

                            const formattedLabels = allLabels.map(str => str.charAt(0).toUpperCase() + str.slice(1));
                            const currentData = allLabels.map(l => data.trafficTypes[l] || 0);
                            const previousData = allLabels.map(l => prevData.trafficTypes[l] || 0);

                            typeChart = new Chart(typeCtx, {
                                type: 'bar',
                                data: {
                                    labels: formattedLabels,
                                    datasets: [
                                        { label: 'Current', data: currentData, backgroundColor: '#36A2EB' },
                                        { label: 'Previous', data: previousData, backgroundColor: '#FF6384' }
                                    ]
                                },
                                options: {
                                    responsive: true,
                                    plugins: {
                                        legend: { position: 'bottom' },
                                        title: { display: true, text: 'Traffic Types Comparison' }
                                    },
                                    scales: { y: { beginAtZero: true } }
                                }
                            });
                        } else {
                            // Standard Mode
                            const typeLabels = Object.keys(data.trafficTypes).sort((a, b) => data.trafficTypes[b] - data.trafficTypes[a]);
                            const typeData = typeLabels.map(l => data.trafficTypes[l]);
                            const formattedLabels = typeLabels.map(str => str.charAt(0).toUpperCase() + str.slice(1));

                            typeChart = new Chart(typeCtx, {
                                type: 'doughnut',
                                data: {
                                    labels: formattedLabels,
                                    datasets: [{
                                        data: typeData,
                                        backgroundColor: [
                                            '#4BC0C0', '#FF6384', '#FFCE56', '#36A2EB', '#9966FF', '#FF9F40'
                                        ]
                                    }]
                                },
                                options: {
                                    responsive: true,
                                    plugins: {
                                        legend: { position: 'bottom' },
                                        title: { display: true, text: 'Traffic Types' }
                                    }
                                }
                            });
                        }
                    }
                } catch (e) {
                    console.error('Error rendering Traffic Type Chart:', e);
                }

                // 5. Device Types (New)
                try {
                    const deviceCtx = document.getElementById('yxeDeviceTypeChart');
                    let deviceChart = Chart.getChart(deviceCtx);

                    if (deviceCtx) {
                        if (deviceChart) deviceChart.destroy();

                        if (prevData) {
                            // Comparison Mode (Bar Chart)
                            const allLabels = getMergedKeys(data.deviceTypes, prevData.deviceTypes)
                                .sort((a, b) => (data.deviceTypes[b] || 0) - (data.deviceTypes[a] || 0));

                            const currentData = allLabels.map(l => data.deviceTypes[l] || 0);
                            const previousData = allLabels.map(l => prevData.deviceTypes[l] || 0);

                            deviceChart = new Chart(deviceCtx, {
                                type: 'bar',
                                data: {
                                    labels: allLabels,
                                    datasets: [
                                        { label: 'Current', data: currentData, backgroundColor: '#36A2EB' },
                                        { label: 'Previous', data: previousData, backgroundColor: '#FF6384' }
                                    ]
                                },
                                options: {
                                    responsive: true,
                                    plugins: {
                                        legend: { position: 'bottom' },
                                        title: { display: true, text: 'Device Types Comparison' }
                                    },
                                    scales: { y: { beginAtZero: true } }
                                }
                            });
                        } else {
                            // Standard Mode
                            const deviceLabels = Object.keys(data.deviceTypes).sort((a, b) => data.deviceTypes[b] - data.deviceTypes[a]);
                            const deviceData = deviceLabels.map(l => data.deviceTypes[l]);

                            deviceChart = new Chart(deviceCtx, {
                                type: 'doughnut',
                                data: {
                                    labels: deviceLabels,
                                    datasets: [{
                                        label: 'Device Types',
                                        data: deviceData,
                                        backgroundColor: [brandColors.primary, brandColors.secondary, brandColors.accent],
                                        hoverOffset: 4
                                    }]
                                },
                                options: {
                                    responsive: true,
                                    plugins: {
                                        legend: { position: 'bottom' },
                                        title: { display: true, text: 'Device Types' }
                                    }
                                }
                            });
                        }
                    }
                } catch (e) {
                    console.error('Error rendering Device Type Chart:', e);
                }

                // 6. Website Events (New - Horizontal Bar)
                try {
                    const eventCtx = document.getElementById('yxeWebsiteEventChart');
                    let eventChart = Chart.getChart(eventCtx);

                    if (eventCtx) {
                        if (eventChart) eventChart.destroy();

                        if (prevData) {
                            // Comparison Mode
                            const allLabels = getMergedKeys(data.websiteEvents, prevData.websiteEvents)
                                .sort((a, b) => (data.websiteEvents[b] || 0) - (data.websiteEvents[a] || 0))
                                .slice(0, 15);

                            const currentData = allLabels.map(l => data.websiteEvents[l] || 0);
                            const previousData = allLabels.map(l => prevData.websiteEvents[l] || 0);

                            eventChart = new Chart(eventCtx, {
                                type: 'bar',
                                data: {
                                    labels: allLabels,
                                    datasets: [
                                        { label: 'Current', data: currentData, backgroundColor: '#9966FF' },
                                        { label: 'Previous', data: previousData, backgroundColor: '#FF6384' }
                                    ]
                                },
                                options: {
                                    indexAxis: 'y', // Horizontal bar
                                    responsive: true,
                                    scales: { x: { beginAtZero: true } },
                                    plugins: {
                                        legend: { position: 'bottom' },
                                        title: { display: true, text: 'Website Events Comparison' }
                                    }
                                }
                            });
                        } else {
                            // Standard Mode
                            const eventLabels = Object.keys(data.websiteEvents).sort((a, b) => data.websiteEvents[b] - data.websiteEvents[a]).slice(0, 15);
                            const eventData = eventLabels.map(l => data.websiteEvents[l]);

                            eventChart = new Chart(eventCtx, {
                                type: 'bar',
                                data: {
                                    labels: eventLabels,
                                    datasets: [{
                                        label: 'Events',
                                        data: eventData,
                                        backgroundColor: '#9966FF'
                                    }]
                                },
                                options: {
                                    indexAxis: 'y', // Horizontal bar
                                    responsive: true,
                                    scales: { x: { beginAtZero: true } },
                                    plugins: {
                                        legend: { display: false },
                                        title: { display: true, text: 'Top Website Events' }
                                    }
                                }
                            });
                        }
                    }
                } catch (e) {
                    console.error('Error rendering Website Event Chart:', e);
                }

                // 7. Day of Week
                try {
                    const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
                    const dayData = dayLabels.map(d => data.dayOfWeek[d]);

                    const datasets = [{
                        label: 'Current',
                        data: dayData,
                        backgroundColor: '#36A2EB'
                    }];

                    if (prevData) {
                        const prevDayData = dayLabels.map(d => prevData.dayOfWeek[d]);
                        datasets.push({
                            label: 'Previous',
                            data: prevDayData,
                            backgroundColor: '#FF6384'
                        });
                    }

                    const dayCtx = document.getElementById('yxeDayOfWeekChart');
                    if (dayCtx) {
                        if (dayChart) dayChart.destroy();
                        dayChart = new Chart(dayCtx, {
                            type: 'bar',
                            data: {
                                labels: dayLabels,
                                datasets: datasets
                            },
                            options: {
                                responsive: true,
                                scales: { y: { beginAtZero: true } },
                                plugins: {
                                    title: { display: true, text: 'Leads by Day of Week' }
                                }
                            }
                        });
                    }
                } catch (e) {
                    console.error('Error rendering Day of Week Chart:', e);
                }

                // ==========================================
                // Agent B: Advanced Lead Insights Charts (Refined)
                // ==========================================

                // Helper: Clean Labels
                function cleanLabel(str) {
                    if (!str) return '';

                    // 1. Normalize Sources (Case-insensitive check, return fixed string)
                    let sLower = str.toLowerCase();
                    if (sLower.includes('facebook')) return 'Facebook';
                    if (sLower.includes('instagram')) return 'Instagram';
                    if (sLower.includes('google')) return 'Google';
                    if (sLower.includes('bing')) return 'Bing';
                    if (sLower.includes('yahoo')) return 'Yahoo';
                    if (sLower.includes('direct')) return 'Direct';
                    if (sLower.includes('t.co') || sLower.includes('twitter')) return 'Twitter';

                    // 2. Clean Event Names
                    // Remove specific suffixes first (Case-insensitive)
                    let s = str.replace(/ - (Body|Header|Footer) Button/gi, '')
                        .replace(/ - Button/gi, '');

                    // Replace specific prefixes
                    s = s.replace(/Booking_click/gi, 'Booking:')
                        .replace(/Contact_click/gi, 'Contact:')
                        .replace(/Phone_click/gi, 'Phone:')
                        .replace(/Email_click/gi, 'Email:')
                        .replace(/_/g, ' '); // Replace any remaining underscores with spaces

                    // Clean up any double spaces or trailing/leading whitespace
                    s = s.replace(/\s+/g, ' ').trim();

                    // Capitalize words
                    return s.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
                }

                // 8. Chart 1: High-Intent Events (Current vs Prev)
                try {
                    const keywordCtx = document.getElementById('yxeKeywordChart');
                    if (keywordCtx) {
                        const highIntent = getHighIntentEvents(filteredLeads);
                        const eventCounts = groupByField(highIntent, 'website_event');

                        // Sort by count descending and take top 5
                        const sortedEvents = Object.entries(eventCounts)
                            .sort((a, b) => b[1] - a[1])
                            .slice(0, 5);

                        const labels = sortedEvents.map(e => e[0]);
                        const currentData = sortedEvents.map(e => e[1]);

                        let datasets = [{ label: 'Current', data: currentData, backgroundColor: brandColors.accent }];

                        if (compareStart && compareEnd) {
                            const prevRawLeads = leads.filter(l => l.date >= compareStart && l.date <= compareEnd);
                            const prevHighIntentRaw = getHighIntentEvents(prevRawLeads);
                            const prevEventCounts = groupByField(prevHighIntentRaw, 'website_event');
                            // Map previous data to the SAME labels as current top 5
                            const previousData = labels.map(l => prevEventCounts[l] || 0);
                            datasets.push({ label: 'Previous', data: previousData, backgroundColor: brandColors.comparison });
                        }

                        if (window.yxeKeywordChartInstance) window.yxeKeywordChartInstance.destroy();
                        window.yxeKeywordChartInstance = new Chart(keywordCtx, {
                            type: 'bar',
                            data: {
                                labels: labels.map(l => cleanLabel(l)),
                                datasets: datasets
                            },
                            options: {
                                responsive: true,
                                scales: { y: { beginAtZero: true } },
                                plugins: { title: { display: true, text: 'High-Intent Events by Type (Top 5)' } }
                            }
                        });
                    }
                } catch (e) { console.error('Error rendering Events Chart:', e); }

                // 9. Chart 2: High-Intent by Source
                try {
                    const lpCtx = document.getElementById('yxeLandingPageChart');
                    if (lpCtx) {
                        const highIntent = getHighIntentEvents(filteredLeads);
                        const sourceCounts = groupByField(highIntent, 'source');
                        // Filter invalid
                        delete sourceCounts['Unknown'];
                        delete sourceCounts['undefined'];
                        delete sourceCounts[''];

                        const sortedSources = Object.entries(sourceCounts).sort((a, b) => b[1] - a[1]).slice(0, 8);
                        const labels = sortedSources.map(s => cleanLabel(s[0]));
                        const values = sortedSources.map(s => s[1]);

                        if (window.yxeLandingPageChartInstance) window.yxeLandingPageChartInstance.destroy();
                        window.yxeLandingPageChartInstance = new Chart(lpCtx, {
                            type: 'bar',
                            data: {
                                labels: labels,
                                datasets: (function () {
                                    let ds = [{
                                        label: 'Current',
                                        data: values,
                                        backgroundColor: brandColors.primary
                                    }];

                                    if (compareStart && compareEnd) {
                                        const prevRawLeads = leads.filter(l => l.date >= compareStart && l.date <= compareEnd);
                                        const prevHighIntentRaw = getHighIntentEvents(prevRawLeads);
                                        const prevSourceCounts = groupByField(prevHighIntentRaw, 'source');

                                        // Map previous data to the SAME top 8 labels
                                        const prevValues = sortedSources.map(s => prevSourceCounts[s[0]] || 0);

                                        ds.push({
                                            label: 'Previous',
                                            data: prevValues,
                                            backgroundColor: brandColors.comparison
                                        });
                                    }
                                    return ds;
                                })()
                            },
                            options: {
                                indexAxis: 'y',
                                responsive: true,
                                plugins: { title: { display: true, text: 'High-Intent Events by Source' } }
                            }
                        });
                    }
                } catch (e) { console.error('Error rendering Source Chart:', e); }

                // 10. Chart 3: High-Intent by Traffic Type
                try {
                    const qualityCtx = document.getElementById('yxeQualityChart');
                    if (qualityCtx) {
                        const highIntent = getHighIntentEvents(filteredLeads);
                        const typeCounts = groupByField(highIntent, 'traffic_type');

                        const labels = Object.keys(typeCounts).map(l => cleanLabel(l));
                        const currentValues = Object.values(typeCounts);

                        let datasets = [{
                            label: 'Current',
                            data: currentValues,
                            backgroundColor: brandColors.secondary
                        }];

                        if (compareStart && compareEnd) {
                            const prevRawLeads = leads.filter(l => l.date >= compareStart && l.date <= compareEnd);
                            const prevHighIntentRaw = getHighIntentEvents(prevRawLeads);
                            const prevTypeCounts = groupByField(prevHighIntentRaw, 'traffic_type');

                            // Map previous data to the SAME labels as current
                            // Note: This might miss types that ONLY exist in previous period, but keeps chart clean
                            const previousValues = Object.keys(typeCounts).map(key => prevTypeCounts[key] || 0);

                            datasets.push({
                                label: 'Previous',
                                data: previousValues,
                                backgroundColor: brandColors.comparison
                            });
                        }

                        if (window.yxeQualityChartInstance) window.yxeQualityChartInstance.destroy();
                        window.yxeQualityChartInstance = new Chart(qualityCtx, {
                            type: 'bar',
                            data: {
                                labels: labels,
                                datasets: datasets
                            },
                            options: {
                                responsive: true,
                                plugins: { title: { display: true, text: 'High-Intent Events by Traffic Type' } }
                            }
                        });
                    }
                } catch (e) { console.error('Error rendering Traffic Type Chart:', e); }

                // 11. Chart 4: Conversions Trend (Mini Chart)
                try {
                    const deviceCtx = document.getElementById('yxeDeviceEventChart');
                    if (deviceCtx) {
                        const highIntent = getHighIntentEvents(filteredLeads);
                        // Group by date
                        const dateCounts = {};
                        highIntent.forEach(l => {
                            const d = l.date; // YYYY-MM-DD
                            dateCounts[d] = (dateCounts[d] || 0) + 1;
                        });

                        // Sort dates
                        const sortedDates = Object.keys(dateCounts).sort();
                        const values = sortedDates.map(d => dateCounts[d]);
                        const labels = sortedDates.map(d => formatDateShort(d));

                        if (window.yxeDeviceEventChartInstance) window.yxeDeviceEventChartInstance.destroy();
                        window.yxeDeviceEventChartInstance = new Chart(deviceCtx, {
                            type: 'line',
                            data: {
                                labels: labels,
                                datasets: (function () {
                                    let ds = [{
                                        label: 'Current',
                                        data: values,
                                        borderColor: brandColors.primary,
                                        tension: 0.4,
                                        fill: false
                                    }];

                                    if (compareStart && compareEnd) {
                                        const prevRawLeads = leads.filter(l => l.date >= compareStart && l.date <= compareEnd);
                                        const prevHighIntentRaw = getHighIntentEvents(prevRawLeads);
                                        const prevDateCounts = {};
                                        prevHighIntentRaw.forEach(l => {
                                            const d = l.date;
                                            prevDateCounts[d] = (prevDateCounts[d] || 0) + 1;
                                        });
                                        const prevSortedDates = Object.keys(prevDateCounts).sort();
                                        // Map by index to align Day 1 with Day 1
                                        const prevValues = prevSortedDates.map(d => prevDateCounts[d]);

                                        // If previous period has more days, we might lose tail. If fewer, we pad?
                                        // For simplicity, we just show what we have aligned to the left.

                                        ds.push({
                                            label: 'Previous',
                                            data: prevValues,
                                            borderColor: brandColors.comparison, // Comparison color
                                            tension: 0.4,
                                            fill: false,
                                            borderDash: [5, 5] // Dashed line for previous
                                        });
                                    }
                                    return ds;
                                })()
                            },
                            options: {
                                responsive: true,
                                maintainAspectRatio: false,
                                plugins: { title: { display: true, text: 'Daily High-Intent Events' }, legend: { display: false } },
                                scales: {
                                    x: { display: true, grid: { display: false } },
                                    y: {
                                        display: true,
                                        beginAtZero: true,
                                        ticks: { precision: 0 },
                                        title: { display: true, text: 'Event Count' }
                                    }
                                }
                            }
                        });
                    }
                } catch (e) { console.error('Error rendering Trend Chart:', e); }

                // 12. Summary Metrics Panel
                try {
                    const metricsPanel = document.getElementById('yxeSummaryMetrics');
                    if (metricsPanel) {
                        const hasComparison = !!(compareStart && compareEnd);

                        // Previous Period Data
                        let prevRawLeads = [];
                        if (hasComparison && leads) {
                            prevRawLeads = leads.filter(l => l.date >= compareStart && l.date <= compareEnd);
                        }

                        // 1. Total Leads
                        const totalLeads = filteredLeads.length;
                        const totalComparison = hasComparison ? comparePeriods(totalLeads, prevRawLeads.length) : { text: '', direction: 'neutral' };

                        // 2. Paid Traffic Leads
                        const paidLeads = filteredLeads.filter(l => (l.traffic_type || '').toLowerCase() === 'paid');
                        const prevPaidLeads = prevRawLeads.filter(l => (l.traffic_type || '').toLowerCase() === 'paid');
                        const paidComparison = hasComparison ? comparePeriods(paidLeads.length, prevPaidLeads.length) : { text: '', direction: 'neutral' };

                        // 3. Top Keyword (High Intent)
                        const topKw = getHighIntentTopKeyword(filteredLeads); // [term, count]
                        const topKwTerm = topKw ? topKw[0] : 'N/A';
                        const topKwCount = topKw ? topKw[1] : 0;

                        // Find same keyword in prev period
                        let prevKwCount = 0;
                        if (hasComparison && topKwTerm !== 'N/A') {
                            const prevHighIntent = getHighIntentEvents(prevRawLeads);
                            const prevKwCounts = groupByField(prevHighIntent, 'search_term');
                            prevKwCount = prevKwCounts[topKwTerm] || 0;
                        }
                        const kwComparison = hasComparison ? comparePeriods(topKwCount, prevKwCount) : { text: '', direction: 'neutral' };

                        // 4. Top Landing Page (High Intent)
                        const topLp = getHighIntentTopLandingPage(filteredLeads); // [url, count]
                        const topLpUrl = topLp ? topLp[0] : 'N/A';
                        const topLpCount = topLp ? topLp[1] : 0;

                        let prevLpCount = 0;
                        if (hasComparison && topLpUrl !== 'N/A') {
                            const prevHighIntent = getHighIntentEvents(prevRawLeads);
                            const prevLpCounts = groupByField(prevHighIntent, 'submitting_page');
                            prevLpCount = prevLpCounts[topLpUrl] || 0;
                        }
                        const lpComparison = hasComparison ? comparePeriods(topLpCount, prevLpCount) : { text: '', direction: 'neutral' };

                        const metricCardStyle = "background: #fff; padding: 15px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); text-align: center; display: flex; flex-direction: column; justify-content: center;";
                        const labelStyle = "font-size: 0.9em; color: #666; margin-bottom: 5px;";
                        const valueStyle = "font-size: 1.4em; font-weight: bold; color: #333;";
                        const trendStyle = (dir) => `font-size: 0.85em; color: ${dir === 'up' ? '#27ae60' : (dir === 'down' ? '#c0392b' : '#888')}; margin-top: 5px; display: ${hasComparison ? 'block' : 'none'};`;

                        metricsPanel.innerHTML = `
                            <div style="${metricCardStyle}">
                                <div style="${labelStyle}">Total Leads</div>
                                <div style="${valueStyle}">${totalLeads}</div>
                                <div style="${trendStyle(totalComparison.direction)}">${totalComparison.text}</div>
                            </div>
                            <div style="${metricCardStyle}">
                                <div style="${labelStyle}">Paid Traffic Leads</div>
                                <div style="${valueStyle}">${paidLeads.length}</div>
                                <div style="${trendStyle(paidComparison.direction)}">${paidComparison.text}</div>
                            </div>
                            <div style="${metricCardStyle}">
                                <div style="${labelStyle}">Top Keyword: ${topKwTerm}</div>
                                <div style="${valueStyle}">${topKwCount}</div>
                                <div style="${trendStyle(kwComparison.direction)}">${kwComparison.text}</div>
                            </div>
                            <div style="${metricCardStyle}">
                                <div style="${labelStyle}">Top Landing Page</div>
                                <div style="font-size: 1.1em; font-weight: bold; color: #333; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${topLpUrl}</div>
                                <div style="${trendStyle(lpComparison.direction)}">${lpComparison.text}</div>
                            </div>
                        `;
                    }
                } catch (e) { console.error('Error rendering Summary Metrics:', e); }

            } catch (e) {
                console.error('Error in updateCharts:', e);
            }
        }

        // Listeners
        startDateInput.addEventListener('change', updateCharts);
        endDateInput.addEventListener('change', updateCharts);

        const resetButton = document.getElementById('yxeResetFilter');
        if (resetButton) {
            resetButton.addEventListener('click', function () {
                startDateInput.value = '';
                endDateInput.value = '';
                updateCharts();
            });
        }

        function formatDateShort(dateStr) {
            if (!dateStr) return '';
            // Handle YYYY-MM-DD
            const parts = dateStr.split('-');
            if (parts.length === 3) {
                const date = new Date(parts[0], parts[1] - 1, parts[2]);
                return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            }
            return dateStr;
        }

        // ==========================================
        // Agent A: Data Preparation Helpers
        // ==========================================

        function getHighIntentEvents(leads) {
            const highIntentTypes = ['booking_click', 'phone_click', 'email_click', 'contact_click'];

            return leads.filter(lead => {
                if (!lead.website_event) return false;
                const event = lead.website_event.toLowerCase().trim().replace(/\s+/g, '_');
                // Check for exact match or if it contains the type (e.g. "phone click" -> "phone_click")
                return highIntentTypes.includes(event) || highIntentTypes.some(type => event.includes(type.replace('_click', '')));
            });
        }

        function groupByField(leads, field) {
            return leads.reduce((acc, lead) => {
                const key = lead[field] || 'Unknown';
                acc[key] = (acc[key] || 0) + 1;
                return acc;
            }, {});
        }

        function aggregateEventsBySourceAndEventType(leads) {
            const highIntentTypes = ['booking_click', 'phone_click', 'email_click', 'contact_click'];
            return leads.reduce((acc, lead) => {
                const source = lead.source || 'Direct/Unknown';
                const eventType = lead.website_event;

                if (highIntentTypes.includes(eventType)) {
                    if (!acc[source]) acc[source] = {};
                    acc[source][eventType] = (acc[source][eventType] || 0) + 1;
                }
                return acc;
            }, {});
        }

        function aggregateEventsByDeviceAndEventType(leads) {
            const highIntentTypes = ['booking_click', 'phone_click', 'email_click', 'contact_click'];
            return leads.reduce((acc, lead) => {
                const device = lead.device_type || 'Unknown';
                const eventType = lead.website_event;

                if (highIntentTypes.includes(eventType)) {
                    if (!acc[device]) acc[device] = {};
                    acc[device][eventType] = (acc[device][eventType] || 0) + 1;
                }
                return acc;
            }, {});
        }

        function getHighIntentEventsByType(leads) {
            const highIntent = getHighIntentEvents(leads);
            return groupByField(highIntent, 'website_event');
        }

        function getHighIntentEventsBySource(leads) {
            const highIntent = getHighIntentEvents(leads);
            return groupByField(highIntent, 'source');
        }

        function getHighIntentTopKeyword(leads) {
            const highIntent = getHighIntentEvents(leads);
            const counts = groupByField(highIntent, 'search_term');
            // Filter out invalid terms
            delete counts['Unknown'];
            delete counts['undefined'];
            delete counts[''];
            const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
            return sorted.length > 0 ? sorted[0] : ['N/A', 0];
        }

        function getHighIntentTopLandingPage(leads) {
            const highIntent = getHighIntentEvents(leads);
            const counts = groupByField(highIntent, 'submitting_page');
            // Filter out invalid pages
            delete counts['Unknown'];
            delete counts['undefined'];
            delete counts[''];
            const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
            return sorted.length > 0 ? sorted[0] : ['N/A', 0];
        }

        function getTopTrafficSources(leads) {
            const counts = groupByField(leads, 'source');
            return Object.entries(counts)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5);
        }

        function getTopKeywordsHighIntent(leads) {
            const highIntent = getHighIntentEvents(leads);
            const counts = groupByField(highIntent, 'search_term');
            // Filter out invalid terms
            delete counts['Unknown'];
            delete counts['undefined'];
            delete counts[''];
            return Object.entries(counts)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5);
        }

        function getTopLandingPagesHighIntent(leads) {
            const highIntent = getHighIntentEvents(leads);
            const counts = groupByField(highIntent, 'submitting_page');
            // Filter out invalid pages
            delete counts['Unknown'];
            delete counts['undefined'];
            delete counts[''];
            return Object.entries(counts)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5);
        }

        function comparePeriods(currentVal, previousVal) {
            if (previousVal === undefined || previousVal === null) return { percent: 0, direction: 'neutral', text: 'No prev data' };
            if (previousVal === 0) {
                if (currentVal > 0) return { percent: 100, direction: 'up', text: '↑ 100% vs previous period' };
                return { percent: 0, direction: 'neutral', text: '0% vs previous period' };
            }

            const diff = currentVal - previousVal;
            const percent = Math.round((diff / previousVal) * 100);
            const direction = percent >= 0 ? 'up' : 'down';
            const arrow = percent >= 0 ? '↑' : '↓';

            return {
                percent: percent,
                direction: direction,
                text: `${arrow} ${Math.abs(percent)}% vs previous period`
            };
        }

        // Initial Render
        updateCharts();
    }
    // Expose Expand Function Globally
    window.yxeExpandChart = function (chartId, title) {
        const modal = document.getElementById('yxeChartModal');
        const modalTitle = document.getElementById('yxeModalTitle');
        const modalCanvas = document.getElementById('yxeModalCanvas');

        if (!modal || !modalCanvas) return;

        // Set Title
        if (modalTitle) modalTitle.innerText = title;

        // Get Original Chart Instance
        let originalChart;
        if (chartId === 'yxeKeywordChart') originalChart = window.yxeKeywordChartInstance;
        else if (chartId === 'yxeLandingPageChart') originalChart = window.yxeLandingPageChartInstance;
        else if (chartId === 'yxeQualityChart') originalChart = window.yxeQualityChartInstance;
        else if (chartId === 'yxeDeviceEventChart') originalChart = window.yxeDeviceEventChartInstance;

        if (!originalChart) {
            console.error('Original chart instance not found for:', chartId);
            return;
        }

        // Destroy existing modal chart if any
        if (window.yxeModalChartInstance) {
            window.yxeModalChartInstance.destroy();
        }

        // Clone Config
        const config = {
            type: originalChart.config.type,
            data: JSON.parse(JSON.stringify(originalChart.config.data)), // Deep copy data
            options: JSON.parse(JSON.stringify(originalChart.config.options)) // Deep copy options
        };

        // Adjust Options for Modal
        config.options.maintainAspectRatio = false;
        config.options.responsive = true;

        // Hide title in modal since we have a header
        if (config.options.plugins && config.options.plugins.title) {
            config.options.plugins.title.display = false;
        }

        // Render Modal Chart
        window.yxeModalChartInstance = new Chart(modalCanvas, config);

        // Show Modal
        modal.style.display = 'flex';
    };

    // Close Modal on Outside Click
    window.addEventListener('click', function (event) {
        const modal = document.getElementById('yxeChartModal');
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });

});

