import React, { useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { useOrderBook } from '../hooks/useStockQueries';
import { formatCurrency, throttle, OrderBookEntry } from '../config/api';

interface LiveOrderBookProps {
  symbol: string;
  throttleMs?: number;
}

export const LiveOrderBook = React.memo(function LiveOrderBook({ 
  symbol, 
  throttleMs = 100 
}: LiveOrderBookProps) {
  const { data: orderBook, isLoading, error } = useOrderBook(symbol, 2000);

  // Throttled update handler (though FlashList handles this efficiently)
  const handleUpdate = useCallback(
    throttle(() => {
      // FlashList automatically handles updates efficiently
    }, throttleMs),
    [throttleMs]
  );

  const renderBid = useCallback(({ item }: { item: OrderBookEntry }) => (
    <View style={styles.orderRow}>
      <Text style={[styles.price, styles.bidPrice]}>{formatCurrency(item.price)}</Text>
      <Text style={styles.quantity}>{item.quantity.toLocaleString()}</Text>
    </View>
  ), []);

  const renderAsk = useCallback(({ item }: { item: OrderBookEntry }) => (
    <View style={styles.orderRow}>
      <Text style={styles.quantity}>{item.quantity.toLocaleString()}</Text>
      <Text style={[styles.price, styles.askPrice]}>{formatCurrency(item.price)}</Text>
    </View>
  ), []);

  const bids = useMemo(() => orderBook?.bids || [], [orderBook?.bids]);
  const asks = useMemo(() => orderBook?.asks || [], [orderBook?.asks]);

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>Failed to load order book</Text>
      </View>
    );
  }

  if (!orderBook) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Order Book - {symbol}</Text>
      
      <View style={styles.orderBookContainer}>
        <View style={styles.sideContainer}>
          <Text style={styles.sideTitle}>Bids</Text>
          <FlatList
            data={bids}
            renderItem={renderBid}
            keyExtractor={(item, index) => `bid-${index}-${item.price}`}
            scrollEnabled={false}
          />
        </View>

        <View style={styles.sideContainer}>
          <Text style={styles.sideTitle}>Asks</Text>
          <FlatList
            data={asks}
            renderItem={renderAsk}
            keyExtractor={(item, index) => `ask-${index}-${item.price}`}
            scrollEnabled={false}
          />
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#ffffff',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#111827',
  },
  orderBookContainer: {
    flexDirection: 'row',
    gap: 16,
  },
  sideContainer: {
    flex: 1,
  },
  sideTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: '#6b7280',
  },
  orderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  price: {
    fontSize: 12,
    fontWeight: '500',
  },
  bidPrice: {
    color: '#10b981',
  },
  askPrice: {
    color: '#ef4444',
  },
  quantity: {
    fontSize: 12,
    color: '#6b7280',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 14,
  },
});

