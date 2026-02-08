import { useState, useEffect, useCallback, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { StockTable } from "@/components/stock-table";
import { StockSearch } from "@/components/stock-search";
import { WatchlistDrawer } from "@/components/watchlist-drawer";
import { StockPreviewModal } from "@/components/stock-preview-modal";
import { BreakingNews } from "@/components/breaking-news";
import { SettingsModal } from "@/components/settings-modal";
import { InlineStockDetail } from "@/components/inline-stock-detail";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useLiveData } from "@/hooks/use-live-data";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { MISSIONS, type MissionCriteria } from "@/constants/missions";
import type { 
  MarketStatus, 
  Stock, 
  WatchlistItem
} from "@shared/schema";


function calculateApexScore(stock: Stock): number {
  const changeComponent = Math.min(Math.abs(stock.changePercent), 100) * 0.3;
  const volumeComponent = Math.min(stock.relativeVolume || 0, 10) * 3;
  let rank = 5;
  if (stock.relativeVolume >= 5) rank += 2;
  else if (stock.relativeVolume >= 2) rank += 1;
  if (stock.changePercent >= 20) rank += 2;
  else if (stock.changePercent >= 5) rank += 1;
  if (stock.volume >= 1000000) rank += 1;
  rank = Math.min(rank, 10);
  return Math.min(Math.round(changeComponent + volumeComponent + rank * 4), 100);
}


