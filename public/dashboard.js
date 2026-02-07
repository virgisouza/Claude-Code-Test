/**
 * Marketing Dashboard Frontend
 * Fetches synthesized data from the API and renders charts + KPIs.
 */
(function () {
  'use strict';

  const API_BASE = '/api';
  const charts = {};

  // Chart.js global defaults for dark theme
  Chart.defaults.color = '#8b8fa3';
  Chart.defaults.borderColor = '#2a2e3a';
  Chart.defaults.font.family = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

  const COLORS = {
    primary: '#6366f1',
    primaryLight: '#818cf8',
    success: '#22c55e',
    warning: '#f59e0b',
    danger: '#ef4444',
    info: '#3b82f6',
    purple: '#a855f7',
    pink: '#ec4899',
    teal: '#14b8a6',
    orange: '#f97316',
    palette: ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#3b82f6', '#a855f7', '#ec4899', '#14b8a6'],
  };

  // ---- Initialization ----
  function init() {
    setDefaultDates();
    document.getElementById('refreshBtn').addEventListener('click', loadDashboard);
    loadDashboard();
  }

  function setDefaultDates() {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 30);
    document.getElementById('startDate').value = formatDate(start);
    document.getElementById('endDate').value = formatDate(end);
  }

  function formatDate(d) {
    return d.toISOString().split('T')[0];
  }

  // ---- Data Fetching ----
  async function loadDashboard() {
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    document.querySelector('main').classList.add('loading');

    try {
      const res = await fetch(`${API_BASE}/dashboard?startDate=${startDate}&endDate=${endDate}`);
      const data = await res.json();
      renderDashboard(data);
      document.getElementById('lastUpdated').textContent = `Updated: ${new Date(data.fetchedAt).toLocaleTimeString()}`;
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      document.querySelector('main').classList.remove('loading');
    }
  }

  // ---- Rendering ----
  function renderDashboard(data) {
    const { sources, synthesized } = data;
    renderKPIs(synthesized.kpis, sources);
    renderTrafficRevenueChart(synthesized.unifiedDaily);
    renderTrafficSourcesChart(sources['google-analytics']);
    renderFunnelChart(synthesized.funnel);
    renderChannelChart(synthesized.channelPerformance);
    renderSocialChart(sources['social-media']);
    renderEmailChart(sources['email-marketing']);
    renderAdsChart(sources['paid-ads']);
    renderPipelineChart(sources['crm']);
    renderSpendRevenueChart(synthesized.unifiedDaily);
    renderTables(sources);
  }

  // ---- KPI Cards ----
  function renderKPIs(kpis, sources) {
    document.getElementById('kpiRevenue').textContent = formatCurrency(kpis.totalRevenue);
    document.getElementById('kpiRevenueROAS').textContent = `Overall ROAS: ${kpis.overallROAS}x`;

    document.getElementById('kpiAdSpend').textContent = formatCurrency(kpis.totalAdSpend);
    document.getElementById('kpiROAS').textContent = `ROAS: ${kpis.overallROAS}x`;

    document.getElementById('kpiSessions').textContent = formatNumber(kpis.totalWebTraffic);
    document.getElementById('kpiBounceRate').textContent = `Bounce rate: ${formatPercent(kpis.websiteBounceRate)}`;

    document.getElementById('kpiLeads').textContent = formatNumber(kpis.totalLeads);
    document.getElementById('kpiCPL').textContent = `CPL: ${formatCurrency(kpis.costPerLead)}`;

    document.getElementById('kpiConversions').textContent = formatNumber(kpis.totalConversions);
    document.getElementById('kpiCAC').textContent = `CAC: ${formatCurrency(kpis.customerAcquisitionCost)}`;

    document.getElementById('kpiEmailOpen').textContent = formatPercent(kpis.emailOpenRate);
    const emailSrc = sources['email-marketing'];
    document.getElementById('kpiEmailClick').textContent = `Click rate: ${formatPercent(emailSrc?.summary?.clickRate || 0)}`;

    document.getElementById('kpiSocialEng').textContent = formatPercent(kpis.socialEngagementRate);
    const socialSrc = sources['social-media'];
    document.getElementById('kpiFollowers').textContent = `+${formatNumber(socialSrc?.summary?.totalFollowersGained || 0)} followers`;

    document.getElementById('kpiWinRate').textContent = formatPercent(kpis.crmWinRate);
    const crmSrc = sources['crm'];
    document.getElementById('kpiAvgDeal').textContent = `Avg deal: ${formatCurrency(crmSrc?.summary?.avgDealSize || 0)}`;
  }

  // ---- Charts ----
  function renderTrafficRevenueChart(dailyData) {
    const labels = dailyData.map((d) => d.date);
    destroyChart('trafficRevenueChart');
    charts.trafficRevenueChart = new Chart(document.getElementById('trafficRevenueChart'), {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Sessions',
            data: dailyData.map((d) => d.sessions),
            borderColor: COLORS.primary,
            backgroundColor: COLORS.primary + '20',
            fill: true,
            tension: 0.3,
            yAxisID: 'y',
          },
          {
            label: 'Ad Revenue ($)',
            data: dailyData.map((d) => d.adRevenue),
            borderColor: COLORS.success,
            backgroundColor: COLORS.success + '20',
            fill: true,
            tension: 0.3,
            yAxisID: 'y1',
          },
        ],
      },
      options: {
        responsive: true,
        interaction: { mode: 'index', intersect: false },
        scales: {
          x: { ticks: { maxTicksLimit: 10 } },
          y: { position: 'left', title: { display: true, text: 'Sessions' } },
          y1: { position: 'right', title: { display: true, text: 'Revenue ($)' }, grid: { drawOnChartArea: false } },
        },
      },
    });
  }

  function renderTrafficSourcesChart(gaData) {
    if (!gaData) return;
    destroyChart('trafficSourcesChart');
    charts.trafficSourcesChart = new Chart(document.getElementById('trafficSourcesChart'), {
      type: 'doughnut',
      data: {
        labels: gaData.trafficSources.map((s) => s.source),
        datasets: [
          {
            data: gaData.trafficSources.map((s) => s.sessions),
            backgroundColor: COLORS.palette,
            borderWidth: 0,
          },
        ],
      },
      options: {
        responsive: true,
        plugins: { legend: { position: 'bottom', labels: { padding: 12, usePointStyle: true } } },
      },
    });
  }

  function renderFunnelChart(funnel) {
    const stages = ['Impressions', 'Website Visits', 'Leads', 'MQLs', 'SQLs', 'Opportunities', 'Customers'];
    const values = [
      funnel.impressions,
      funnel.websiteVisits,
      funnel.leads,
      funnel.mqls,
      funnel.sqls,
      funnel.opportunities,
      funnel.customers,
    ];
    destroyChart('funnelChart');
    charts.funnelChart = new Chart(document.getElementById('funnelChart'), {
      type: 'bar',
      data: {
        labels: stages,
        datasets: [
          {
            data: values,
            backgroundColor: COLORS.palette.slice(0, 7),
            borderRadius: 4,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          x: {
            ticks: {
              callback: function (v) {
                return v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v;
              },
            },
          },
        },
      },
    });
  }

  function renderChannelChart(channels) {
    destroyChart('channelChart');
    charts.channelChart = new Chart(document.getElementById('channelChart'), {
      type: 'bar',
      data: {
        labels: channels.map((c) => c.channel),
        datasets: [
          {
            label: 'Sessions',
            data: channels.map((c) => c.sessions),
            backgroundColor: COLORS.primary,
            borderRadius: 4,
          },
          {
            label: 'Leads',
            data: channels.map((c) => c.leads),
            backgroundColor: COLORS.warning,
            borderRadius: 4,
          },
          {
            label: 'Revenue ($)',
            data: channels.map((c) => c.revenue),
            backgroundColor: COLORS.success,
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        plugins: { legend: { position: 'top', labels: { usePointStyle: true } } },
        scales: {
          x: {},
          y: {
            ticks: {
              callback: function (v) {
                return v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v;
              },
            },
          },
        },
      },
    });
  }

  function renderSocialChart(socialData) {
    if (!socialData) return;
    const platforms = Object.keys(socialData.platforms);
    destroyChart('socialChart');
    charts.socialChart = new Chart(document.getElementById('socialChart'), {
      type: 'bar',
      data: {
        labels: platforms.map((p) => p.charAt(0).toUpperCase() + p.slice(1)),
        datasets: [
          {
            label: 'Followers',
            data: platforms.map((p) => socialData.platforms[p].followers),
            backgroundColor: COLORS.info,
            borderRadius: 4,
          },
          {
            label: 'Engagements',
            data: platforms.map((p) => socialData.platforms[p].totalEngagements),
            backgroundColor: COLORS.pink,
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        plugins: { legend: { position: 'top', labels: { usePointStyle: true } } },
        scales: {
          y: {
            ticks: {
              callback: function (v) {
                return v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v;
              },
            },
          },
        },
      },
    });
  }

  function renderEmailChart(emailData) {
    if (!emailData) return;
    const campaigns = emailData.campaigns.slice(0, 8);
    destroyChart('emailChart');
    charts.emailChart = new Chart(document.getElementById('emailChart'), {
      type: 'bar',
      data: {
        labels: campaigns.map((c) => c.name.length > 18 ? c.name.slice(0, 18) + '...' : c.name),
        datasets: [
          {
            label: 'Open Rate',
            data: campaigns.map((c) => (c.openRate * 100).toFixed(1)),
            backgroundColor: COLORS.teal,
            borderRadius: 4,
          },
          {
            label: 'Click Rate',
            data: campaigns.map((c) => (c.clickRate * 100).toFixed(1)),
            backgroundColor: COLORS.orange,
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        plugins: { legend: { position: 'top', labels: { usePointStyle: true } } },
        scales: {
          x: { ticks: { maxRotation: 45 } },
          y: { title: { display: true, text: '%' } },
        },
      },
    });
  }

  function renderAdsChart(adsData) {
    if (!adsData) return;
    const platforms = Object.keys(adsData.platforms);
    destroyChart('adsChart');
    charts.adsChart = new Chart(document.getElementById('adsChart'), {
      type: 'doughnut',
      data: {
        labels: platforms.map((p) =>
          p.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        ),
        datasets: [
          {
            data: platforms.map((p) => adsData.platforms[p].spend),
            backgroundColor: [COLORS.info, COLORS.purple, COLORS.teal],
            borderWidth: 0,
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          legend: { position: 'bottom', labels: { padding: 12, usePointStyle: true } },
          tooltip: {
            callbacks: {
              label: function (ctx) {
                const platform = platforms[ctx.dataIndex];
                const d = adsData.platforms[platform];
                return `$${d.spend.toLocaleString()} | ROAS: ${d.roas}x`;
              },
            },
          },
        },
      },
    });
  }

  function renderPipelineChart(crmData) {
    if (!crmData) return;
    const stages = crmData.pipeline.stages;
    destroyChart('pipelineChart');
    charts.pipelineChart = new Chart(document.getElementById('pipelineChart'), {
      type: 'bar',
      data: {
        labels: stages.map((s) => s.name),
        datasets: [
          {
            label: 'Count',
            data: stages.map((s) => s.count),
            backgroundColor: COLORS.palette.slice(0, stages.length),
            borderRadius: 4,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        plugins: { legend: { display: false } },
      },
    });
  }

  function renderSpendRevenueChart(dailyData) {
    const labels = dailyData.map((d) => d.date);
    destroyChart('spendRevenueChart');
    charts.spendRevenueChart = new Chart(document.getElementById('spendRevenueChart'), {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Ad Spend ($)',
            data: dailyData.map((d) => d.adSpend),
            borderColor: COLORS.danger,
            backgroundColor: COLORS.danger + '15',
            fill: true,
            tension: 0.3,
          },
          {
            label: 'Ad Revenue ($)',
            data: dailyData.map((d) => d.adRevenue),
            borderColor: COLORS.success,
            backgroundColor: COLORS.success + '15',
            fill: true,
            tension: 0.3,
          },
          {
            label: 'CRM Revenue ($)',
            data: dailyData.map((d) => d.crmRevenue),
            borderColor: COLORS.primary,
            backgroundColor: COLORS.primary + '15',
            fill: true,
            tension: 0.3,
          },
        ],
      },
      options: {
        responsive: true,
        interaction: { mode: 'index', intersect: false },
        scales: {
          x: { ticks: { maxTicksLimit: 10 } },
          y: { title: { display: true, text: '$' } },
        },
        plugins: { legend: { position: 'top', labels: { usePointStyle: true } } },
      },
    });
  }

  // ---- Tables ----
  function renderTables(sources) {
    // Top Pages
    const pagesBody = document.querySelector('#topPagesTable tbody');
    pagesBody.innerHTML = '';
    (sources['google-analytics']?.topPages || []).forEach((p) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${p.path}</td><td>${formatNumber(p.pageviews)}</td><td>${p.avgTime}</td>`;
      pagesBody.appendChild(tr);
    });

    // Top Campaigns
    const campaignsBody = document.querySelector('#topCampaignsTable tbody');
    campaignsBody.innerHTML = '';
    (sources['paid-ads']?.topCampaigns || []).forEach((c) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${c.name}</td><td>${c.platform}</td><td>${formatCurrency(c.spend)}</td><td>${c.conversions}</td><td>${c.roas}x</td>`;
      campaignsBody.appendChild(tr);
    });

    // Top Social Posts
    const postsBody = document.querySelector('#topPostsTable tbody');
    postsBody.innerHTML = '';
    (sources['social-media']?.topPosts || []).forEach((p) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${p.platform}</td><td>${p.content}</td><td>${formatNumber(p.engagements)}</td><td>${formatNumber(p.impressions)}</td>`;
      postsBody.appendChild(tr);
    });
  }

  // ---- Helpers ----
  function formatCurrency(n) {
    if (n >= 1000000) return '$' + (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return '$' + (n / 1000).toFixed(1) + 'k';
    return '$' + Number(n).toFixed(2);
  }

  function formatNumber(n) {
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
    return String(n);
  }

  function formatPercent(n) {
    return (n * 100).toFixed(1) + '%';
  }

  function destroyChart(id) {
    if (charts[id]) {
      charts[id].destroy();
      delete charts[id];
    }
  }

  // Start
  document.addEventListener('DOMContentLoaded', init);
})();
