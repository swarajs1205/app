import { Platform } from 'react-native';

// API Configuration
// For physical devices, replace 'localhost' with your computer's IP address
// Find your IP: Windows (ipconfig), Mac/Linux (ifconfig)
// For Android Emulator, use: 'http://10.0.2.2:3000'
// For iOS Simulator, localhost works fine

const getBaseURL = () => {
  if (__DEV__) {
    // For Android Emulator
    if (Platform.OS === 'android') {
      // You can change this to your computer's IP if using physical device
     return 'http://10.17.143.242:3000';
      // return 'http://10.0.2.2:3000'; // Android Emulator
    }
    // For iOS Simulator or Web
    return 'http://localhost:3000';
  }
  return 'https://your-production-api.com';
};

export const API_BASE_URL = getBaseURL();

export const API_ENDPOINTS = {
  SSE: `${API_BASE_URL}/api/stocks/sse`,
  PRICES: `${API_BASE_URL}/api/stocks/prices`,
  HISTORY: (symbol: string) => `${API_BASE_URL}/api/stocks/${symbol}/history`,
  ORDERBOOK: (symbol: string) => `${API_BASE_URL}/api/stocks/${symbol}/orderbook`,
  PORTFOLIO: `${API_BASE_URL}/api/portfolio`,
  WATCHLIST: `${API_BASE_URL}/api/watchlist`,
} as const;

// Types
export interface StockPrice {
  price: number;
  volume: number;
  timestamp: number;
  version: number;
}

export interface StockUpdate {
  [symbol: string]: StockPrice;
}

export interface HistoricalData {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface OrderBookEntry {
  price: number;
  quantity: number;
}

export interface OrderBook {
  symbol: string;
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
  timestamp: number;
}

export interface PortfolioHolding {
  symbol: string;
  shares: number;
  avgPrice: number;
  currentPrice?: number;
  totalValue?: number;
  totalCost?: number;
  gainLoss?: number;
  gainLossPercent?: number;
}

export type ConnectionState = 'connecting' | 'connected' | 'disconnected' | 'error';

// Utility functions
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatPercentage(value: number): string {
  const sign = value >= 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

export function getPriceColor(current: number, previous: number): string {
  if (current > previous) return '#10b981'; // green
  if (current < previous) return '#ef4444'; // red
  return '#6b7280'; // gray
}

export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;
  return function (this: any, ...args: Parameters<T>) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout;
  return function (this: any, ...args: Parameters<T>) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func.apply(this, args), delay);
  };
}

