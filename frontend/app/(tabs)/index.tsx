import React, { useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import { StockWatchlist } from '../../src/components/StockWatchlist';
import { useRouter } from 'expo-router';
import { usePrefetchStock } from '../../src/hooks/useStockQueries';
import { useWatchlist } from '../../src/providers/WatchlistProvider';

export default function HomeScreen() {
  const router = useRouter();
  const prefetchStock = usePrefetchStock();
  const { watchlist } = useWatchlist();

  const handleSymbolPress = useCallback((symbol: string) => {
    // Prefetch related data before navigation
    prefetchStock(symbol);
    router.push(`/stock/${symbol}`);
  }, [prefetchStock, router]);

  return (
    <View style={styles.container}>
      <StockWatchlist 
        symbols={watchlist} 
        onSymbolPress={handleSymbolPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
});
