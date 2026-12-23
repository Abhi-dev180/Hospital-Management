import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import API_URL from '../config/api';

const getWebSocketUrl = () =>
  API_URL.replace(/^http:\/\//i, 'ws://').replace(/^https:\/\//i, 'wss://');

export const buildQueueChannel = (hospitalId, department = 'all') => {
  if (!hospitalId) return 'opd:global';
  const cleanDept = String(department || 'all').trim().toLowerCase() || 'all';
  return `opd:${String(hospitalId).trim()}:${cleanDept}`;
};

/**
 * Custom React hook to manage OPD Queue WebSocket connections,
 * channel subscriptions, message dispatch, and auto-reconnection.
 */
export function useQueueSocket({
  channel = null,
  hospitalId = null,
  department = 'all',
  onMessage = null,
  onEvent = null,
  autoConnect = true,
  maxReconnectAttempts = 10,
  heartbeatMs = 25000
} = {}) {
  const activeChannel = useMemo(
    () => channel || buildQueueChannel(hospitalId, department),
    [channel, hospitalId, department]
  );

  const [status, setStatus] = useState(autoConnect ? 'connecting' : 'disconnected');
  const [lastMessage, setLastMessage] = useState(null);
  const [reconnectCount, setReconnectCount] = useState(0);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  const wsRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const heartbeatTimerRef = useRef(null);
  const attemptsRef = useRef(0);
  const manualCloseRef = useRef(false);
  const pendingQueueRef = useRef([]);
  const eventListenersRef = useRef(new Map());

  const onMessageRef = useRef(onMessage);
  const onEventRef = useRef(onEvent);
  const activeChannelRef = useRef(activeChannel);

  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    activeChannelRef.current = activeChannel;
  }, [activeChannel]);

  const clearTimers = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (heartbeatTimerRef.current) {
      clearInterval(heartbeatTimerRef.current);
      heartbeatTimerRef.current = null;
    }
  }, []);

  const rawSend = useCallback((payload) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }, []);

  const flushPending = useCallback(() => {
    if (!pendingQueueRef.current.length) return;
    const queued = [...pendingQueueRef.current];
    pendingQueueRef.current = [];
    queued.forEach((msg) => {
      if (!rawSend(msg)) {
        pendingQueueRef.current.push(msg);
      }
    });
  }, [rawSend]);

  const sendMessage = useCallback(
    (type, data = {}, targetChannel = activeChannelRef.current) => {
      const payload = {
        type,
        channel: targetChannel,
        data: { ...data, channel: data?.channel || targetChannel }
      };
      if (!rawSend(payload)) {
        pendingQueueRef.current.push(payload);
        return false;
      }
      return true;
    },
    [rawSend]
  );

  const subscribe = useCallback((eventType, handler) => {
    if (!eventType || typeof handler !== 'function') return () => {};
    if (!eventListenersRef.current.has(eventType)) {
      eventListenersRef.current.set(eventType, new Set());
    }
    eventListenersRef.current.get(eventType).add(handler);
    return () => {
      const set = eventListenersRef.current.get(eventType);
      if (set) set.delete(handler);
    };
  }, []);

  const connect = useCallback(() => {
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    manualCloseRef.current = false;
    clearTimers();
    setStatus(attemptsRef.current > 0 ? 'reconnecting' : 'connecting');

    try {
      const ws = new WebSocket(getWebSocketUrl());
      wsRef.current = ws;

      ws.onopen = () => {
        attemptsRef.current = 0;
        setReconnectCount(0);
        setStatus('connected');

        rawSend({
          type: 'SUBSCRIBE_CHANNEL',
          data: {
            channel: activeChannelRef.current,
            hospitalId,
            department
          }
        });
        flushPending();

        if (heartbeatMs > 0) {
          heartbeatTimerRef.current = setInterval(() => {
            rawSend({ type: 'PING', data: { channel: activeChannelRef.current } });
          }, heartbeatMs);
        }
      };

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data || '{}');
          if (!parsed || parsed.type === 'PONG') return;

          // Ignore messages targeted strictly at a different channel
          if (
            parsed.channel &&
            activeChannelRef.current !== 'opd:global' &&
            parsed.channel !== activeChannelRef.current
          ) {
            return;
          }

          setLastMessage(parsed);
          if (typeof onMessageRef.current === 'function') {
            onMessageRef.current(parsed);
          }
          if (typeof onEventRef.current === 'function') {
            onEventRef.current(parsed.type, parsed.data, parsed);
          }

          const handlers = eventListenersRef.current.get(parsed.type);
          if (handlers) {
            handlers.forEach((cb) => cb(parsed.data, parsed));
          }
        } catch {
          // Ignore non-JSON frames
        }
      };

      ws.onclose = () => {
        clearTimers();
        wsRef.current = null;
        if (manualCloseRef.current) {
          setStatus('disconnected');
          return;
        }
        if (attemptsRef.current >= maxReconnectAttempts) {
          setStatus('disconnected');
          return;
        }

        attemptsRef.current += 1;
        setReconnectCount(attemptsRef.current);
        setStatus('reconnecting');

        const baseDelay = Math.min(1000 * 2 ** (attemptsRef.current - 1), 15000);
        const jitter = Math.floor(Math.random() * 400);
        reconnectTimerRef.current = setTimeout(() => {
          connect();
        }, baseDelay + jitter);
      };

      ws.onerror = () => {
        // Close triggers exponential-backoff reconnect via onclose
      };
    } catch {
      setStatus('disconnected');
    }
  }, [clearTimers, department, flushPending, heartbeatMs, hospitalId, maxReconnectAttempts, rawSend]);

  const disconnect = useCallback(() => {
    manualCloseRef.current = true;
    clearTimers();
    if (wsRef.current) {
      try {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          rawSend({ type: 'UNSUBSCRIBE_CHANNEL', data: { channel: activeChannelRef.current } });
        }
        wsRef.current.close();
      } catch {
        // Ignore close errors
      }
      wsRef.current = null;
    }
    setStatus('disconnected');
  }, [clearTimers, rawSend]);

  // Connect on mount when autoConnect enabled
  useEffect(() => {
    if (autoConnect) {
      connect();
    }
    return () => {
      disconnect();
    };
  }, [autoConnect, connect, disconnect]);

  // Re-subscribe cleanly when channel / hospital / department changes
  useEffect(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      rawSend({
        type: 'SUBSCRIBE_CHANNEL',
        data: { channel: activeChannel, hospitalId, department }
      });
    }
    return () => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        rawSend({
          type: 'UNSUBSCRIBE_CHANNEL',
          data: { channel: activeChannel }
        });
      }
    };
  }, [activeChannel, department, hospitalId, rawSend]);

  // Browser online/offline awareness
  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      if (autoConnect && (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN)) {
        attemptsRef.current = 0;
        connect();
      }
    };
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [autoConnect, connect]);

  return {
    channel: activeChannel,
    status,
    isConnected: status === 'connected',
    isReconnecting: status === 'reconnecting',
    isOffline,
    reconnectCount,
    lastMessage,
    connect,
    disconnect,
    sendMessage,
    subscribe
  };
}

export default useQueueSocket;
