const BaseConnector = require('./base-connector');

/**
 * CRM connector.
 * Fetches pipeline, deal, and customer lifecycle data (HubSpot, Salesforce, etc.).
 *
 * In production, this would use the HubSpot or Salesforce API.
 * For demonstration, generates realistic simulated data.
 */
class CRMConnector extends BaseConnector {
  constructor(config = {}) {
    super('crm', config);
    this.accessToken = config.accessToken || process.env.HUBSPOT_ACCESS_TOKEN;
  }

  async fetchData(dateRange) {
    const { startDate, endDate } = this.normalizeDateRange(dateRange);
    const days = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));

    const dailyData = [];
    let totalLeads = 0;
    let totalMQLs = 0;
    let totalSQLs = 0;
    let totalOpportunities = 0;
    let totalClosedWon = 0;
    let totalClosedLost = 0;
    let totalRevenue = 0;

    for (let i = 0; i <= days; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      const dayOfWeek = date.getDay();
      const weekendFactor = dayOfWeek === 0 || dayOfWeek === 6 ? 0.3 : 1.0;
      const noise = 0.7 + Math.random() * 0.6;

      const newLeads = Math.round(25 * weekendFactor * noise);
      const mqls = Math.round(newLeads * (0.35 + Math.random() * 0.15));
      const sqls = Math.round(mqls * (0.4 + Math.random() * 0.2));
      const opportunities = Math.round(sqls * (0.5 + Math.random() * 0.2));
      const closedWon = Math.round(opportunities * (0.25 + Math.random() * 0.15));
      const closedLost = Math.round(opportunities * (0.15 + Math.random() * 0.1));
      const revenue = Math.round(closedWon * (3500 + Math.random() * 4000) * 100) / 100;

      totalLeads += newLeads;
      totalMQLs += mqls;
      totalSQLs += sqls;
      totalOpportunities += opportunities;
      totalClosedWon += closedWon;
      totalClosedLost += closedLost;
      totalRevenue += revenue;

      dailyData.push({
        date: this.formatDate(date),
        newLeads,
        mqls,
        sqls,
        opportunities,
        closedWon,
        closedLost,
        revenue: Math.round(revenue * 100) / 100,
      });
    }

    return {
      source: this.name,
      category: 'crm',
      summary: {
        totalLeads,
        totalMQLs,
        totalSQLs,
        totalOpportunities,
        totalClosedWon,
        totalClosedLost,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        leadToMQLRate: totalLeads > 0 ? totalMQLs / totalLeads : 0,
        mqlToSQLRate: totalMQLs > 0 ? totalSQLs / totalMQLs : 0,
        sqlToOppRate: totalSQLs > 0 ? totalOpportunities / totalSQLs : 0,
        winRate: totalOpportunities > 0 ? totalClosedWon / (totalClosedWon + totalClosedLost) : 0,
        avgDealSize: totalClosedWon > 0 ? Math.round((totalRevenue / totalClosedWon) * 100) / 100 : 0,
      },
      daily: dailyData,
      pipeline: {
        stages: [
          { name: 'New Leads', count: totalLeads, value: 0 },
          { name: 'MQL', count: totalMQLs, value: Math.round(totalMQLs * 500) },
          { name: 'SQL', count: totalSQLs, value: Math.round(totalSQLs * 2000) },
          { name: 'Opportunity', count: totalOpportunities, value: Math.round(totalOpportunities * 4500) },
          { name: 'Closed Won', count: totalClosedWon, value: Math.round(totalRevenue) },
        ],
      },
      leadSources: [
        { source: 'Organic Search', leads: Math.round(totalLeads * 0.30), convRate: 0.042 },
        { source: 'Paid Ads', leads: Math.round(totalLeads * 0.25), convRate: 0.035 },
        { source: 'Social Media', leads: Math.round(totalLeads * 0.15), convRate: 0.028 },
        { source: 'Email', leads: Math.round(totalLeads * 0.12), convRate: 0.048 },
        { source: 'Referral', leads: Math.round(totalLeads * 0.10), convRate: 0.062 },
        { source: 'Direct', leads: Math.round(totalLeads * 0.08), convRate: 0.038 },
      ],
    };
  }
}

module.exports = CRMConnector;
