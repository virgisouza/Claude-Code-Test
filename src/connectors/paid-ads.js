const BaseConnector = require('./base-connector');

/**
 * Paid Advertising connector.
 * Aggregates data from Google Ads, Facebook Ads, and LinkedIn Ads.
 *
 * In production, each ad platform API would be called individually.
 * For demonstration, generates realistic simulated data.
 */
class PaidAdsConnector extends BaseConnector {
  constructor(config = {}) {
    super('paid-ads', config);
    this.adPlatforms = ['google-ads', 'facebook-ads', 'linkedin-ads'];
  }

  async fetchData(dateRange) {
    const { startDate, endDate } = this.normalizeDateRange(dateRange);
    const days = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));

    const platformResults = {};
    for (const platform of this.adPlatforms) {
      platformResults[platform] = this._generatePlatformAds(platform, startDate, days);
    }

    const aggregatedDaily = [];

    for (let i = 0; i <= days; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      const dateStr = this.formatDate(date);

      let totalSpend = 0;
      let totalImpressions = 0;
      let totalClicks = 0;
      let totalConversions = 0;
      let totalRevenue = 0;

      for (const platform of this.adPlatforms) {
        const dayData = platformResults[platform].daily[i];
        totalSpend += dayData.spend;
        totalImpressions += dayData.impressions;
        totalClicks += dayData.clicks;
        totalConversions += dayData.conversions;
        totalRevenue += dayData.revenue;
      }

      aggregatedDaily.push({
        date: dateStr,
        spend: Math.round(totalSpend * 100) / 100,
        impressions: totalImpressions,
        clicks: totalClicks,
        conversions: totalConversions,
        revenue: Math.round(totalRevenue * 100) / 100,
        cpc: totalClicks > 0 ? Math.round((totalSpend / totalClicks) * 100) / 100 : 0,
        cpa: totalConversions > 0 ? Math.round((totalSpend / totalConversions) * 100) / 100 : 0,
        roas: totalSpend > 0 ? Math.round((totalRevenue / totalSpend) * 100) / 100 : 0,
      });
    }

    const totalSpend = aggregatedDaily.reduce((s, d) => s + d.spend, 0);
    const totalImpressions = aggregatedDaily.reduce((s, d) => s + d.impressions, 0);
    const totalClicks = aggregatedDaily.reduce((s, d) => s + d.clicks, 0);
    const totalConversions = aggregatedDaily.reduce((s, d) => s + d.conversions, 0);
    const totalRevenue = aggregatedDaily.reduce((s, d) => s + d.revenue, 0);

    return {
      source: this.name,
      category: 'paid-advertising',
      summary: {
        totalSpend: Math.round(totalSpend * 100) / 100,
        totalImpressions,
        totalClicks,
        totalConversions,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        ctr: totalImpressions > 0 ? totalClicks / totalImpressions : 0,
        cpc: totalClicks > 0 ? Math.round((totalSpend / totalClicks) * 100) / 100 : 0,
        cpa: totalConversions > 0 ? Math.round((totalSpend / totalConversions) * 100) / 100 : 0,
        roas: totalSpend > 0 ? Math.round((totalRevenue / totalSpend) * 100) / 100 : 0,
      },
      daily: aggregatedDaily,
      platforms: Object.fromEntries(
        this.adPlatforms.map((p) => {
          const pDaily = platformResults[p].daily;
          const pSpend = pDaily.reduce((s, d) => s + d.spend, 0);
          const pClicks = pDaily.reduce((s, d) => s + d.clicks, 0);
          const pConversions = pDaily.reduce((s, d) => s + d.conversions, 0);
          const pRevenue = pDaily.reduce((s, d) => s + d.revenue, 0);
          const pImpressions = pDaily.reduce((s, d) => s + d.impressions, 0);
          return [
            p,
            {
              spend: Math.round(pSpend * 100) / 100,
              impressions: pImpressions,
              clicks: pClicks,
              conversions: pConversions,
              revenue: Math.round(pRevenue * 100) / 100,
              roas: pSpend > 0 ? Math.round((pRevenue / pSpend) * 100) / 100 : 0,
            },
          ];
        })
      ),
      topCampaigns: [
        { name: 'Brand Awareness - Search', platform: 'google-ads', spend: 4200, conversions: 185, roas: 3.8 },
        { name: 'Retargeting - Display', platform: 'facebook-ads', spend: 2800, conversions: 142, roas: 4.5 },
        { name: 'Lead Gen - Sponsored Content', platform: 'linkedin-ads', spend: 3500, conversions: 98, roas: 2.9 },
        { name: 'Product Launch - Video', platform: 'facebook-ads', spend: 1900, conversions: 76, roas: 3.2 },
      ],
    };
  }

  _generatePlatformAds(platform, startDate, days) {
    const baseMetrics = {
      'google-ads': { dailyBudget: 180, cpc: 1.8, convRate: 0.035, avgOrderValue: 85 },
      'facebook-ads': { dailyBudget: 120, cpc: 0.95, convRate: 0.028, avgOrderValue: 72 },
      'linkedin-ads': { dailyBudget: 150, cpc: 5.2, convRate: 0.022, avgOrderValue: 210 },
    };

    const base = baseMetrics[platform];
    const daily = [];

    for (let i = 0; i <= days; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      const dayOfWeek = date.getDay();
      const weekendFactor = dayOfWeek === 0 || dayOfWeek === 6 ? 0.6 : 1.0;
      const noise = 0.8 + Math.random() * 0.4;

      const spend = Math.round(base.dailyBudget * weekendFactor * noise * 100) / 100;
      const clicks = Math.round(spend / (base.cpc * (0.85 + Math.random() * 0.3)));
      const impressions = Math.round(clicks / (0.015 + Math.random() * 0.025));
      const conversions = Math.round(clicks * base.convRate * (0.7 + Math.random() * 0.6));
      const revenue = Math.round(conversions * base.avgOrderValue * (0.8 + Math.random() * 0.4) * 100) / 100;

      daily.push({
        date: this.formatDate(date),
        spend,
        impressions,
        clicks,
        conversions,
        revenue,
      });
    }

    return { daily };
  }
}

module.exports = PaidAdsConnector;
