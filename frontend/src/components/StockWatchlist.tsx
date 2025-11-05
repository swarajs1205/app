import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { useStockSSE } from '../hooks/useStockSSE';
import { useStockPrices, useRemoveFromWatchlist } from '../hooks/useStockQueries';
import { useQueryClient } from '@tanstack/react-query';
import { formatCurrency, formatPercentage, getPriceColor, StockPrice, StockUpdate } from '../config/api';
import { useWatchlist } from '../providers/WatchlistProvider';

interface WatchlistItem {
  symbol: string;
  price: number;
  previousPrice?: number;
  change?: number;
  changePercent?: number;
  version: number;
}

interface StockWatchlistProps {
  symbols: string[];
  onSymbolPress?: (symbol: string) => void;
}

export const StockWatchlist = React.memo(function StockWatchlist({ symbols, onSymbolPress }: StockWatchlistProps) {
  const [refreshing, setRefreshing] = useState(false);
  const queryClient = useQueryClient();
  const { removeFromWatchlist } = useWatchlist();

  // Track previous prices for change calculation
  const previousPricesRef = React.useRef<Record<string, number>>({});

  // SSE hook for real-time updates
  const { connectionState, lastUpdate, error } = useStockSSE({
    symbols,
    onUpdate: (updates: StockUpdate) => {
      // Invalidate queries to trigger refetch with stale-while-revalidate
      Object.keys(updates).forEach(symbol => {
        queryClient.invalidateQueries({ queryKey: ['stockPrices', symbol] });
      });

      // Update previous prices
      Object.entries(updates).forEach(([symbol, data]) => {
        if (previousPricesRef.current[symbol]) {
          previousPricesRef.current[symbol] = data.price;
        }
      });
    },
  });

  // Fetch stock prices
  const { data: pricesData, isLoading, error: fetchError } = useStockPrices(symbols);

  // Merge SSE updates with cached data
  const watchlistItems = useMemo<WatchlistItem[]>(() => {
    if (!pricesData) return [];

    return symbols.map(symbol => {
      const cached = pricesData[symbol];
      const sseUpdate = lastUpdate?.[symbol];
      
      // Use SSE data if available and newer, otherwise use cached
      const currentData = sseUpdate && sseUpdate.version > (cached?.version || 0)
        ? sseUpdate
        : cached;

      if (!currentData) {
        return {
          symbol,
          price: 0,
          version: 0,
        };
      }

      const previousPrice = previousPricesRef.current[symbol] || currentData.price;
      const change = currentData.price - previousPrice;
      const changePercent = (change / previousPrice) * 100;

      // Update previous price
      if (!previousPricesRef.current[symbol]) {
        previousPricesRef.current[symbol] = currentData.price;
      }

      return {
        symbol,
        price: currentData.price,
        previousPrice,
        change,
        changePercent,
        version: currentData.version,
      };
    }).filter(item => item.price > 0);
  }, [symbols, pricesData, lastUpdate]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await queryClient.refetchQueries({ queryKey: ['stockPrices'] });
    } finally {
      setRefreshing(false);
    }
  }, [queryClient]);

  const handleRemove = useCallback((symbol: string) => {
    removeFromWatchlist(symbol);
  }, [removeFromWatchlist]);

  const renderItem = React.useCallback(({ item }: { item: WatchlistItem }) => {
    const color = item.previousPrice ? getPriceColor(item.price, item.previousPrice) : '#6b7280';
    
    return (
      <TouchableOpacity
        style={styles.item}
        onPress={() => onSymbolPress?.(item.symbol)}
        activeOpacity={0.7}
      >
        <View style={styles.itemLeft}>
          <Text style={styles.symbol}>{item.symbol}</Text>
          <Text style={styles.price}>{formatCurrency(item.price)}</Text>
        </View>
        <View style={styles.itemRight}>
          {item.change !== undefined && item.changePercent !== undefined && (
            <>
              <Text style={[styles.change, { color }]}>
                {formatPercentage(item.changePercent)}
              </Text>
              <Text style={[styles.changeAmount, { color }]}>
                {item.change >= 0 ? '+' : ''}{formatCurrency(item.change)}
              </Text>
            </>
          )}
          <TouchableOpacity
            style={styles.removeButton}
            onPress={() => handleRemove(item.symbol)}
          >
            <Text style={styles.removeButtonText}>×</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  }, [onSymbolPress, handleRemove]);

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.connectionStatus}>
        <View style={[styles.statusDot, { backgroundColor: getStatusColor(connectionState) }]} />
        <Text style={styles.statusText}>{connectionState}</Text>
      </View>
    </View>
  );

  // Show error state if both SSE and fetch fail
  if (error || fetchError) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.connectionStatus}>
            <View style={[styles.statusDot, { backgroundColor: '#ef4444' }]} />
            <Text style={styles.statusText}>Error</Text>
          </View>
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>Unable to load stocks</Text>
          <Text style={styles.errorMessage}>
            {error?.message || fetchError?.message || 'Connection failed'}
          </Text>
          <Text style={styles.errorHint}>
            Make sure the backend server is running on port 3000
          </Text>
          <Text style={styles.errorHint}>
            If using a physical device, update API_BASE_URL in config/api.ts
          </Text>
          <TouchableOpacity style={styles.retryButton} onPress={onRefresh}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (isLoading && watchlistItems.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.connectionStatus}>
            <View style={[styles.statusDot, { backgroundColor: '#f59e0b' }]} />
            <Text style={styles.statusText}>Loading...</Text>
          </View>
        </View>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#3b82f6" />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={watchlistItems}
        renderItem={renderItem}
        keyExtractor={(item) => item.symbol}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No stocks in watchlist</Text>
          </View>
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
});

function getStatusColor(state: string): string {
  switch (state) {
    case 'connected':
      return '#10b981';
    case 'connecting':
      return '#f59e0b';
    case 'error':
      return '#ef4444';
    default:
      return '#6b7280';
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  connectionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    color: '#6b7280',
    textTransform: 'capitalize',
  },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    marginBottom: 8,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
  },
  itemLeft: {
    flex: 1,
  },
  symbol: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  price: {
    fontSize: 16,
    color: '#374151',
  },
  itemRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  change: {
    fontSize: 14,
    fontWeight: '600',
  },
  changeAmount: {
    fontSize: 12,
  },
  removeButton: {
    marginTop: 4,
    padding: 4,
    minWidth: 24,
    alignItems: 'center',
  },
  removeButtonText: {
    fontSize: 20,
    color: '#ef4444',
    fontWeight: 'bold',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 16,
  },
  errorHint: {
    fontSize: 12,
    color: '#9ca3af',
    textAlign: 'center',
    marginBottom: 8,
  },
  retryButton: {
    marginTop: 16,
    backgroundColor: '#3b82f6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#6b7280',
  },
});

