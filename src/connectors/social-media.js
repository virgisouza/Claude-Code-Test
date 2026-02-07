const BaseConnector = require('./base-connector');

/**
 * Social Media connector.
 * Aggregates metrics from Facebook, Twitter/X, LinkedIn, and Instagram.
 *
 * In production, each platform's API would be called individually.
 * For demonstration, generates realistic simulated data.
 */
class SocialMediaConnector extends BaseConnector {
  constructor(config = {}) {
    super('social-media', config);
    this.platforms = ['facebook', 'twitter', 'linkedin', 'instagram'];
  }

  async fetchData(dateRange) {
    const { startDate, endDate } = this.normalizeDateRange(dateRange);
    const days = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));

    const platformData = {};
    const aggregatedDaily = [];

    for (const platform of this.platforms) {
      platformData[platform] = this._generatePlatformData(platform, startDate, days);
    }

    for (let i = 0; i <= days; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      const dateStr = this.formatDate(date);

      let totalImpressions = 0;
      let totalEngagements = 0;
      let totalFollowersGained = 0;

      for (const platform of this.platforms) {
        const dayData = platformData[platform].daily[i];
        totalImpressions += dayData.impressions;
        totalEngagements += dayData.engagements;
        totalFollowersGained += dayData.followersGained;
      }

      aggregatedDaily.push({
        date: dateStr,
        impressions: totalImpressions,
        engagements: totalEngagements,
        followersGained: totalFollowersGained,
        engagementRate: totalImpressions > 0 ? totalEngagements / totalImpressions : 0,
      });
    }

    const totalImpressions = aggregatedDaily.reduce((s, d) => s + d.impressions, 0);
    const totalEngagements = aggregatedDaily.reduce((s, d) => s + d.engagements, 0);
    const totalFollowersGained = aggregatedDaily.reduce((s, d) => s + d.followersGained, 0);

    return {
      source: this.name,
      category: 'social-media',
      summary: {
        totalImpressions,
        totalEngagements,
        engagementRate: totalImpressions > 0 ? totalEngagements / totalImpressions : 0,
        totalFollowersGained,
      },
      daily: aggregatedDaily,
      platforms: Object.fromEntries(
        this.platforms.map((p) => [
          p,
          {
            followers: platformData[p].followers,
            totalImpressions: platformData[p].daily.reduce((s, d) => s + d.impressions, 0),
            totalEngagements: platformData[p].daily.reduce((s, d) => s + d.engagements, 0),
            followersGained: platformData[p].daily.reduce((s, d) => s + d.followersGained, 0),
          },
        ])
      ),
      topPosts: [
        { platform: 'instagram', content: 'Product launch announcement', engagements: 3420, impressions: 45200 },
        { platform: 'linkedin', content: 'Industry thought leadership article', engagements: 1890, impressions: 28400 },
        { platform: 'twitter', content: 'Customer success story thread', engagements: 1240, impressions: 32100 },
        { platform: 'facebook', content: 'Behind-the-scenes video', engagements: 2100, impressions: 38700 },
      ],
    };
  }

  _generatePlatformData(platform, startDate, days) {
    const baseMetrics = {
      facebook: { followers: 24500, impressionBase: 5000, engagementMult: 0.035 },
      twitter: { followers: 18200, impressionBase: 8000, engagementMult: 0.022 },
      linkedin: { followers: 12800, impressionBase: 3000, engagementMult: 0.045 },
      instagram: { followers: 31400, impressionBase: 6000, engagementMult: 0.055 },
    };

    const base = baseMetrics[platform];
    const daily = [];

    for (let i = 0; i <= days; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      const dayOfWeek = date.getDay();
      const weekendFactor = dayOfWeek === 0 || dayOfWeek === 6 ? 0.65 : 1.0;
      const noise = 0.7 + Math.random() * 0.6;

      const impressions = Math.round(base.impressionBase * weekendFactor * noise);
      const engagements = Math.round(impressions * base.engagementMult * (0.8 + Math.random() * 0.4));
      const followersGained = Math.round(5 + Math.random() * 20);

      daily.push({
        date: this.formatDate(date),
        impressions,
        engagements,
        followersGained,
      });
    }

    return { followers: base.followers, daily };
  }
}

module.exports = SocialMediaConnector;
