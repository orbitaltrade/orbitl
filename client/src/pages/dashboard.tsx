import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/header";
import { ChronoTrigger } from "@/components/chrono-trigger";
import { MissionPacks } from "@/components/mission-packs";
import { FlightCommander } from "@/components/flight-commander";
import { StockTable } from "@/components/stock-table";
import { StockSearch } from "@/components/stock-search";
import { WatchlistPanel } from "@/components/watchlist-panel";
import { PositionsPanel } from "@/components/positions-panel";
import { TradeModal } from "@/components/trade-modal";
import { StockPreviewModal } from "@/components/stock-preview-modal";
import { MissionReport } from "@/components/mission-report";
import { BreakingNews } from "@/components/breaking-news";
import { SettingsModal } from "@/components/settings-modal";
import { TechnicalPlayModal } from "@/components/technical-play-modal";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useLiveData } from "@/hooks/use-live-data";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { 
  MarketStatus, 
  Stock, 
  MissionPack, 
  WatchlistItem, 
  SimulatedTrade,
  Position,
  AiInsight
} from "@shared/schema";

export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const { isLive, lastUpdate } = useLiveData();
  const [selectedPack, setSelectedPack] = useState<string | null>("lotto");
  const [tradeStock, setTradeStock] = useState<Stock | null>(null);
  const [previewStock, setPreviewStock] = useState<Stock | null>(null);
  const [technicalPlayStock, setTechnicalPlayStock] = useState<Stock | null>(null);
  const [currentTime, setCurrentTime] = useState("");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const { data: marketStatus, isLoading: isStatusLoading } = useQuery<MarketStatus>({
    queryKey: ["/api/market/status"],
    refetchInterval: 30000,
  });

  const { data: missionPacks = [] } = useQuery<MissionPack[]>({
    queryKey: ["/api/mission-packs"],
  });

  const { data: stocks = [], isLoading: isStocksLoading } = useQuery<Stock[]>({
    queryKey: ["/api/stocks", selectedPack],
    queryFn: async () => {
      const url = selectedPack ? `/api/stocks?pack=${selectedPack}` : "/api/stocks";
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch stocks");
      return res.json();
    },
    enabled: !!selectedPack,
  });

  const { data: allStocks = [] } = useQuery<Stock[]>({
    queryKey: ["/api/stocks"],
    queryFn: async () => {
      const res = await fetch("/api/stocks", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch stocks");
      return res.json();
    },
  });

  const { data: watchlist = [] } = useQuery<WatchlistItem[]>({
    queryKey: ["/api/watchlist"],
  });

  const { data: trades = [] } = useQuery<SimulatedTrade[]>({
    queryKey: ["/api/trades"],
  });

  const { data: positions = [] } = useQuery<Position[]>({
    queryKey: ["/api/positions"],
  });

  const [closingPositionId, setClosingPositionId] = useState<string | null>(null);

  interface Portfolio {
    id: string;
    balance: number;
    initialBalance: number;
    bustAt: string | null;
  }

  const { data: portfolio } = useQuery<Portfolio>({
    queryKey: ["/api/portfolio"],
  });

  // Flight Commander uses selected pack's top stock
  // If a pack is selected but has no stocks, show "no missions available"
  const packHasNoStocks = selectedPack && stocks.length === 0;
  const topStockForInsight = stocks.length > 0 ? stocks[0] : null;
  const topStockId = topStockForInsight?.id || null;
  
  const { data: insight, isLoading: isInsightLoading } = useQuery<AiInsight | null>({
    queryKey: ["/api/insight", topStockId, selectedPack],
    queryFn: async () => {
      if (!topStockId) return null;
      const res = await fetch(`/api/insight?stockId=${topStockId}`, { credentials: "include" });
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!topStockId && !packHasNoStocks,
  });

  const addToWatchlistMutation = useMutation({
    mutationFn: async (stockId: string) => {
      return apiRequest("POST", "/api/watchlist", { stockId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/watchlist"] });
      toast({
        title: "Added to Watchlist",
        description: "Stock has been added to your watchlist.",
      });
    },
  });

  const removeFromWatchlistMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/watchlist/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/watchlist"] });
      toast({
        title: "Removed from Watchlist",
        description: "Stock has been removed from your watchlist.",
      });
    },
  });

  const openPositionMutation = useMutation({
    mutationFn: async (data: { stockId: string; type: "long" | "short"; shares: number }) => {
      return apiRequest("POST", "/api/positions", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/positions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/portfolio"] });
      setTradeStock(null);
      toast({
        title: "Position Opened",
        description: "Your position is now active. Close it anytime to realize P&L.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Open Position",
        description: error.message || "Insufficient balance or error occurred.",
        variant: "destructive",
      });
    },
  });

  const closePositionMutation = useMutation({
    mutationFn: async (id: string) => {
      setClosingPositionId(id);
      return apiRequest("POST", `/api/positions/${id}/close`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/positions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/trades"] });
      queryClient.invalidateQueries({ queryKey: ["/api/portfolio"] });
      setClosingPositionId(null);
      toast({
        title: "Position Closed",
        description: "Your position has been closed and P&L recorded.",
      });
    },
    onError: () => {
      setClosingPositionId(null);
      toast({
        title: "Failed to Close Position",
        description: "An error occurred while closing the position.",
        variant: "destructive",
      });
    },
  });

  const resetPortfolioMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/portfolio/reset", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/positions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/trades"] });
      queryClient.invalidateQueries({ queryKey: ["/api/portfolio"] });
      toast({
        title: "Portfolio Reset",
        description: "Your portfolio has been reset to $10,000.",
      });
    },
  });

  const handleSelectPack = useCallback((packId: string) => {
    setSelectedPack(packId);
  }, []);

  const handleAddToWatchlist = useCallback((stockId: string) => {
    addToWatchlistMutation.mutate(stockId);
  }, [addToWatchlistMutation]);

  const handleRemoveFromWatchlist = useCallback((id: string) => {
    removeFromWatchlistMutation.mutate(id);
  }, [removeFromWatchlistMutation]);

  const handleToggleWatchlist = useCallback((stockId: string) => {
    const watchlistEntry = watchlist.find((w) => w.stockId === stockId);
    if (watchlistEntry) {
      removeFromWatchlistMutation.mutate(watchlistEntry.id);
    } else {
      addToWatchlistMutation.mutate(stockId);
    }
  }, [watchlist, addToWatchlistMutation, removeFromWatchlistMutation]);

  const handleStockPreview = useCallback((stock: Stock) => {
    setPreviewStock(stock);
  }, []);

  const handleWatchlistTrade = useCallback((item: WatchlistItem) => {
    setTradeStock(item.stock);
  }, []);

  const handleViewTechnicalPlay = useCallback((stock: Stock) => {
    setTechnicalPlayStock(stock);
  }, []);

  const handleOpenPosition = useCallback(
    (stockId: string, type: "long" | "short", shares: number) => {
      openPositionMutation.mutate({ stockId, type, shares });
    },
    [openPositionMutation]
  );

  const handleClosePosition = useCallback(
    (id: string) => {
      closePositionMutation.mutate(id);
    },
    [closePositionMutation]
  );

  const handleResetPortfolio = useCallback(() => {
    resetPortfolioMutation.mutate();
  }, [resetPortfolioMutation]);

  const defaultStatus: MarketStatus = {
    phase: "fueling",
    statusText: "Scanning for Gaps",
    description: "Loading market data...",
    timeRemaining: "--:--:--",
    actionsEnabled: { watchlist: true, trade: false },
  };

  const status = marketStatus || defaultStatus;
  const watchlistIds = watchlist.map((w) => w.stockId);

  return (
    <div className="min-h-screen bg-background">
      <Header 
        currentTime={currentTime} 
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <main className="container mx-auto px-4 py-6 pb-16 space-y-6 max-w-7xl">
        <ChronoTrigger status={status} />

        <MissionPacks
          packs={missionPacks}
          selectedPack={selectedPack}
          onSelectPack={handleSelectPack}
        />

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <FlightCommander 
              insight={insight || null} 
              isLoading={isInsightLoading}
              noMissionsAvailable={!!packHasNoStocks}
              selectedPackName={missionPacks.find(p => p.id === selectedPack)?.name}
            />
            
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  {status.phase === "closed" ? (
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-slate-500"></span>
                      <span className="text-slate-400">Closed</span>
                    </span>
                  ) : isLive ? (
                    <span className="flex items-center gap-1.5">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                      </span>
                      <span className="text-green-500 font-medium">LIVE</span>
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-yellow-500"></span>
                      <span className="text-yellow-500">Delayed</span>
                    </span>
                  )}
                </div>
                {lastUpdate && (
                  <span>
                    Updated: {lastUpdate.toLocaleTimeString()}
                  </span>
                )}
              </div>
              <div className="mb-4">
                <p className="text-xs text-muted-foreground mb-2">Search for any stock outside the recommendations:</p>
                <StockSearch onStockFound={(stock) => setPreviewStock(stock)} />
              </div>
              <StockTable
                stocks={stocks}
                marketPhase={status.phase}
                watchlist={watchlistIds}
                onToggleWatchlist={handleToggleWatchlist}
                onSimulateTrade={handleStockPreview}
                onViewTechnicalPlay={handleViewTechnicalPlay}
                isLoading={isStocksLoading}
              />
            </div>
          </div>

          <div className="space-y-6">
            <PositionsPanel
              positions={positions}
              stocks={stocks}
              onClosePosition={handleClosePosition}
              isClosing={closingPositionId || undefined}
            />

            <WatchlistPanel
              items={watchlist}
              onRemove={handleRemoveFromWatchlist}
              onSelect={handleWatchlistTrade}
            />

            <MissionReport
              trades={trades}
              portfolio={portfolio || null}
              isVisible={true}
              onResetPortfolio={handleResetPortfolio}
              isResetting={resetPortfolioMutation.isPending}
            />
          </div>
        </div>
      </main>

      <TradeModal
        stock={tradeStock}
        isOpen={!!tradeStock}
        onClose={() => setTradeStock(null)}
        onSubmit={handleOpenPosition}
        isPending={openPositionMutation.isPending}
        balance={portfolio?.balance}
      />

      <StockPreviewModal
        stock={previewStock}
        isOpen={!!previewStock}
        onClose={() => setPreviewStock(null)}
        onToggleWatchlist={handleToggleWatchlist}
        isInWatchlist={previewStock ? watchlistIds.includes(previewStock.id) : false}
        isPending={addToWatchlistMutation.isPending}
      />

      <BreakingNews />

      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)}
      />

      <TechnicalPlayModal
        stock={technicalPlayStock}
        isOpen={technicalPlayStock !== null}
        onClose={() => setTechnicalPlayStock(null)}
        onTrade={(stock) => {
          setTechnicalPlayStock(null);
          setTradeStock(stock);
        }}
        canTrade={status.phase === "liftoff" || status.phase === "orbit"}
      />
    </div>
  );
}
