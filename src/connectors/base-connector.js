/**
 * Base connector class that all data source connectors extend.
 * Provides a standard interface for fetching, transforming, and
 * normalizing marketing data from any external platform.
 */
class BaseConnector {
  constructor(name, config = {}) {
    this.name = name;
    this.config = config;
    this.connected = false;
  }

  async connect() {
    this.connected = true;
  }

  async disconnect() {
    this.connected = false;
  }

  async fetchData(dateRange) {
    throw new Error(`fetchData() not implemented for ${this.name}`);
  }

  normalizeDateRange(dateRange) {
    const now = new Date();
    const defaults = {
      startDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30),
      endDate: now,
    };
    return {
      startDate: dateRange?.startDate ? new Date(dateRange.startDate) : defaults.startDate,
      endDate: dateRange?.endDate ? new Date(dateRange.endDate) : defaults.endDate,
    };
  }

  formatDate(date) {
    return date.toISOString().split('T')[0];
  }

  buildTimeSeries(startDate, endDate, dataPoints, valueKey) {
    const series = [];
    const current = new Date(startDate);
    let idx = 0;
    while (current <= endDate) {
      const dateStr = this.formatDate(current);
      const point = dataPoints.find((d) => d.date === dateStr);
      series.push({
        date: dateStr,
        value: point ? point[valueKey] : 0,
      });
      current.setDate(current.getDate() + 1);
      idx++;
    }
    return series;
  }
}

module.exports = BaseConnector;
