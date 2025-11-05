import { useState, useEffect, useCallback } from 'react';
import NetInfo from '@react-native-community/netinfo';

interface OfflineQueueItem {
  id: string;
  type: 'mutation' | 'query';
  action: () => Promise<any>;
  timestamp: number;
}

class OfflineQueue {
  private queue: OfflineQueueItem[] = [];
  private listeners: Set<() => void> = new Set();

  add(item: OfflineQueueItem) {
    this.queue.push(item);
    this.notifyListeners();
  }

  remove(id: string) {
    this.queue = this.queue.filter(item => item.id !== id);
    this.notifyListeners();
  }

  getAll(): OfflineQueueItem[] {
    return [...this.queue];
  }

  clear() {
    this.queue = [];
    this.notifyListeners();
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners() {
    this.listeners.forEach(listener => listener());
  }
}

export const offlineQueue = new OfflineQueue();

export function useOfflineStatus() {
  const [isOffline, setIsOffline] = useState(false);
  const [queueLength, setQueueLength] = useState(0);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsOffline(!state.isConnected);
    });

    const queueUnsubscribe = offlineQueue.subscribe(() => {
      setQueueLength(offlineQueue.getAll().length);
    });

    return () => {
      unsubscribe();
      queueUnsubscribe();
    };
  }, []);

  return { isOffline, queueLength };
}

export function useOfflineMutation<T>(
  mutationFn: () => Promise<T>,
  options?: {
    onSuccess?: (data: T) => void;
    onError?: (error: Error) => void;
  }
) {
  const { isOffline } = useOfflineStatus();

  return useCallback(async () => {
    if (isOffline) {
      // Queue the mutation
      const id = `mutation-${Date.now()}-${Math.random()}`;
      offlineQueue.add({
        id,
        type: 'mutation',
        action: mutationFn,
        timestamp: Date.now(),
      });
      return;
    }

    try {
      const result = await mutationFn();
      options?.onSuccess?.(result);
      return result;
    } catch (error) {
      options?.onError?.(error instanceof Error ? error : new Error('Unknown error'));
      throw error;
    }
  }, [isOffline, mutationFn, options]);
}

export async function replayOfflineQueue() {
  const items = offlineQueue.getAll();
  const results = await Promise.allSettled(
    items.map(item => item.action())
  );

  // Remove successfully executed items
  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      offlineQueue.remove(items[index].id);
    }
  });

  return results;
}

