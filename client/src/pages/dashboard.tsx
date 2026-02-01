import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/header";
import { ChronoTrigger } from "@/components/chrono-trigger";
import { MissionPacks } from "@/components/mission-packs";
import { FlightCommander } from "@/components/flight-commander";
import { MissionControl } from "@/components/mission-control";
import { StockTable } from "@/components/stock-table";
import { StockSearch } from "@/components/stock-search";
import { WatchlistPanel } from "@/components/watchlist-panel";
import { TopMoonshots } from "@/components/top-moonshots";
import { PreMarketMovers } from "@/components/premarket-movers";
import { StockPreviewModal } from "@/components/stock-preview-modal";
import { BreakingNews } from "@/components/breaking-news";
import { SettingsModal } from "@/components/settings-modal";
import { TechnicalPlayModal } from "@/components/technical-play-modal";
import { TutorialModal } from "@/components/tutorial-modal";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useLiveData } from "@/hooks/use-live-data";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { 
  MarketStatus, 
  Stock, 
  MissionPack, 
  WatchlistItem, 
  AiInsight
} from "@shared/schema";

export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const { isLive, lastUpdate } = useLiveData();
  const [selectedPack, setSelectedPack] = useState<string | null>("lotto");
  const [previewStock, setPreviewStock] = useState<Stock | null>(null);
  const [technicalPlayStock, setTechnicalPlayStock] = useState<Stock | null>(null);
  const [currentTime, setCurrentTime] = useState("");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState(false);
  const [pinnedSymbols, setPinnedSymbols] = useState<string[]>(() => {
    const saved = localStorage.getItem("pinnedStocks");
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem("pinnedStocks", JSON.stringify(pinnedSymbols));
  }, [pinnedSymbols]);

  const handlePinStock = useCallback((symbol: string) => {
    setPinnedSymbols(prev => {
      if (prev.includes(symbol)) return prev;
      if (prev.length >= 3) {
        toast({
          title: "Mission Control Full",
          description: "Unpin a stock first to add a new one (max 3).",
          variant: "destructive",
        });
        return prev;
      }
      toast({
        title: "Stock Pinned",
        description: `${symbol} added to Mission Control.`,
      });
      return [...prev, symbol];
    });
  }, [toast]);

  const handleUnpinStock = useCallback((symbol: string) => {
    setPinnedSymbols(prev => prev.filter(s => s !== symbol));
    toast({
      title: "Stock Unpinned",
      description: `${symbol} removed from Mission Control.`,
    });
  }, [toast]);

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

  const clearWatchlistMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", "/api/watchlist");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/watchlist"] });
      toast({
        title: "Watchlist Cleared",
        description: "All stocks have been removed from your watchlist.",
      });
    },
  });

  const handleClearWatchlist = useCallback(() => {
    clearWatchlistMutation.mutate();
  }, [clearWatchlistMutation]);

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

  const handleWatchlistSelect = useCallback((item: WatchlistItem) => {
    setTechnicalPlayStock(item.stock);
  }, []);

  const handleViewTechnicalPlay = useCallback((stock: Stock) => {
    setTechnicalPlayStock(stock);
  }, []);

  const defaultStatus: MarketStatus = {
    phase: "fueling",
    statusText: "Scanning for Gaps",
    description: "Loading market data...",
    timeRemaining: "--:--:--",
    actionsEnabled: { watchlist: true, trade: false },
  };

  const status = marketStatus || defaultStatus;
  // Now stored by symbol (stable) rather than numeric ID
const watchlistSymbols = watchlist.map((w) => w.stockId);

  return (
    <div className="min-h-screen bg-background relative overflow-x-hidden">
      <div className="starfield" aria-hidden="true" />
      <div className="relative z-10">
      <Header 
        currentTime={currentTime} 
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenTutorial={() => setIsTutorialOpen(true)}
      />

      <main className="container mx-auto px-4 py-6 pb-16 space-y-8 max-w-7xl">
        <ChronoTrigger status={status} />

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* STAGE 1: STOCK DISCOVERY */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        <section className="space-y-6" data-testid="section-discovery">
          <div className="border-b border-primary/30 pb-3">
            <h2 className="text-lg font-bold text-primary tracking-wider flex items-center gap-2">
              <span className="inline-block w-2 h-2 bg-primary rounded-full animate-pulse" />
              STAGE 1: STOCK DISCOVERY
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              Find candidates to add to your Watchlist
            </p>
          </div>

          <MissionPacks
            packs={missionPacks}
            selectedPack={selectedPack}
            onSelectPack={handleSelectPack}
          />

          <div className="grid gap-6 lg:grid-cols-2">
            <TopMoonshots
              stocks={allStocks}
              onSelect={handleStockPreview}
              isLoading={isStocksLoading}
              pinnedSymbols={pinnedSymbols}
              onPinStock={handlePinStock}
            />
            <PreMarketMovers
              stocks={allStocks}
              onSelect={handleStockPreview}
              isLoading={isStocksLoading}
              isPreMarket={status.phase === "fueling"}
              pinnedSymbols={pinnedSymbols}
              onPinStock={handlePinStock}
            />
          </div>

          <FlightCommander 
            insight={insight || null} 
            isLoading={isInsightLoading}
            noMissionsAvailable={!!packHasNoStocks}
            selectedPackName={missionPacks.find(p => p.id === selectedPack)?.name}
          />

          <div className="space-y-3">
            <div>
              <p className="text-xs text-muted-foreground mb-2">Search for any stock outside the recommendations:</p>
              <StockSearch onStockFound={(stock) => setPreviewStock(stock)} />
            </div>
            <StockTable
              stocks={stocks}
              marketPhase={status.phase}
              watchlist={watchlistSymbols}
              pinnedSymbols={pinnedSymbols}
              onToggleWatchlist={handleToggleWatchlist}
              onPinStock={handlePinStock}
              onSimulateTrade={handleStockPreview}
              onViewTechnicalPlay={handleViewTechnicalPlay}
              isLoading={isStocksLoading}
              selectedPackName={missionPacks.find(p => p.id === selectedPack)?.name}
            />
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* STAGE 2: TRADE DECISION */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        <section className="space-y-6" data-testid="section-trade-decision">
          <div className="border-b border-primary/30 pb-3">
            <h2 className="text-lg font-bold text-primary tracking-wider flex items-center gap-2">
              <span className="inline-block w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              STAGE 2: TRADE DECISION
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              Analyze your Watchlist stocks for entry signals
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <MissionControl
              stocks={allStocks}
              pinnedSymbols={pinnedSymbols}
              onPinStock={handlePinStock}
              onUnpinStock={handleUnpinStock}
              onSelectStock={handleViewTechnicalPlay}
              watchlist={watchlist}
            />
            
            <WatchlistPanel
              items={watchlist}
              onRemove={handleRemoveFromWatchlist}
              onSelect={handleWatchlistSelect}
              onClearAll={handleClearWatchlist}
              pinnedSymbols={pinnedSymbols}
              onPinStock={handlePinStock}
            />
          </div>
        </section>
      </main>

      <StockPreviewModal
        stock={previewStock}
        isOpen={!!previewStock}
        onClose={() => setPreviewStock(null)}
        onToggleWatchlist={handleToggleWatchlist}
        isInWatchlist={previewStock ? watchlistSymbols.includes(previewStock.symbol) : false}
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
      />

      <TutorialModal
        isOpen={isTutorialOpen}
        onClose={() => setIsTutorialOpen(false)}
      />
      </div>
    </div>
  );
}
