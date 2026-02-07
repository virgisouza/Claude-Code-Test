const BaseConnector = require('./base-connector');

/**
 * Email Marketing connector.
 * Fetches campaign performance data (Mailchimp, SendGrid, etc.).
 *
 * In production, this would use the Mailchimp Marketing API.
 * For demonstration, generates realistic simulated data.
 */
class EmailMarketingConnector extends BaseConnector {
  constructor(config = {}) {
    super('email-marketing', config);
    this.apiKey = config.apiKey || process.env.MAILCHIMP_API_KEY;
    this.serverPrefix = config.serverPrefix || process.env.MAILCHIMP_SERVER_PREFIX;
  }

  async fetchData(dateRange) {
    const { startDate, endDate } = this.normalizeDateRange(dateRange);
    const days = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));

    const campaigns = this._generateCampaigns(startDate, days);
    const dailyData = this._aggregateDaily(campaigns, startDate, days);

    const totalSent = campaigns.reduce((s, c) => s + c.sent, 0);
    const totalOpens = campaigns.reduce((s, c) => s + c.opens, 0);
    const totalClicks = campaigns.reduce((s, c) => s + c.clicks, 0);
    const totalUnsubscribes = campaigns.reduce((s, c) => s + c.unsubscribes, 0);
    const totalRevenue = campaigns.reduce((s, c) => s + c.revenue, 0);

    return {
      source: this.name,
      category: 'email',
      summary: {
        totalCampaigns: campaigns.length,
        totalSent,
        totalOpens,
        totalClicks,
        totalUnsubscribes,
        openRate: totalSent > 0 ? totalOpens / totalSent : 0,
        clickRate: totalSent > 0 ? totalClicks / totalSent : 0,
        unsubscribeRate: totalSent > 0 ? totalUnsubscribes / totalSent : 0,
        totalRevenue,
        revenuePerEmail: totalSent > 0 ? totalRevenue / totalSent : 0,
        listSize: 28450,
        listGrowthRate: 0.023,
      },
      daily: dailyData,
      campaigns: campaigns.map((c) => ({
        name: c.name,
        sentDate: c.sentDate,
        sent: c.sent,
        openRate: c.opens / c.sent,
        clickRate: c.clicks / c.sent,
        revenue: c.revenue,
      })),
    };
  }

  _generateCampaigns(startDate, days) {
    const campaignTemplates = [
      { name: 'Weekly Newsletter', frequency: 7, sendSize: 28000 },
      { name: 'Product Update', frequency: 14, sendSize: 25000 },
      { name: 'Promotional Offer', frequency: 10, sendSize: 22000 },
      { name: 'Customer Win-Back', frequency: 21, sendSize: 8000 },
      { name: 'Onboarding Drip', frequency: 3, sendSize: 1500 },
    ];

    const campaigns = [];

    for (const template of campaignTemplates) {
      for (let d = 0; d <= days; d += template.frequency) {
        const sentDate = new Date(startDate);
        sentDate.setDate(sentDate.getDate() + d);

        const sent = Math.round(template.sendSize * (0.95 + Math.random() * 0.1));
        const openRateBase = template.name.includes('Onboarding') ? 0.45 : 0.22;
        const opens = Math.round(sent * (openRateBase + Math.random() * 0.08));
        const clicks = Math.round(opens * (0.12 + Math.random() * 0.08));
        const unsubscribes = Math.round(sent * (0.001 + Math.random() * 0.002));
        const revenue = template.name.includes('Promotional')
          ? Math.round(clicks * (2.5 + Math.random() * 3) * 100) / 100
          : Math.round(clicks * (0.5 + Math.random() * 1.5) * 100) / 100;

        campaigns.push({
          name: `${template.name} #${Math.floor(d / template.frequency) + 1}`,
          sentDate: this.formatDate(sentDate),
          sent,
          opens,
          clicks,
          unsubscribes,
          revenue,
        });
      }
    }

    return campaigns.sort((a, b) => a.sentDate.localeCompare(b.sentDate));
  }

  _aggregateDaily(campaigns, startDate, days) {
    const dailyMap = {};

    for (let i = 0; i <= days; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      dailyMap[this.formatDate(date)] = { sent: 0, opens: 0, clicks: 0, revenue: 0 };
    }

    for (const campaign of campaigns) {
      if (dailyMap[campaign.sentDate]) {
        dailyMap[campaign.sentDate].sent += campaign.sent;
        dailyMap[campaign.sentDate].opens += campaign.opens;
        dailyMap[campaign.sentDate].clicks += campaign.clicks;
        dailyMap[campaign.sentDate].revenue += campaign.revenue;
      }
    }

    return Object.entries(dailyMap).map(([date, data]) => ({ date, ...data }));
  }
}

module.exports = EmailMarketingConnector;
