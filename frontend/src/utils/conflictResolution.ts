import { StockPrice, StockUpdate } from '../config/api';

export interface DataVersion {
  version: number;
  timestamp: number;
}

export interface VersionedStockPrice extends StockPrice, DataVersion {}

export interface ConflictResolution {
  resolved: boolean;
  data: StockPrice | null;
  conflictType: 'version' | 'timestamp' | 'none';
}

/**
 * Resolves conflicts between SSE data and cached data
 * Uses version numbers for conflict resolution
 */
export function resolveConflict(
  sseData: VersionedStockPrice,
  cachedData: VersionedStockPrice | null
): ConflictResolution {
  if (!cachedData) {
    return {
      resolved: true,
      data: sseData,
      conflictType: 'none',
    };
  }

  // Version-based resolution (preferred)
  if (sseData.version > cachedData.version) {
    return {
      resolved: true,
      data: sseData,
      conflictType: 'version',
    };
  }

  if (sseData.version < cachedData.version) {
    return {
      resolved: true,
      data: cachedData,
      conflictType: 'version',
    };
  }

  // Timestamp-based fallback
  if (sseData.timestamp > cachedData.timestamp) {
    return {
      resolved: true,
      data: sseData,
      conflictType: 'timestamp',
    };
  }

  // No conflict, use cached
  return {
    resolved: true,
    data: cachedData,
    conflictType: 'none',
  };
}

/**
 * Checks if data is stale based on timestamp
 */
export function isDataStale(data: StockPrice, staleThresholdMs: number = 5000): boolean {
  return Date.now() - data.timestamp > staleThresholdMs;
}

/**
 * Merges SSE updates with existing data, resolving conflicts
 */
export function mergeStockUpdates(
  existing: Record<string, VersionedStockPrice>,
  updates: StockUpdate
): Record<string, VersionedStockPrice> {
  const merged = { ...existing };

  Object.entries(updates).forEach(([symbol, update]) => {
    const existingData = existing[symbol];
    const resolution = resolveConflict(update as VersionedStockPrice, existingData || null);
    
    if (resolution.resolved && resolution.data) {
      merged[symbol] = resolution.data as VersionedStockPrice;
    }
  });

  return merged;
}

