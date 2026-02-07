const {
  GoogleAnalyticsConnector,
  SocialMediaConnector,
  EmailMarketingConnector,
  PaidAdsConnector,
  CRMConnector,
} = require('../connectors');

/**
 * DataAggregator collects data from all configured marketing sources,
 * normalizes the results, and synthesizes them into a unified dashboard view.
 */
class DataAggregator {
  constructor(config = {}) {
    this.connectors = [
      new GoogleAnalyticsConnector(config.googleAnalytics),
      new SocialMediaConnector(config.socialMedia),
      new EmailMarketingConnector(config.emailMarketing),
      new PaidAdsConnector(config.paidAds),
      new CRMConnector(config.crm),
    ];
    this.cache = null;
    this.cacheExpiry = 0;
    this.cacheDurationMs = (config.cacheDurationMinutes || 5) * 60 * 1000;
  }

  async connectAll() {
    await Promise.all(this.connectors.map((c) => c.connect()));
  }

  async fetchAll(dateRange) {
    const now = Date.now();
    const cacheKey = JSON.stringify(dateRange);

    if (this.cache && this.cacheKey === cacheKey && now < this.cacheExpiry) {
      return this.cache;
    }

    const results = await Promise.allSettled(
      this.connectors.map((c) => c.fetchData(dateRange))
    );

    const sourceData = {};
    const errors = [];

    results.forEach((result, idx) => {
      const connectorName = this.connectors[idx].name;
      if (result.status === 'fulfilled') {
        sourceData[connectorName] = result.value;
      } else {
        errors.push({ source: connectorName, error: result.reason.message });
      }
    });

    const synthesized = this.synthesize(sourceData, dateRange);

    const response = {
      fetchedAt: new Date().toISOString(),
      dateRange,
      sources: sourceData,
      synthesized,
      errors,
    };

    this.cache = response;
    this.cacheKey = cacheKey;
    this.cacheExpiry = now + this.cacheDurationMs;

    return response;
  }

