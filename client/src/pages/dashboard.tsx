import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/header";
import { StockTable } from "@/components/stock-table";
import { StockSearch } from "@/components/stock-search";
import { ApexPicks } from "@/components/apex-picks";
import { WatchlistDrawer } from "@/components/watchlist-drawer";
import { StockPreviewModal } from "@/components/stock-preview-modal";
import { BreakingNews } from "@/components/breaking-news";
import { SettingsModal } from "@/components/settings-modal";
import { ChartModal } from "@/components/chart-modal";
import { UpgradeModal, UpgradeBanner } from "@/components/upgrade-modal";
import { Button } from "@/components/ui/button";
import { Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useSubscription } from "@/hooks/use-subscription";
import { useLiveData } from "@/hooks/use-live-data";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { MISSIONS, type Mission, type MissionCriteria } from "@/constants/missions";
import type { 
  MarketStatus, 
  Stock, 
  WatchlistItem
} from "@shared/schema";


const FREE_STOCK_LIMIT = 3;

export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const { isPro } = useSubscription();
  const { isLive, lastUpdate } = useLiveData();
  const [selectedPack, setSelectedPack] = useState<string | null>(null);
  const [previewStock, setPreviewStock] = useState<Stock | null>(null);
  const [technicalPlayStock, setTechnicalPlayStock] = useState<Stock | null>(null);
  const [modalMode, setModalMode] = useState<"chart" | "summary">("summary");
  const [currentTime, setCurrentTime] = useState("");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isWatchlistOpen, setIsWatchlistOpen] = useState(false);
  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false);
  const [searchedStocks, setSearchedStocks] = useState<Stock[]>([]);
  const [localCountdown, setLocalCountdown] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const payment = params.get("payment");
    if (payment === "success") {
      toast({
        title: "Welcome to ASCEND Pro!",
        description: "You now have full access to all stocks and features.",
        duration: 5000,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/subscription/status"] });
      window.history.replaceState({}, "", window.location.pathname);
    } else if (payment === "canceled") {
      toast({
        title: "Payment Canceled",
        description: "No charges were made. You can upgrade anytime.",
        duration: 3000,
      });
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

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

  // Sync local countdown with server and decrement every second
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
        
        if (seconds < 0) {
          seconds = 59;
          minutes -= 1;
        }
        if (minutes < 0) {
          minutes = 59;
          hours -= 1;
        }
        if (hours < 0) {
          return "00:00:00";
        }
        
        return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
      });
    };
    
    const interval = setInterval(decrementCountdown, 1000);
    return () => clearInterval(interval);
  }, []);

  const { data: stocks = [], isLoading: isStocksLoading, isFetching: isStocksFetching, refetch: refetchStocks, dataUpdatedAt, isError: isStocksError, error: stocksError } = useQuery<Stock[]>({
    queryKey: ["/api/stocks", selectedPack],
    queryFn: async () => {
      const url = selectedPack ? `/api/stocks?pack=${selectedPack}` : "/api/stocks";
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch stocks");
      return res.json();
    },
    enabled: !!selectedPack,
    staleTime: 30000, // Consider data stale after 30 seconds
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

  // Filter stocks by mission criteria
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

  // Get current mission and filtered stocks
  // When a pack is selected, the API already returns pack-specific stocks, so use those directly
  // The frontend criteria is only used as a secondary filter for additional refinement
  const currentMission = MISSIONS.find(m => m.id === selectedPack);
  const filteredStocks = selectedPack 
    ? filterStocksByCriteria(stocks, currentMission?.criteria || {})
    : stocks;


  const addToWatchlistMutation = useMutation({
    mutationFn: async (stockId: string) => {
      return apiRequest("POST", "/api/watchlist", { stockId });
    },
    onSuccess: () => {
      toast({
        title: "Added to Watchlist",
        description: "Stock has been added to your watchlist.",
        duration: 1000,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Please sign in to manage your watchlist.",
        variant: "destructive",
        duration: 2000,
      });
    },
    onSettled: () => {
      // Sync with server in background
      queryClient.invalidateQueries({ queryKey: ["/api/watchlist"] });
    },
  });

  const removeFromWatchlistMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/watchlist/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Removed from Watchlist",
        description: "Stock has been removed from your watchlist.",
        duration: 1000,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Please sign in to modify your watchlist.",
        variant: "destructive",
        duration: 2000,
      });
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
      toast({
        title: "Watchlist Cleared",
        description: "All stocks have been removed from your watchlist.",
        duration: 1000,
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/watchlist"] });
    },
  });

  const handleClearWatchlist = useCallback(() => {
    clearWatchlistMutation.mutate();
  }, [clearWatchlistMutation]);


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
    setModalMode("summary");
    setTechnicalPlayStock(stock);
  }, []);

  const handleViewChart = useCallback((stock: Stock) => {
    setModalMode("chart");
    setTechnicalPlayStock(stock);
  }, []);

  const handleRefreshStocks = useCallback(() => {
    // Force refetch from the server (clears cache)
    queryClient.invalidateQueries({ queryKey: ["/api/stocks"] });
    refetchStocks();
    toast({
      title: "Refreshing Data",
      description: "Fetching latest stock data...",
      duration: 1000,
    });
  }, [refetchStocks, toast]);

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
    <div className="min-h-screen bg-background relative">
      {/* Subtle Star Field Background */}
      <div className="starfield" />
      
      <Header 
        currentTime={currentTime} 
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenWatchlist={() => setIsWatchlistOpen(true)}
        watchlistCount={watchlist.length}
      />

      <main className="container mx-auto px-2 sm:px-4 py-2 sm:py-4 pb-16 space-y-2 sm:space-y-4 max-w-7xl relative z-10">
        {/* Main Content */}
        <div className="space-y-2 sm:space-y-4 max-w-4xl mx-auto">
          <div className="space-y-2 sm:space-y-4">
            {/* Market Status Bar */}
            <div className="flex items-center gap-3 px-3 py-1.5 rounded-lg bg-black border border-border">
              <div className={`h-2 w-2 rounded-full shrink-0 ${status.phase === "closed" ? "bg-slate-500" : status.phase === "liftoff" ? "bg-emerald-500" : status.phase === "orbit" ? "bg-blue-500" : status.phase === "reentry" ? "bg-rose-500" : "bg-primary"}`} />
              <span className="text-xs font-semibold text-primary truncate" data-testid="text-market-status">{status.statusText}</span>
              <span className="font-mono text-xs font-bold text-gray-300" data-testid="text-countdown">{localCountdown || status.timeRemaining}</span>
              <div className="flex items-center gap-2 ml-auto shrink-0">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsWatchlistOpen(true)}
                  className="flex items-center gap-1 px-2"
                  data-testid="button-watchlist-main"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span className="text-[10px] font-semibold uppercase hidden sm:inline">Watchlist</span>
                  {watchlist.length > 0 && (
                    <span className="h-4 w-4 rounded-full bg-primary text-[9px] font-bold text-primary-foreground flex items-center justify-center">
                      {watchlist.length > 9 ? '9+' : watchlist.length}
                    </span>
                  )}
                </Button>
              </div>
            </div>

            {/* Stock Search */}
            <StockSearch 
              onStockFound={(stock) => {
                if (!watchlistSymbols.includes(stock.symbol)) {
                  addToWatchlistMutation.mutate(stock.id);
                } else {
                  toast({
                    title: "Already in Watchlist",
                    description: `${stock.symbol} is already in your watchlist.`,
                    duration: 1000,
                  });
                }
              }}
              placeholder="Search for Any Stock or Choose a Mission Pack"
            />

            <ApexPicks onSelect={handleViewTechnicalPlay} marketPhase={status.phase} />

            {/* Mission Packs */}
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-widest text-gray-500 mb-2" data-testid="text-mission-packs-heading">Mission Packs</h2>
              <div className={`grid grid-cols-3 bg-black border border-border overflow-hidden ${currentMission ? 'rounded-t-lg' : 'rounded-lg'}`}>
                {MISSIONS.map((mission, index) => {
                  const isActive = selectedPack === mission.id;
                  const isLast = index === MISSIONS.length - 1;
                  
                  return (
                    <button
                      key={mission.id}
                      onClick={() => {
                        setSelectedPack(prev => prev === mission.id ? null : mission.id);
                      }}
                      className={`py-2 px-1 transition-all duration-200 border-b-2 ${
                        isActive 
                          ? `${mission.borderColor} bg-gray-900/80` 
                          : 'border-transparent hover:bg-gray-900/40'
                      } ${!isLast ? 'border-r border-r-gray-800' : ''}`}
                      data-testid={`mission-tab-${mission.id}`}
                    >
                      <span className={`font-bold text-[10px] sm:text-xs tracking-wide ${isActive ? 'text-white' : 'text-gray-500'}`}>
                        {mission.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {currentMission && (
                <div className="bg-black border border-t-0 border-border rounded-b-lg px-4 py-3 space-y-2" data-testid="mission-detail-panel">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-white">{currentMission.subtitle}</span>
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                      currentMission.riskLabel === "EXTREME" ? "bg-red-500/15 text-red-400" :
                      currentMission.riskLabel === "HIGH" ? "bg-red-500/10 text-red-300" :
                      "bg-yellow-500/10 text-yellow-400"
                    }`} data-testid="text-risk-level">{currentMission.riskLabel} RISK</span>
                    <span className="text-[10px] text-gray-500 ml-auto hidden sm:inline">{currentMission.bestTime}</span>
                  </div>
                  <p className="text-xs text-gray-400 leading-relaxed">{currentMission.description}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {currentMission.filterDetails.map((detail, i) => (
                      <span key={i} className="text-[10px] text-gray-500 bg-gray-900 px-2 py-0.5 rounded" data-testid={`filter-badge-${i}`}>{detail}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Results */}
            {(() => {
              const allDisplayStocks = [...searchedStocks, ...filteredStocks];
              const visibleStocks = isPro ? allDisplayStocks : allDisplayStocks.slice(0, FREE_STOCK_LIMIT);
              const hasMore = !isPro && allDisplayStocks.length > FREE_STOCK_LIMIT;
              return (
                <>
                  <StockTable
                    stocks={visibleStocks}
                    marketPhase={status.phase}
                    watchlist={watchlistSymbols}
                    onToggleWatchlist={handleToggleWatchlist}
                    onSelect={handleViewTechnicalPlay}
                    onViewTechnicalPlay={handleViewTechnicalPlay}
                    onViewChart={handleViewChart}
                    onRefresh={handleRefreshStocks}
                    isLoading={isStocksLoading}
                    isRefreshing={isStocksFetching && !isStocksLoading}
                    isError={isStocksError}
                    selectedPackName={currentMission?.label}
                    selectedPackColor={currentMission?.borderColor.replace('border-', '')}
                  />
                  {hasMore && (
                    <UpgradeBanner onUpgrade={() => setIsUpgradeOpen(true)} />
                  )}
                </>
              );
            })()}
          </div>
        </div>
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

      <WatchlistDrawer
        items={watchlist}
        onRemove={handleRemoveFromWatchlist}
        onSelect={handleWatchlistSelect}
        onViewSummary={(stock) => {
          setModalMode("summary");
          setTechnicalPlayStock(stock);
        }}
        onClearAll={handleClearWatchlist}
        open={isWatchlistOpen}
        onOpenChange={setIsWatchlistOpen}
      />

      <ChartModal
        stock={technicalPlayStock}
        isOpen={technicalPlayStock !== null}
        onClose={() => setTechnicalPlayStock(null)}
        mode={modalMode}
        onToggleWatchlist={handleToggleWatchlist}
        isInWatchlist={technicalPlayStock ? watchlistSymbols.includes(technicalPlayStock.symbol) : false}
        isPending={addToWatchlistMutation.isPending}
      />

      <UpgradeModal
        isOpen={isUpgradeOpen}
        onClose={() => setIsUpgradeOpen(false)}
      />
    </div>
  );
}
