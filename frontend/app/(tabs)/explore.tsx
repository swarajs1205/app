import React, { useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useStockPrices } from '../../src/hooks/useStockQueries';
import { usePrefetchStock } from '../../src/hooks/useStockQueries';
import { useWatchlist } from '../../src/providers/WatchlistProvider';
import { formatCurrency, formatPercentage, getPriceColor } from '../../src/config/api';

// 20 stocks for exploration
const EXPLORE_STOCKS = [
  'AAPL', 'GOOGL', 'MSFT', 'AMZN', 'TSLA', 'META', 'NVDA', 'NFLX',
  'JPM', 'V', 'JNJ', 'WMT', 'MA', 'PG', 'UNH', 'HD', 'DIS', 'BAC', 'XOM', 'VZ'
];

interface ExploreItem {
  symbol: string;
  price: number;
  change?: number;
  changePercent?: number;
}

export default function ExploreScreen() {
  const router = useRouter();
  const prefetchStock = usePrefetchStock();
  const { addToWatchlist, isInWatchlist } = useWatchlist();
  const { data: pricesData, isLoading } = useStockPrices(EXPLORE_STOCKS);

  const exploreItems = React.useMemo<ExploreItem[]>(() => {
    if (!pricesData) return [];

    return EXPLORE_STOCKS.map(symbol => {
      const stockData = pricesData[symbol];
      if (!stockData) {
        return {
          symbol,
          price: 0,
        };
      }

      // Calculate change (simplified - using current price as baseline)
      const change = stockData.price * (Math.random() - 0.5) * 0.05; // Random change for demo
      const changePercent = (change / stockData.price) * 100;

      return {
        symbol,
        price: stockData.price,
        change,
        changePercent,
      };
    }).filter(item => item.price > 0);
  }, [pricesData]);

  const handleStockPress = useCallback((symbol: string) => {
    prefetchStock(symbol);
    router.push(`/stock/${symbol}`);
  }, [prefetchStock, router]);

  const handleAddToWatchlist = useCallback((symbol: string, event: any) => {
    event?.stopPropagation();
    addToWatchlist(symbol);
  }, [addToWatchlist]);

  const renderItem = useCallback(({ item }: { item: ExploreItem }) => {
    const color = item.change !== undefined ? getPriceColor(item.price, item.price - (item.change || 0)) : '#6b7280';
    const isAdded = isInWatchlist(item.symbol);

    return (
      <TouchableOpacity
        style={styles.item}
        onPress={() => handleStockPress(item.symbol)}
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
            style={[styles.addButton, isAdded && styles.addButtonAdded]}
            onPress={(e) => handleAddToWatchlist(item.symbol, e)}
            disabled={isAdded}
          >
            <Text style={[styles.addButtonText, isAdded && styles.addButtonTextAdded]}>
              {isAdded ? '✓ Added' : '+ Add'}
            </Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  }, [handleStockPress, handleAddToWatchlist, isInWatchlist]);

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Explore Stocks</Text>
        <Text style={styles.subheaderText}>Discover and add stocks to your watchlist</Text>
      </View>
      <FlatList
        data={exploreItems}
        renderItem={renderItem}
        keyExtractor={(item) => item.symbol}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No stocks available</Text>
          </View>
        }
      />
    </View>
  );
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
  header: {
    padding: 16,
    backgroundColor: '#f9fafb',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  subheaderText: {
    fontSize: 14,
    color: '#6b7280',
  },
  listContent: {
    padding: 16,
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
  addButton: {
    marginTop: 4,
    backgroundColor: '#3b82f6',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 6,
    minWidth: 70,
    alignItems: 'center',
  },
  addButtonAdded: {
    backgroundColor: '#10b981',
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  addButtonTextAdded: {
    color: '#ffffff',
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

