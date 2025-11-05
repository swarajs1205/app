const express = require('express');
const cors = require('cors');
const compression = require('compression');
const { createStockSSE, getStockPrices } = require('./src/sse');
const { createRESTRoutes, setGetStockPrices } = require('./src/rest');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(compression());
app.use(express.json());

// Set up shared state
setGetStockPrices(getStockPrices);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// SSE endpoints
app.get('/api/stocks/sse', createStockSSE());

// REST endpoints
createRESTRoutes(app);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