  /**
   * Synthesize data from all sources into unified KPIs and cross-channel insights.
   */
  synthesize(sourceData, dateRange) {
    const ga = sourceData['google-analytics'];
    const social = sourceData['social-media'];
    const email = sourceData['email-marketing'];
    const ads = sourceData['paid-ads'];
    const crm = sourceData['crm'];

    // Unified KPIs
    const totalWebTraffic = ga?.summary?.totalSessions || 0;
    const totalAdSpend = ads?.summary?.totalSpend || 0;
    const totalAdRevenue = ads?.summary?.totalRevenue || 0;
    const totalCRMRevenue = crm?.summary?.totalRevenue || 0;
    const totalEmailRevenue = email?.summary?.totalRevenue || 0;
    const totalRevenue = totalAdRevenue + totalCRMRevenue + totalEmailRevenue;
    const totalLeads = crm?.summary?.totalLeads || 0;
    const totalConversions = (ga?.summary?.totalConversions || 0) + (ads?.summary?.totalConversions || 0);

    // Channel performance comparison
    const channelPerformance = [
      {
        channel: 'Organic Search',
        sessions: Math.round(totalWebTraffic * 0.38),
        leads: crm?.leadSources?.find((s) => s.source === 'Organic Search')?.leads || 0,
        revenue: Math.round(totalCRMRevenue * 0.30),
        cost: 0,
      },
      {
        channel: 'Paid Ads',
        sessions: Math.round(totalWebTraffic * 0.12),
        leads: crm?.leadSources?.find((s) => s.source === 'Paid Ads')?.leads || 0,
        revenue: totalAdRevenue,
        cost: totalAdSpend,
      },
      {
        channel: 'Social Media',
        sessions: Math.round(totalWebTraffic * 0.18),
        leads: crm?.leadSources?.find((s) => s.source === 'Social Media')?.leads || 0,
        revenue: Math.round(totalCRMRevenue * 0.12),
        cost: 0,
      },
      {
        channel: 'Email',
        sessions: Math.round(totalWebTraffic * 0.07),
        leads: crm?.leadSources?.find((s) => s.source === 'Email')?.leads || 0,
        revenue: totalEmailRevenue,
        cost: 0,
      },
      {
        channel: 'Direct',
        sessions: Math.round(totalWebTraffic * 0.22),
        leads: crm?.leadSources?.find((s) => s.source === 'Direct')?.leads || 0,
        revenue: Math.round(totalCRMRevenue * 0.15),
        cost: 0,
      },
      {
        channel: 'Referral',
        sessions: Math.round(totalWebTraffic * 0.03),
        leads: crm?.leadSources?.find((s) => s.source === 'Referral')?.leads || 0,
        revenue: Math.round(totalCRMRevenue * 0.08),
        cost: 0,
      },
    ].map((ch) => ({
      ...ch,
      roi: ch.cost > 0 ? Math.round(((ch.revenue - ch.cost) / ch.cost) * 100) / 100 : null,
    }));

    // Build unified daily timeline
    const unifiedDaily = this._buildUnifiedTimeline(sourceData);

    // Funnel metrics
    const funnel = {
      impressions: (social?.summary?.totalImpressions || 0) + (ads?.summary?.totalImpressions || 0),
      websiteVisits: totalWebTraffic,
      leads: totalLeads,
      mqls: crm?.summary?.totalMQLs || 0,
      sqls: crm?.summary?.totalSQLs || 0,
      opportunities: crm?.summary?.totalOpportunities || 0,
      customers: crm?.summary?.totalClosedWon || 0,
    };

    return {
      kpis: {
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        totalAdSpend: Math.round(totalAdSpend * 100) / 100,
        overallROAS: totalAdSpend > 0 ? Math.round((totalRevenue / totalAdSpend) * 100) / 100 : 0,
        totalWebTraffic,
        totalLeads,
        totalConversions,
        costPerLead: totalLeads > 0 ? Math.round((totalAdSpend / totalLeads) * 100) / 100 : 0,
        customerAcquisitionCost:
          funnel.customers > 0 ? Math.round((totalAdSpend / funnel.customers) * 100) / 100 : 0,
        socialEngagementRate: social?.summary?.engagementRate || 0,
        emailOpenRate: email?.summary?.openRate || 0,
        websiteBounceRate: ga?.summary?.bounceRate || 0,
        crmWinRate: crm?.summary?.winRate || 0,
      },
      channelPerformance,
      funnel,
      unifiedDaily,
    };
  }

  _buildUnifiedTimeline(sourceData) {
    const ga = sourceData['google-analytics'];
    const social = sourceData['social-media'];
    const email = sourceData['email-marketing'];
    const ads = sourceData['paid-ads'];
    const crm = sourceData['crm'];

    const allDates = new Set();
    [ga?.daily, social?.daily, email?.daily, ads?.daily, crm?.daily].forEach((daily) => {
      if (daily) daily.forEach((d) => allDates.add(d.date));
    });

    const sortedDates = [...allDates].sort();

    return sortedDates.map((date) => {
      const gaDay = ga?.daily?.find((d) => d.date === date) || {};
      const socialDay = social?.daily?.find((d) => d.date === date) || {};
      const emailDay = email?.daily?.find((d) => d.date === date) || {};
      const adsDay = ads?.daily?.find((d) => d.date === date) || {};
      const crmDay = crm?.daily?.find((d) => d.date === date) || {};

      return {
        date,
        sessions: gaDay.sessions || 0,
        pageviews: gaDay.pageviews || 0,
        socialImpressions: socialDay.impressions || 0,
        socialEngagements: socialDay.engagements || 0,
        emailsSent: emailDay.sent || 0,
        emailOpens: emailDay.opens || 0,
        adSpend: adsDay.spend || 0,
        adClicks: adsDay.clicks || 0,
        adConversions: adsDay.conversions || 0,
        adRevenue: adsDay.revenue || 0,
        newLeads: crmDay.newLeads || 0,
        closedWon: crmDay.closedWon || 0,
        crmRevenue: crmDay.revenue || 0,
      };
    });
  }
}

module.exports = DataAggregator;