export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const { isLive, lastUpdate } = useLiveData();
  const [selectedPack, setSelectedPack] = useState<string | null>(null);
  const [previewStock, setPreviewStock] = useState<Stock | null>(null);
  const [selectedStock, setSelectedStock] = useState<Stock | null>(null);
  const [detailMode, setDetailMode] = useState<"chart" | "summary">("summary");
  const [currentTime, setCurrentTime] = useState("");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isWatchlistOpen, setIsWatchlistOpen] = useState(false);
  const [searchedStocks, setSearchedStocks] = useState<Stock[]>([]);
  const [localCountdown, setLocalCountdown] = useState<string | null>(null);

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

  useEffect(() => {
    if (marketStatus?.timeRemaining) {
      setLocalCountdown(marketStatus.timeRemaining);
    }
  }, [marketStatus?.timeRemaining]);

  useEffect(() => {
    const decrementCountdown = () => {
      setLocalCountdown(prev => {
        if (!prev) return prev;
        const parts = prev.split(':').map(Number);
        if (parts.length !== 3) return prev;
        let [hours, minutes, seconds] = parts;
        seconds -= 1;
        if (seconds < 0) { seconds = 59; minutes -= 1; }
        if (minutes < 0) { minutes = 59; hours -= 1; }
        if (hours < 0) return "00:00:00";
        return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
      });
    };
    const interval = setInterval(decrementCountdown, 1000);
    return () => clearInterval(interval);
  }, []);

  const { data: stocks = [], isLoading: isStocksLoading, isFetching: isStocksFetching, refetch: refetchStocks, isError: isStocksError } = useQuery<Stock[]>({
    queryKey: ["/api/stocks", selectedPack],
    queryFn: async () => {
      const url = selectedPack ? `/api/stocks?pack=${selectedPack}` : "/api/stocks";
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch stocks");
      return res.json();
    },
    enabled: !!selectedPack,
    staleTime: 30000,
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

  const apexPicks = useMemo(() => {
    if (!allStocks || allStocks.length === 0) return { subTenPick: null, plusTenPick: null };
    const scored = allStocks.map((s) => ({ stock: s, score: calculateApexScore(s) }));
    const subTen = scored.filter((s) => s.stock.price < 10).sort((a, b) => b.score - a.score);
    const plusTen = scored.filter((s) => s.stock.price >= 10).sort((a, b) => b.score - a.score);
    return { subTenPick: subTen[0] || null, plusTenPick: plusTen[0] || null };
  }, [allStocks]);

  const filterStocksByCriteria = useCallback((stockList: Stock[], criteria: MissionCriteria): Stock[] => {
    return stockList.filter(stock => {
      if (criteria.minPrice !== undefined && stock.price < criteria.minPrice) return false;
      if (criteria.maxPrice !== undefined && stock.price > criteria.maxPrice) return false;
      if (criteria.minChange !== undefined && stock.changePercent < criteria.minChange) return false;
      if (criteria.maxChange !== undefined && stock.changePercent > criteria.maxChange) return false;
      if (criteria.minVolume !== undefined && stock.volume < criteria.minVolume) return false;
      if (criteria.maxVolume !== undefined && stock.volume > criteria.maxVolume) return false;
      if (criteria.minRelativeVolume !== undefined && stock.relativeVolume < criteria.minRelativeVolume) return false;
      if (criteria.minMarketCap !== undefined && stock.marketCap < criteria.minMarketCap) return false;
      if (criteria.maxMarketCap !== undefined && stock.marketCap > criteria.maxMarketCap) return false;
      return true;
    });
  }, []);

  const currentMission = MISSIONS.find(m => m.id === selectedPack);
  const filteredStocks = selectedPack 
    ? filterStocksByCriteria(stocks, currentMission?.criteria || {})
    : stocks;

  const addToWatchlistMutation = useMutation({
    mutationFn: async (stockId: string) => {
      return apiRequest("POST", "/api/watchlist", { stockId });
    },
    onSuccess: () => {
      toast({ title: "Added to Watchlist", description: "Stock has been added to your watchlist.", duration: 1000 });
    },
    onError: () => {
      toast({ title: "Error", description: "Please sign in to manage your watchlist.", variant: "destructive", duration: 2000 });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/watchlist"] });
    },
  });

  const removeFromWatchlistMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/watchlist/${id}`);
    },
    onSuccess: () => {
      toast({ title: "Removed from Watchlist", description: "Stock has been removed from your watchlist.", duration: 1000 });
    },
    onError: () => {
      toast({ title: "Error", description: "Please sign in to modify your watchlist.", variant: "destructive", duration: 2000 });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/watchlist"] });
    },
  });

  const clearWatchlistMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", "/api/watchlist");
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["/api/watchlist"] });
      toast({ title: "Watchlist Cleared", description: "All stocks have been removed from your watchlist.", duration: 1000 });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/watchlist"] });
    },
  });

  const handleClearWatchlist = useCallback(() => { clearWatchlistMutation.mutate(); }, [clearWatchlistMutation]);
  const handleAddToWatchlist = useCallback((stockId: string) => { addToWatchlistMutation.mutate(stockId); }, [addToWatchlistMutation]);
  const handleRemoveFromWatchlist = useCallback((id: string) => { removeFromWatchlistMutation.mutate(id); }, [removeFromWatchlistMutation]);

  const handleToggleWatchlist = useCallback((stockId: string) => {
    const watchlistEntry = watchlist.find((w) => w.stockId === stockId);
    if (watchlistEntry) {
      removeFromWatchlistMutation.mutate(watchlistEntry.id);
    } else {
      addToWatchlistMutation.mutate(stockId);
    }
  }, [watchlist, addToWatchlistMutation, removeFromWatchlistMutation]);

  const handleStockPreview = useCallback((stock: Stock) => { setPreviewStock(stock); }, []);

  const handleWatchlistSelect = useCallback((item: WatchlistItem) => {
    setSelectedStock(item.stock);
    setDetailMode("summary");
  }, []);

  const handleSelectStock = useCallback((stock: Stock) => {
    setSelectedStock(stock);
    setDetailMode("summary");
  }, []);

  const handleViewChart = useCallback((stock: Stock) => {
    setSelectedStock(stock);
    setDetailMode("chart");
  }, []);

  const handleRefreshStocks = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["/api/stocks"] });
    refetchStocks();
    toast({ title: "Refreshing Data", description: "Fetching latest stock data...", duration: 1000 });
  }, [refetchStocks, toast]);

  const defaultStatus: MarketStatus = {
    phase: "fueling",
    statusText: "Scanning for Gaps",
    description: "Loading market data...",
    timeRemaining: "--:--:--",
    actionsEnabled: { watchlist: true, trade: false },
  };

  const status = marketStatus || defaultStatus;
  const watchlistSymbols = watchlist.map((w) => w.stockId);

  const sidebarStyle = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={sidebarStyle as React.CSSProperties}>
      <div className="flex h-screen w-full relative">
        <div className="starfield" />
        
        <AppSidebar
          selectedMission={selectedPack}
          onSelectMission={setSelectedPack}
          marketStatus={status}
          localCountdown={localCountdown}
          watchlist={watchlist}
          onOpenWatchlist={() => setIsWatchlistOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          apexPicks={apexPicks}
          onSelectStock={handleSelectStock}
          currentTime={currentTime}
        />
        
        <SidebarInset className="flex flex-col min-h-0">
          <header className="flex items-center gap-2 px-3 py-2 border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-30">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <div className="h-4 w-px bg-border" />
            <div className="flex-1">
              <StockSearch 
                onStockFound={(stock) => {
                  if (!watchlistSymbols.includes(stock.symbol)) {
                    addToWatchlistMutation.mutate(stock.id);
                  } else {
                    toast({ title: "Already in Watchlist", description: `${stock.symbol} is already in your watchlist.`, duration: 1000 });
                  }
                }}
                placeholder="Search stocks..."
              />
            </div>
            {currentMission && (
              <div className="hidden sm:flex items-center gap-2">
                <span className={`text-[10px] font-bold uppercase tracking-wider ${currentMission.colorClass}`}>{currentMission.label}</span>
                <div className={`h-1.5 w-1.5 rounded-full ${currentMission.borderColor.replace('border-', 'bg-')}`} />
              </div>
            )}
          </header>

          <div className="flex-1 overflow-y-auto">
            <div className="p-3 space-y-3">
              <StockTable
                stocks={[...searchedStocks, ...filteredStocks]}
                marketPhase={status.phase}
                watchlist={watchlistSymbols}
                onToggleWatchlist={handleToggleWatchlist}
                onSelect={handleSelectStock}
                onViewTechnicalPlay={handleSelectStock}
                onViewChart={handleViewChart}
                onRefresh={handleRefreshStocks}
                isLoading={isStocksLoading}
                isRefreshing={isStocksFetching && !isStocksLoading}
                isError={isStocksError}
                selectedPackName={currentMission?.label}
                selectedPackColor={currentMission?.borderColor.replace('border-', '')}
              />

              {selectedStock && (
                <InlineStockDetail
                  stock={selectedStock}
                  mode={detailMode}
                  onChangeMode={setDetailMode}
                  onClose={() => setSelectedStock(null)}
                  onToggleWatchlist={handleToggleWatchlist}
                  isInWatchlist={watchlistSymbols.includes(selectedStock.symbol)}
                  isPending={addToWatchlistMutation.isPending}
                />
              )}
            </div>
          </div>
        </SidebarInset>
      </div>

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

      <WatchlistDrawer
        items={watchlist}
        onRemove={handleRemoveFromWatchlist}
        onSelect={handleWatchlistSelect}
        onViewSummary={(stock) => {
          setSelectedStock(stock);
          setDetailMode("summary");
        }}
        onClearAll={handleClearWatchlist}
        open={isWatchlistOpen}
        onOpenChange={setIsWatchlistOpen}
      />
    </SidebarProvider>
  );
}
