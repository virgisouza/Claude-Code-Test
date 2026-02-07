const { describe, it } = require('node:test');
const assert = require('node:assert');
const DataAggregator = require('./data-aggregator');

describe('DataAggregator', () => {
  const aggregator = new DataAggregator();

  it('should initialize with 5 connectors', () => {
    assert.strictEqual(aggregator.connectors.length, 5);
  });

  it('should connect all connectors', async () => {
    await aggregator.connectAll();
    for (const c of aggregator.connectors) {
      assert.strictEqual(c.connected, true);
    }
  });

  it('should fetch and synthesize data from all sources', async () => {
    const result = await aggregator.fetchAll({
      startDate: '2025-01-01',
      endDate: '2025-01-31',
    });

    assert.ok(result.fetchedAt);
    assert.ok(result.sources);
    assert.ok(result.synthesized);

    // All 5 sources should be present
    assert.ok(result.sources['google-analytics']);
    assert.ok(result.sources['social-media']);
    assert.ok(result.sources['email-marketing']);
    assert.ok(result.sources['paid-ads']);
    assert.ok(result.sources['crm']);
  });

  it('should produce valid KPIs', async () => {
    const result = await aggregator.fetchAll({
      startDate: '2025-01-01',
      endDate: '2025-01-31',
    });
    const kpis = result.synthesized.kpis;

    assert.ok(kpis.totalRevenue > 0, 'totalRevenue should be positive');
    assert.ok(kpis.totalAdSpend > 0, 'totalAdSpend should be positive');
    assert.ok(kpis.totalWebTraffic > 0, 'totalWebTraffic should be positive');
    assert.ok(kpis.totalLeads > 0, 'totalLeads should be positive');
    assert.ok(kpis.overallROAS > 0, 'overallROAS should be positive');
  });

  it('should produce a valid funnel', async () => {
    const result = await aggregator.fetchAll({
      startDate: '2025-01-01',
      endDate: '2025-01-31',
    });
    const funnel = result.synthesized.funnel;

    assert.ok(funnel.impressions > funnel.websiteVisits, 'impressions > visits');
    assert.ok(funnel.websiteVisits > funnel.leads, 'visits > leads');
    assert.ok(funnel.leads > funnel.mqls, 'leads > mqls');
    assert.ok(funnel.mqls > funnel.sqls, 'mqls > sqls');
  });

  it('should produce channel performance data', async () => {
    const result = await aggregator.fetchAll({
      startDate: '2025-01-01',
      endDate: '2025-01-31',
    });
    const channels = result.synthesized.channelPerformance;

    assert.ok(Array.isArray(channels));
    assert.ok(channels.length > 0);
    for (const ch of channels) {
      assert.ok(ch.channel);
      assert.ok(typeof ch.sessions === 'number');
      assert.ok(typeof ch.revenue === 'number');
    }
  });

  it('should produce unified daily timeline', async () => {
    const result = await aggregator.fetchAll({
      startDate: '2025-01-01',
      endDate: '2025-01-31',
    });
    const daily = result.synthesized.unifiedDaily;

    assert.ok(Array.isArray(daily));
    assert.ok(daily.length >= 30);
    const first = daily[0];
    assert.ok(first.date);
    assert.ok(typeof first.sessions === 'number');
    assert.ok(typeof first.adSpend === 'number');
    assert.ok(typeof first.newLeads === 'number');
  });

  it('should cache results for same date range', async () => {
    const dateRange = { startDate: '2025-02-01', endDate: '2025-02-15' };
    const r1 = await aggregator.fetchAll(dateRange);
    const r2 = await aggregator.fetchAll(dateRange);
    assert.strictEqual(r1.fetchedAt, r2.fetchedAt, 'cached result should have same timestamp');
  });
});
