const stockData = require('./stockData');

// We need to access stock prices from SSE module
// Create a shared state or import function
let getStockPricesFn = null;

function setGetStockPrices(fn) {
  getStockPricesFn = fn;
}

function getStockPrices() {
  return getStockPricesFn ? getStockPricesFn() : {};
}

// Cache for historical data
const historicalCache = new Map();

// Generate historical data
function generateHistoricalData(symbol, days = 30) {
  const basePrice = stockData[symbol]?.basePrice || 100;
  const data = [];
  const now = Date.now();
  
  for (let i = days; i >= 0; i--) {
    const date = new Date(now - i * 24 * 60 * 60 * 1000);
    const volatility = 0.05;
    const change = (Math.random() - 0.5) * 2 * volatility;
    const price = basePrice * (1 + change * (i / days));
    
    data.push({
      date: date.toISOString(),
      open: price * (1 + (Math.random() - 0.5) * 0.01),
      high: price * (1 + Math.random() * 0.02),
      low: price * (1 - Math.random() * 0.02),
      close: price,
      volume: Math.floor(Math.random() * 1000000),
    });
  }
  
  return data;
}

function createRESTRoutes(app) {
  // Get current prices for multiple symbols
  app.get('/api/stocks/prices', (req, res) => {
    const symbols = req.query.symbols 
      ? req.query.symbols.split(',').filter(s => s.trim())
      : Object.keys(getStockPrices());

    const prices = getStockPrices();
    const result = {};
    
    symbols.forEach(symbol => {
      if (prices[symbol]) {
        result[symbol] = prices[symbol];
      }
    });

    res.set('ETag', `"${Date.now()}"`);
    res.json(result);
  });

  // Get historical data
  app.get('/api/stocks/:symbol/history', (req, res) => {
    const { symbol } = req.params;
    const days = parseInt(req.query.days) || 30;

    const cacheKey = `${symbol}-${days}`;
    const cached = historicalCache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < 60000) {
      res.set('ETag', `"${cached.timestamp}"`);
      return res.json(cached.data);
    }

    const data = generateHistoricalData(symbol, days);
    historicalCache.set(cacheKey, { data, timestamp: Date.now() });
    
    res.set('ETag', `"${Date.now()}"`);
    res.json(data);
  });

  // Get user portfolio
  app.get('/api/portfolio', (req, res) => {
    // Simulate user portfolio
    const portfolio = [
      { symbol: 'AAPL', shares: 10, avgPrice: 150.50 },
      { symbol: 'GOOGL', shares: 5, avgPrice: 2500.00 },
      { symbol: 'MSFT', shares: 15, avgPrice: 350.75 },
    ];

    const prices = getStockPrices();
    const enriched = portfolio.map(holding => {
      const current = prices[holding.symbol];
      const currentPrice = current?.price || holding.avgPrice;
      const totalValue = currentPrice * holding.shares;
      const totalCost = holding.avgPrice * holding.shares;
      const gainLoss = totalValue - totalCost;
      const gainLossPercent = ((gainLoss / totalCost) * 100);

      return {
        ...holding,
        currentPrice,
        totalValue,
        totalCost,
        gainLoss,
        gainLossPercent,
      };
    });

    res.json(enriched);
  });

  // Add stock to watchlist
  app.post('/api/watchlist', (req, res) => {
    const { symbol } = req.body;
    
    if (!symbol || typeof symbol !== 'string') {
      return res.status(400).json({ error: 'Invalid symbol' });
    }

    // In a real app, this would save to database
    res.json({ success: true, symbol, message: 'Added to watchlist' });
  });

  // Remove stock from watchlist
  app.delete('/api/watchlist/:symbol', (req, res) => {
    const { symbol } = req.params;
    
    // In a real app, this would remove from database
    res.json({ success: true, symbol, message: 'Removed from watchlist' });
  });

  // Get order book
  app.get('/api/stocks/:symbol/orderbook', (req, res) => {
    const { symbol } = req.params;
    const prices = getStockPrices();
    const current = prices[symbol];

    if (!current) {
      return res.status(404).json({ error: 'Symbol not found' });
    }

    // Generate realistic bid/ask spread
    const spread = current.price * 0.001; // 0.1% spread
    const bids = [];
    const asks = [];

    for (let i = 0; i < 10; i++) {
      bids.push({
        price: current.price - spread - (i * spread * 0.5),
        quantity: Math.floor(Math.random() * 1000) + 100,
      });
      
      asks.push({
        price: current.price + spread + (i * spread * 0.5),
        quantity: Math.floor(Math.random() * 1000) + 100,
      });
    }

    res.json({
      symbol,
      bids: bids.reverse(),
      asks,
      timestamp: Date.now(),
    });
  }
  );
}

module.exports = { createRESTRoutes, setGetStockPrices };

