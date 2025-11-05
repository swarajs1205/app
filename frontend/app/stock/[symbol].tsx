import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { StockDetail } from '../../src/components/StockDetail';

export default function StockDetailScreen() {
  const params = useLocalSearchParams();
  const symbol = params.symbol as string;

  if (!symbol) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>No symbol provided</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <StockDetail symbol={symbol} />
    </ScrollView>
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
  errorText: {
    color: '#ef4444',
    fontSize: 16,
  },
});

