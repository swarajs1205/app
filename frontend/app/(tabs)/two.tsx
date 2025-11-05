import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { LiveOrderBook } from '../../src/components/LiveOrderBook';
import { useLocalSearchParams } from 'expo-router';

export default function OrderBookScreen() {
  const params = useLocalSearchParams();
  const symbol = (params.symbol as string) || 'AAPL';

  return (
    <View style={styles.container}>
      <LiveOrderBook symbol={symbol} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
});
