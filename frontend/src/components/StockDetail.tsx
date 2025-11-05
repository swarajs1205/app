import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { useStockPrices } from '../hooks/useStockQueries';
import { formatCurrency, StockPrice } from '../config/api';
import { LiveOrderBook } from './LiveOrderBook';
import { StockChart } from './StockChart';
import { useWatchlist } from '../providers/WatchlistProvider';

interface StockDetailProps {
  symbol: string;
  onBack?: () => void;
}

export const StockDetail = React.memo(function StockDetail({ symbol, onBack }: StockDetailProps) {
  const { addToWatchlist, removeFromWatchlist, isInWatchlist } = useWatchlist();
  const { data: prices, isLoading } = useStockPrices([symbol]);

  const stockPrice = prices?.[symbol];
  const inWatchlist = isInWatchlist(symbol);

  const handleToggleWatchlist = useCallback(() => {
    if (inWatchlist) {
      removeFromWatchlist(symbol);
      Alert.alert('Success', `${symbol} removed from watchlist`);
    } else {
      addToWatchlist(symbol);
      Alert.alert('Success', `${symbol} added to watchlist`);
    }
  }, [symbol, inWatchlist, addToWatchlist, removeFromWatchlist]);

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {stockPrice && (
          <View style={styles.priceContainer}>
            <Text style={styles.price}>{formatCurrency(stockPrice.price)}</Text>
            <Text style={styles.volume}>Volume: {stockPrice.volume.toLocaleString()}</Text>
            <Text style={styles.timestamp}>
              Updated: {new Date(stockPrice.timestamp).toLocaleTimeString()}
            </Text>
          </View>
        )}

        <StockChart symbol={symbol} />

        <TouchableOpacity
          style={[styles.addButton, inWatchlist && styles.removeButton]}
          onPress={handleToggleWatchlist}
        >
          <Text style={styles.addButtonText}>
            {inWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}
          </Text>
        </TouchableOpacity>

        <View style={styles.orderBookContainer}>
          <LiveOrderBook symbol={symbol} />
        </View>
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  backButton: {
    marginRight: 16,
  },
  backButtonText: {
    fontSize: 16,
    color: '#3b82f6',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
  },
  priceContainer: {
    padding: 24,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    marginBottom: 24,
  },
  price: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  volume: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  timestamp: {
    fontSize: 12,
    color: '#9ca3af',
  },
  addButton: {
    backgroundColor: '#3b82f6',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 24,
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  removeButton: {
    backgroundColor: '#ef4444',
  },
});
