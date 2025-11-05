import { useState, useEffect, useRef, useCallback } from 'react';
import { ConnectionState, StockUpdate, API_ENDPOINTS } from '../config/api';

interface UseStockSSEOptions {
  symbols: string[];
  onUpdate?: (updates: StockUpdate) => void;
  onError?: (error: Error) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  reconnectInterval?: number;
  maxReconnectAttempts?: number;
}

interface UseStockSSEReturn {
  connectionState: ConnectionState;
  lastUpdate: StockUpdate | null;
  error: Error | null;
  reconnect: () => void;
  disconnect: () => void;
}

// Polyfill for EventSource in React Native
declare global {
  interface EventSource {
    close(): void;
    onopen: ((event: MessageEvent) => void) | null;
    onmessage: ((event: MessageEvent) => void) | null;
    onerror: ((event: Event) => void) | null;
  }
}

// Simple EventSource polyfill for React Native
class EventSourcePolyfill {
  private url: string;
  private xhr: XMLHttpRequest | null = null;
  private closed = false;
  public onopen: ((event: MessageEvent) => void) | null = null;
  public onmessage: ((event: MessageEvent) => void) | null = null;
  public onerror: ((event: Event) => void) | null = null;

  constructor(url: string) {
    this.url = url;
    this.connect();
  }

  private connect() {
    if (this.closed) return;

    this.xhr = new XMLHttpRequest();
    this.xhr.open('GET', this.url, true);
    this.xhr.setRequestHeader('Accept', 'text/event-stream');
    this.xhr.setRequestHeader('Cache-Control', 'no-cache');

    this.xhr.onreadystatechange = () => {
      if (this.xhr?.readyState === XMLHttpRequest.HEADERS_RECEIVED) {
        if (this.xhr.status === 200) {
          this.onopen?.({} as MessageEvent);
        }
      }
    };

    let buffer = '';
    this.xhr.onprogress = () => {
      if (this.xhr && !this.closed) {
        buffer += this.xhr.responseText;
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        lines.forEach(line => {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            this.onmessage?.({ data } as MessageEvent);
          }
        });
      }
    };

    this.xhr.onerror = () => {
      if (!this.closed) {
        this.onerror?.({} as Event);
      }
    };

    this.xhr.onloadend = () => {
      if (!this.closed) {
        this.onerror?.({} as Event);
      }
    };

    this.xhr.send();
  }

  close() {
    this.closed = true;
    if (this.xhr) {
      this.xhr.abort();
      this.xhr = null;
    }
  }
}

// Use native EventSource if available, otherwise use polyfill
const createEventSource = (url: string): EventSource => {
  if (typeof EventSource !== 'undefined') {
    return new EventSource(url);
  }
  return new EventSourcePolyfill(url) as any;
};

export function useStockSSE(options: UseStockSSEOptions): UseStockSSEReturn {
  const {
    symbols,
    onUpdate,
    onError,
    onConnect,
    onDisconnect,
    reconnectInterval: baseInterval = 1000,
    maxReconnectAttempts = Infinity,
  } = options;

  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [lastUpdate, setLastUpdate] = useState<StockUpdate | null>(null);
  const [error, setError] = useState<Error | null>(null);

  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const symbolsRef = useRef(symbols);

  // Update symbols ref when it changes
  useEffect(() => {
    symbolsRef.current = symbols;
  }, [symbols]);

  const connect = useCallback(() => {
    // Clean up existing connection
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    if (symbolsRef.current.length === 0) {
      setConnectionState('disconnected');
      return;
    }

    setConnectionState('connecting');
    setError(null);

    try {
      const url = `${API_ENDPOINTS.SSE}?symbols=${symbolsRef.current.join(',')}`;
      const eventSource = createEventSource(url);

      eventSource.onopen = () => {
        setConnectionState('connected');
        reconnectAttemptsRef.current = 0;
        onConnect?.();
      };

      eventSource.onmessage = (event) => {
        try {
          const data: StockUpdate = JSON.parse(event.data);
          setLastUpdate(data);
          onUpdate?.(data);
        } catch (err) {
          const error = err instanceof Error ? err : new Error('Failed to parse SSE data');
          setError(error);
          onError?.(error);
        }
      };

      eventSource.onerror = (err) => {
        setConnectionState('error');
        const error = new Error('SSE connection error');
        setError(error);
        onError?.(error);

        // Attempt reconnect with exponential backoff
        if (reconnectAttemptsRef.current < maxReconnectAttempts) {
          const delay = baseInterval * Math.pow(2, reconnectAttemptsRef.current);
          reconnectAttemptsRef.current += 1;

          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, delay);
        } else {
          setConnectionState('disconnected');
        }

        eventSource.close();
      };

      eventSourceRef.current = eventSource;
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to create SSE connection');
      setError(error);
      setConnectionState('error');
      onError?.(error);
    }
  }, [baseInterval, maxReconnectAttempts, onConnect, onError, onUpdate]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    setConnectionState('disconnected');
    reconnectAttemptsRef.current = 0;
    onDisconnect?.();
  }, [onDisconnect]);

  const reconnect = useCallback(() => {
    disconnect();
    reconnectAttemptsRef.current = 0;
    connect();
  }, [connect, disconnect]);

  // Connect when symbols change
  useEffect(() => {
    if (symbols.length > 0) {
      connect();
    } else {
      disconnect();
    }

    return () => {
      disconnect();
    };
  }, [symbols.join(',')]); // Only reconnect if symbols actually change

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, []);

  return {
    connectionState,
    lastUpdate,
    error,
    reconnect,
    disconnect,
  };
}
