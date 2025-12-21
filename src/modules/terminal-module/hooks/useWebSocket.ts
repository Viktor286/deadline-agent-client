import { useState, useEffect, useRef, useCallback } from 'react';
import { ClientMessage, ServerMessage } from '../types/messages';
import { useDebugLogger } from './useDebugLogger';

export function useWebSocket(url: string, onMessage: (msg: ServerMessage) => void) {
  const [status, setStatus] = useState<string>("Connecting…");
  const wsRef = useRef<WebSocket | null>(null);
  const { logUI } = useDebugLogger();
  const reconnectTimeoutRef = useRef<number>(0);
  const reconnectAttempts = useRef<number>(0);

  useEffect(() => {
    let isUnmounted = false;

    const connect = () => {
      if (isUnmounted) return;

      // In development, connect directly to backend server
      // In production, use same host with /ws path
      const isDev = import.meta.env.DEV;
      const wsUrl = isDev
        ? 'ws://localhost:3001/ws'
        : `${location.protocol === "https:" ? "wss:" : "ws:"}//${location.host}/ws`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.addEventListener("open", () => {
        setStatus("Connected");
        logUI("ws.open", wsUrl);
        reconnectAttempts.current = 0; // Reset reconnect attempts on successful connection
      });

      ws.addEventListener("close", () => {
        setStatus("Disconnected");
        logUI("ws.close");

        // Attempt to reconnect with exponential backoff
        if (!isUnmounted && reconnectAttempts.current < 5) {
          const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 5000);
          reconnectAttempts.current++;
          setStatus(`Reconnecting (${reconnectAttempts.current}/5)...`);
          reconnectTimeoutRef.current = window.setTimeout(connect, delay);
        }
      });

      ws.addEventListener("error", (e) => {
        setStatus("Error");
        logUI("ws.error", e);
      });

      ws.addEventListener("message", (event) => {
        try {
          const msg = JSON.parse(event.data) as ServerMessage;
          logUI("ws.message", msg);
          onMessage(msg);
        } catch (e) {
          console.error("Bad message", e, event.data);
        }
      });
    };

    connect();

    return () => {
      isUnmounted = true;
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      wsRef.current?.close();
    };
  }, [url, onMessage, logUI]);

  const send = useCallback((message: ClientMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
      logUI("ws.send", message);
    }
  }, [logUI]);

  return { status, send, connected: status === "Connected" };
}
