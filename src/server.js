require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const DataAggregator = require('./services/data-aggregator');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

const aggregator = new DataAggregator();

// Initialize all connectors on startup
aggregator.connectAll().then(() => {
  console.log('All data source connectors initialized');
});

/**
 * GET /api/dashboard
 * Returns the full synthesized dashboard data.
 * Query params: startDate, endDate (YYYY-MM-DD)
 */
app.get('/api/dashboard', async (req, res) => {
  try {
    const dateRange = {
      startDate: req.query.startDate || undefined,
      endDate: req.query.endDate || undefined,
    };
    const data = await aggregator.fetchAll(dateRange);
    res.json(data);
  } catch (err) {
    console.error('Dashboard fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

/**
 * GET /api/source/:name
 * Returns raw data from a specific source connector.
 */
app.get('/api/source/:name', async (req, res) => {
  try {
    const connector = aggregator.connectors.find((c) => c.name === req.params.name);
    if (!connector) {
      return res.status(404).json({ error: `Source "${req.params.name}" not found` });
    }
    const dateRange = {
      startDate: req.query.startDate || undefined,
      endDate: req.query.endDate || undefined,
    };
    const data = await connector.fetchData(dateRange);
    res.json(data);
  } catch (err) {
    console.error(`Source fetch error (${req.params.name}):`, err);
    res.status(500).json({ error: `Failed to fetch data from ${req.params.name}` });
  }
});

/**
 * GET /api/sources
 * Lists all available data source connectors.
 */
app.get('/api/sources', (req, res) => {
  res.json({
    sources: aggregator.connectors.map((c) => ({
      name: c.name,
      connected: c.connected,
    })),
  });
});

app.listen(PORT, () => {
  console.log(`Marketing Dashboard server running on http://localhost:${PORT}`);
});

module.exports = app;
