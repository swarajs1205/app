import { useQuery, useMutation, useQueryClient, UseQueryOptions } from '@tanstack/react-query';
import { API_ENDPOINTS, StockPrice, HistoricalData, OrderBook, PortfolioHolding } from '../config/api';

// Request deduplication map
const pendingRequests = new Map<string, Promise<any>>();

async function fetchWithDedup<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  if (pendingRequests.has(key)) {
    return pendingRequests.get(key)!;
  }

  const promise = fetcher().finally(() => {
    pendingRequests.delete(key);
  });

  pendingRequests.set(key, promise);
  return promise;
}

// API functions
async function fetchStockPrices(symbols: string[]): Promise<Record<string, StockPrice>> {
  try {
    const symbolsParam = symbols.join(',');
    const response = await fetch(`${API_ENDPOINTS.PRICES}?symbols=${symbolsParam}`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: Failed to fetch stock prices`);
    }
    return response.json();
  } catch (error) {
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new Error('Network error: Unable to connect to server. Make sure backend is running.');
    }
    throw error;
  }
}

async function fetchHistoricalData(symbol: string, days: number = 30): Promise<HistoricalData[]> {
  const response = await fetch(`${API_ENDPOINTS.HISTORY(symbol)}?days=${days}`);
  if (!response.ok) throw new Error('Failed to fetch historical data');
  return response.json();
}

async function fetchOrderBook(symbol: string): Promise<OrderBook> {
  const response = await fetch(`${API_ENDPOINTS.ORDERBOOK(symbol)}`);
  if (!response.ok) throw new Error('Failed to fetch order book');
  return response.json();
}

async function fetchPortfolio(): Promise<PortfolioHolding[]> {
  const response = await fetch(API_ENDPOINTS.PORTFOLIO);
  if (!response.ok) throw new Error('Failed to fetch portfolio');
  return response.json();
}

async function addToWatchlist(symbol: string): Promise<{ success: boolean; symbol: string }> {
  const response = await fetch(API_ENDPOINTS.WATCHLIST, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ symbol }),
  });
  if (!response.ok) throw new Error('Failed to add to watchlist');
  return response.json();
}

async function removeFromWatchlist(symbol: string): Promise<{ success: boolean; symbol: string }> {
  const response = await fetch(`${API_ENDPOINTS.WATCHLIST}/${symbol}`, {
    method: 'DELETE',
  });
  if (!response.ok) throw new Error('Failed to remove from watchlist');
  return response.json();
}

// React Query hooks
export function useStockPrices(symbols: string[], options?: Partial<UseQueryOptions<Record<string, StockPrice>>>) {
  return useQuery({
    queryKey: ['stockPrices', symbols.sort().join(',')],
    queryFn: () => fetchWithDedup(`prices-${symbols.join(',')}`, () => fetchStockPrices(symbols)),
    enabled: symbols.length > 0,
    staleTime: 1000, // Very short stale time since we have SSE
    ...options,
  });
}

export function useHistoricalData(symbol: string, days: number = 30) {
  return useQuery({
    queryKey: ['historicalData', symbol, days],
    queryFn: () => fetchWithDedup(`history-${symbol}-${days}`, () => fetchHistoricalData(symbol, days)),
    enabled: !!symbol,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function useOrderBook(symbol: string, refetchInterval?: number) {
  return useQuery({
    queryKey: ['orderBook', symbol],
    queryFn: () => fetchWithDedup(`orderbook-${symbol}`, () => fetchOrderBook(symbol)),
    enabled: !!symbol,
    refetchInterval: refetchInterval || 2000, // Default 2 seconds
    staleTime: 1000,
  });
}

export function usePortfolio() {
  return useQuery({
    queryKey: ['portfolio'],
    queryFn: () => fetchWithDedup('portfolio', fetchPortfolio),
    staleTime: 30 * 1000, // 30 seconds
  });
}

export function useAddToWatchlist() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: addToWatchlist,
    onSuccess: (data) => {
      // Optimistically update watchlist
      queryClient.setQueryData(['watchlist'], (old: string[] = []) => {
        if (!old.includes(data.symbol)) {
          return [...old, data.symbol];
        }
        return old;
      });
    },
  });
}

export function useRemoveFromWatchlist() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: removeFromWatchlist,
    onSuccess: (data) => {
      // Optimistically update watchlist
      queryClient.setQueryData(['watchlist'], (old: string[] = []) => {
        return old.filter(s => s !== data.symbol);
      });
    },
  });
}

// Prefetching utilities
export function usePrefetchStock() {
  const queryClient = useQueryClient();

  return (symbol: string) => {
    // Prefetch stock price
    queryClient.prefetchQuery({
      queryKey: ['stockPrices', symbol],
      queryFn: () => fetchStockPrices([symbol]),
    });

    // Prefetch historical data
    queryClient.prefetchQuery({
      queryKey: ['historicalData', symbol, 30],
      queryFn: () => fetchHistoricalData(symbol, 30),
    });

    // Prefetch order book
    queryClient.prefetchQuery({
      queryKey: ['orderBook', symbol],
      queryFn: () => fetchOrderBook(symbol),
    });
  };
}

// Batch fetching utility
export async function batchFetchStockPrices(symbols: string[]): Promise<Record<string, StockPrice>> {
  // If symbols exceed batch size, split into chunks
  const BATCH_SIZE = 10;
  const batches: string[][] = [];
  
  for (let i = 0; i < symbols.length; i += BATCH_SIZE) {
    batches.push(symbols.slice(i, i + BATCH_SIZE));
  }

  const results = await Promise.all(
    batches.map(batch => fetchStockPrices(batch))
  );

  return Object.assign({}, ...results);
}

