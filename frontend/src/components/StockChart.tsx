import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { useHistoricalData } from '../hooks/useStockQueries';
import { formatCurrency } from '../config/api';
import { ActivityIndicator } from 'react-native';

interface StockChartProps {
  symbol: string;
  height?: number;
}

const screenWidth = Dimensions.get('window').width;

export const StockChart = React.memo(function StockChart({ 
  symbol, 
  height = 220 
}: StockChartProps) {
  const { data: historicalData, isLoading } = useHistoricalData(symbol, 30);

  const chartData = useMemo(() => {
    if (!historicalData || historicalData.length === 0) {
      return {
        labels: [],
        datasets: [
          {
            data: [],
            color: (opacity = 1) => `rgba(59, 130, 246, ${opacity})`,
            strokeWidth: 2,
          },
        ],
      };
    }

    // Get last 7 days for better visualization
    const recentData = historicalData.slice(-7);
    const labels = recentData.map((item, index) => {
      const date = new Date(item.date);
      return index === 0 || index === recentData.length - 1
        ? date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        : '';
    });

    const prices = recentData.map(item => item.close);

    return {
      labels,
      datasets: [
        {
          data: prices,
          color: (opacity = 1) => {
            const firstPrice = prices[0];
            const lastPrice = prices[prices.length - 1];
            // Green if price went up, red if down
            return lastPrice >= firstPrice
              ? `rgba(16, 185, 129, ${opacity})` // green
              : `rgba(239, 68, 68, ${opacity})`; // red
          },
          strokeWidth: 2,
        },
      ],
      legend: [`${symbol} - 7 Days`],
    };
  }, [historicalData, symbol]);

  if (isLoading) {
    return (
      <View style={[styles.container, { height }]}>
        <ActivityIndicator size="small" color="#3b82f6" />
      </View>
    );
  }

  if (!historicalData || historicalData.length === 0) {
    return (
      <View style={[styles.container, { height }]}>
        <Text style={styles.noDataText}>No chart data available</Text>
      </View>
    );
  }

  const minPrice = Math.min(...chartData.datasets[0].data);
  const maxPrice = Math.max(...chartData.datasets[0].data);
  const priceRange = maxPrice - minPrice;
  const yAxisSuffix = priceRange > 100 ? 'k' : '';

  return (
    <View style={styles.container}>
      <Text style={styles.chartTitle}>Price History (7 Days)</Text>
      <LineChart
        data={chartData}
        width={screenWidth - 32}
        height={height}
        yAxisLabel="$"
        yAxisSuffix={yAxisSuffix}
        chartConfig={{
          backgroundColor: '#ffffff',
          backgroundGradientFrom: '#ffffff',
          backgroundGradientTo: '#ffffff',
          decimalPlaces: 2,
          color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
          labelColor: (opacity = 1) => `rgba(107, 114, 128, ${opacity})`,
          style: {
            borderRadius: 16,
          },
          propsForDots: {
            r: '4',
            strokeWidth: '2',
            stroke: '#3b82f6',
          },
          propsForBackgroundLines: {
            strokeDasharray: '',
            stroke: '#e5e7eb',
            strokeWidth: 1,
          },
        }}
        bezier
        style={styles.chart}
        withInnerLines={false}
        withOuterLines={true}
        withVerticalLines={false}
        withHorizontalLines={true}
        withShadow={false}
      />
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Low</Text>
          <Text style={styles.statValue}>{formatCurrency(minPrice)}</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>High</Text>
          <Text style={styles.statValue}>{formatCurrency(maxPrice)}</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Change</Text>
          <Text style={[
            styles.statValue,
            { color: chartData.datasets[0].data[chartData.datasets[0].data.length - 1] >= chartData.datasets[0].data[0] 
              ? '#10b981' 
              : '#ef4444' }
          ]}>
            {formatCurrency(chartData.datasets[0].data[chartData.datasets[0].data.length - 1] - chartData.datasets[0].data[0])}
          </Text>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  noDataText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    padding: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
});

