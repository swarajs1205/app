const stockData = require('./stockData');

// Store active connections
const connections = new Map();

// Simulate realistic stock price changes
function generatePriceChange(currentPrice) {
  const volatility = 0.02; // 2% max change
  const change = (Math.random() - 0.5) * 2 * volatility * currentPrice;
  return Math.max(0.01, currentPrice + change);
}

// Initialize stock prices
let stockPrices = {};
const symbols = ['AAPL', 'GOOGL', 'MSFT', 'AMZN', 'TSLA', 'META', 'NVDA', 'NFLX', 
  'JPM', 'V', 'JNJ', 'WMT', 'MA', 'PG', 'UNH', 'HD', 'DIS', 'BAC', 'XOM', 'VZ'];

symbols.forEach(symbol => {
  stockPrices[symbol] = {
    price: stockData[symbol]?.basePrice || 100 + Math.random() * 900,
    volume: Math.floor(Math.random() * 1000000),
    timestamp: Date.now(),
    version: 1,
  };
});

// Update stock prices periodically
setInterval(() => {
  symbols.forEach(symbol => {
    const current = stockPrices[symbol];
    stockPrices[symbol] = {
      price: generatePriceChange(current.price),
      volume: current.volume + Math.floor(Math.random() * 10000),
      timestamp: Date.now(),
      version: current.version + 1,
    };
  });

  // Broadcast updates to all connected clients
  connections.forEach((clientSymbols, res) => {
    const updates = {};
    clientSymbols.forEach(symbol => {
      if (stockPrices[symbol]) {
        updates[symbol] = stockPrices[symbol];
      }
    });

    if (Object.keys(updates).length > 0) {
      res.write(`data: ${JSON.stringify(updates)}\n\n`);
    }
  });
}, 1000); // Update every second

function createStockSSE() {
  return (req, res) => {
    const symbols = req.query.symbols 
      ? req.query.symbols.split(',').filter(s => s.trim())
      : [];

    if (symbols.length === 0) {
      return res.status(400).json({ error: 'At least one symbol required' });
    }

    // Set headers for SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering

    // Store connection
    connections.set(res, new Set(symbols));

    // Send initial data
    const initialData = {};
    symbols.forEach(symbol => {
      if (stockPrices[symbol]) {
        initialData[symbol] = stockPrices[symbol];
      }
    });
    res.write(`data: ${JSON.stringify(initialData)}\n\n`);

    // Handle client disconnect
    req.on('close', () => {
      connections.delete(res);
      res.end();
    });

    // Keep connection alive
    const keepAlive = setInterval(() => {
      res.write(': keepalive\n\n');
    }, 30000);

    req.on('close', () => {
      clearInterval(keepAlive);
    });
  };
}

// Export current stock prices for REST API
function getStockPrices() {
  return { ...stockPrices };
}

module.exports = { createStockSSE, getStockPrices };

