# Real-Time Stock Trading Dashboard

A comprehensive React Native application built with Expo that displays live market data using Server-Sent Events (SSE) with sophisticated caching strategies.

## Features

### Core Features

1. **SSE Integration** ✅
   - Custom `useStockSSE` hook with automatic reconnection
   - Exponential backoff retry strategy
   - Connection state management

2. **Caching Strategies** ✅
   - Smart prefetching for related stocks
   - Background refetch with market hours awareness
   - Query invalidation on SSE updates
   - Stale-while-revalidate pattern

3. **Real-Time Data Synchronization** ✅
   - Stock Watchlist with live price updates
   - Percentage change indicators
   - Color-coded gains/losses
   - Pull-to-refresh functionality
   - Optimistic updates

4. **Conflict Resolution** ✅
   - Version-based conflict resolution
   - Timestamp fallback
   - Visual stale data indicators

5. **Live Order Book** ✅
   - Real-time bid/ask prices
   - Efficient rendering with FlashList
   - Throttled updates
   - Memoized components

6. **Performance Optimization** ✅
   - Proper memoization with React.memo
   - Request deduplication
   - Batch API calls
   - Structural sharing in React Query

7. **Offline-First Architecture** ✅
   - Mutation queue when offline
   - Automatic replay when back online
   - Offline indicator
   - Conflict resolution for offline changes

## Project Structure

```
twocents/
├── backend/              # Node.js/Express backend
│   ├── src/
│   │   ├── sse.js       # SSE endpoint handler
│   │   ├── rest.js      # REST API endpoints
│   │   └── stockData.js # Stock data simulation
│   └── index.js         # Server entry point
│
└── twocentsfrontend/     # React Native Expo app
    ├── app/              # Expo Router pages
    │   ├── (tabs)/       # Tab navigation
    │   └── stock/        # Stock detail pages
    ├── src/
    │   ├── components/   # React components
    │   ├── hooks/        # Custom hooks
    │   ├── config/       # Configuration
    │   ├── providers/    # Context providers
    │   └── utils/        # Utility functions
    └── package.json
```

## Setup Instructions

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Start the server:
```bash
npm start
# or for development with auto-reload:
npm run dev
```

The backend will run on `http://localhost:3000`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd twocentsfrontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the Expo development server:
```bash
npm start
```

4. Run on your preferred platform:
```bash
# iOS Simulator
npm run ios

# Android Emulator
npm run android

# Web
npm run web
```

## Configuration

### API Configuration

Update the API base URL in `twocentsfrontend/src/config/api.ts`:

```typescript
export const API_BASE_URL = __DEV__ 
  ? 'http://localhost:3000'  // For iOS Simulator/Android Emulator
  // For physical device, use your machine's IP:
  // ? 'http://192.168.1.XXX:3000'
```

**Note**: When testing on a physical device, replace `localhost` with your machine's local IP address.

## API Endpoints

### SSE Endpoints
- `GET /api/stocks/sse?symbols=AAPL,GOOGL` - Real-time stock price updates

### REST Endpoints
- `GET /api/stocks/prices?symbols=AAPL,GOOGL` - Get current stock prices
- `GET /api/stocks/:symbol/history?days=30` - Get historical data
- `GET /api/stocks/:symbol/orderbook` - Get order book
- `GET /api/portfolio` - Get user portfolio
- `POST /api/watchlist` - Add stock to watchlist
- `DELETE /api/watchlist/:symbol` - Remove stock from watchlist

## Key Components

### `useStockSSE`
Custom hook that manages SSE connections with:
- Automatic reconnection with exponential backoff
- Connection state tracking
- Proper cleanup on unmount

### `StockWatchlist`
Component that displays:
- Real-time price updates via SSE
- Percentage change indicators
- Color-coded gains/losses
- Pull-to-refresh
- Optimistic updates

### `LiveOrderBook`
Component that shows:
- Real-time bid/ask prices
- Efficient rendering with FlashList
- Throttled updates for performance

### `useOfflineStatus`
Hook that provides:
- Offline status detection
- Mutation queue management
- Automatic replay when back online

## Performance Optimizations

1. **Memoization**: Components are wrapped with `React.memo` to prevent unnecessary re-renders
2. **Request Deduplication**: Multiple requests for the same data are deduplicated
3. **Batching**: Stock price requests are batched into single API calls
4. **FlashList**: Used for efficient list rendering
5. **Throttling**: High-frequency updates are throttled

## Offline Support

The app implements an offline-first architecture:
- Mutations are queued when offline
- Queued actions are automatically replayed when back online
- Visual indicator shows offline status and queue length
- Conflict resolution handles offline changes

## Testing

1. Start the backend server
2. Start the Expo app
3. Navigate to the Watchlist tab to see real-time updates
4. Tap on a stock to see details and order book
5. Test offline mode by disabling network connectivity

## Technologies Used

- **Frontend**:
  - React Native (Expo)
  - TypeScript
  - TanStack Query (React Query)
  - FlashList
  - Expo Router

- **Backend**:
  - Node.js
  - Express
  - Server-Sent Events (SSE)
  - CORS
  - Compression

## Future Enhancements

- [ ] Real-time collaborative watchlist with CRDT
- [ ] WebSocket support as alternative to SSE
- [ ] Chart visualization for historical data
- [ ] User authentication
- [ ] Portfolio management
- [ ] Push notifications for price alerts

## License

ISC

