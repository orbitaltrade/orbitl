import { useState, useEffect, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";

interface LivePriceUpdate {
  type: "price" | "connected";
  symbol?: string;
  price?: number;
  volume?: number;
  timestamp?: number;
  isLive?: boolean;
}

export function useLiveData() {
  const [isLive, setIsLive] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    let eventSource: EventSource | null = null;
    let reconnectTimeout: NodeJS.Timeout;

    const connect = () => {
      eventSource = new EventSource("/api/data/stream");

      eventSource.onmessage = (event) => {
        try {
          const data: LivePriceUpdate = JSON.parse(event.data);
          
          if (data.type === "connected") {
            setIsLive(data.isLive || false);
          } else if (data.type === "price" && data.symbol) {
            setLastUpdate(new Date());
            // Invalidate stocks query to refresh with new price
            queryClient.invalidateQueries({ queryKey: ["/api/stocks"] });
          }
        } catch (e) {
          // Ignore parse errors
        }
      };

      eventSource.onerror = () => {
        setIsLive(false);
        eventSource?.close();
        // Reconnect after 5 seconds
        reconnectTimeout = setTimeout(connect, 5000);
      };
    };

    connect();

    return () => {
      eventSource?.close();
      clearTimeout(reconnectTimeout);
    };
  }, [queryClient]);

  const forceRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["/api/stocks"] });
    setLastUpdate(new Date());
  }, [queryClient]);

  return { isLive, lastUpdate, forceRefresh };
}
