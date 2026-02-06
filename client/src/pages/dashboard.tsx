import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/header";
import { FlightCommander } from "@/components/flight-commander";
import { StockTable } from "@/components/stock-table";
import { StockSearch } from "@/components/stock-search";
import { WatchlistDrawer } from "@/components/watchlist-drawer";
import { StockPreviewModal } from "@/components/stock-preview-modal";
import { BreakingNews } from "@/components/breaking-news";
import { SettingsModal } from "@/components/settings-modal";
import { ChartModal } from "@/components/chart-modal";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Target, Sparkles, RotateCcw, ChevronDown, Moon, Sun, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useLiveData } from "@/hooks/use-live-data";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { MISSIONS, type Mission, type MissionCriteria } from "@/constants/missions";
import type { 
  MarketStatus, 
  Stock, 
  MissionPack, 
  WatchlistItem, 
  AiInsight
} from "@shared/schema";

function isMissionOptimalTime(bestTime: string): boolean {
  if (bestTime === "All day") return true;
  
  const now = new Date();
  const etOffset = -5; // EST offset from UTC (adjust for EDT if needed)
  const utcHours = now.getUTCHours();
  const utcMinutes = now.getUTCMinutes();
  const etHours = (utcHours + etOffset + 24) % 24;
  const currentMinutes = etHours * 60 + utcMinutes;
  
  // Parse time range like "9:30 AM - 10:30 AM ET" or "4:00 AM - 9:30 AM ET"
  const timeMatch = bestTime.match(/(\d{1,2}):(\d{2})\s*(AM|PM)\s*-\s*(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!timeMatch) return false;
  
  let startHour = parseInt(timeMatch[1]);
  const startMin = parseInt(timeMatch[2]);
  const startPeriod = timeMatch[3].toUpperCase();
  let endHour = parseInt(timeMatch[4]);
  const endMin = parseInt(timeMatch[5]);
  const endPeriod = timeMatch[6].toUpperCase();
  
  // Convert to 24-hour format
  if (startPeriod === "PM" && startHour !== 12) startHour += 12;
  if (startPeriod === "AM" && startHour === 12) startHour = 0;
  if (endPeriod === "PM" && endHour !== 12) endHour += 12;
  if (endPeriod === "AM" && endHour === 12) endHour = 0;
  
  const startMinutes = startHour * 60 + startMin;
  const endMinutes = endHour * 60 + endMin;
  
  return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
}

// Get current optimal missions based on time
function getOptimalMissions(): Mission[] {
  return MISSIONS.filter(mission => isMissionOptimalTime(mission.bestTime));
}

// Get recommended time frame label based on current ET time
function getCurrentTimeFrame(): { label: string; missions: Mission[] } {
  const now = new Date();
  const etOffset = -5;
  const utcHours = now.getUTCHours();
  const etHours = (utcHours + etOffset + 24) % 24;
  const currentMinutes = etHours * 60 + now.getUTCMinutes();
  
  // Time frames in minutes from midnight
  const preMarketStart = 4 * 60; // 4:00 AM
  const marketOpen = 9 * 60 + 30; // 9:30 AM
  const midDay = 11 * 60; // 11:00 AM
  const afternoon = 14 * 60; // 2:00 PM
  const marketClose = 16 * 60; // 4:00 PM
  
  const optimalMissions = getOptimalMissions();
  
  if (currentMinutes >= preMarketStart && currentMinutes < marketOpen) {
    return { label: "Pre-Market", missions: optimalMissions };
  } else if (currentMinutes >= marketOpen && currentMinutes < midDay) {
    return { label: "Market Open", missions: optimalMissions };
  } else if (currentMinutes >= midDay && currentMinutes < afternoon) {
    return { label: "Mid-Day", missions: optimalMissions };
  } else if (currentMinutes >= afternoon && currentMinutes < marketClose) {
    return { label: "Power Hour", missions: optimalMissions };
  } else {
    return { label: "After Hours", missions: optimalMissions };
  }
}

export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const { isLive, lastUpdate } = useLiveData();
  const [scanMode, setScanMode] = useState<"mission" | "scanner">("mission");
  const [selectedPack, setSelectedPack] = useState<string | null>(null);
  const [previewStock, setPreviewStock] = useState<Stock | null>(null);
  const [technicalPlayStock, setTechnicalPlayStock] = useState<Stock | null>(null);
  const [modalMode, setModalMode] = useState<"chart" | "summary">("summary");
  const [selectedStock, setSelectedStock] = useState<Stock | null>(null);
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

  const { data: missionPacks = [] } = useQuery<MissionPack[]>({
    queryKey: ["/api/mission-packs"],
  });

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

  // Demo: Cycle through market phases
  const cyclePhaseMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/demo/cycle-phase");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/market/status"] });
    },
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

  // Flight Commander uses selected stock or pack's top stock
  // If a pack is selected but has no stocks, show "no missions available"
  const packHasNoStocks = selectedPack && filteredStocks.length === 0;
  const topStockForInsight = filteredStocks.length > 0 ? filteredStocks[0] : null;
  // Use user-selected stock if available, otherwise use top stock from pack
  const insightStock = selectedStock || topStockForInsight;
  const insightStockSymbol = insightStock?.symbol || null;
  
  const { data: insight, isLoading: isInsightLoading } = useQuery<AiInsight | null>({
    queryKey: ["/api/insight", insightStockSymbol],
    queryFn: async () => {
      if (!insightStockSymbol) return null;
      const res = await fetch(`/api/insight?symbol=${insightStockSymbol}`, { credentials: "include" });
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!insightStockSymbol && !packHasNoStocks,
  });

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

  const handleSelectPack = useCallback((packId: string) => {
    setSelectedPack(packId);
    setSearchedStocks([]); // Clear searched stocks when changing mission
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
    setModalMode("summary");
    setTechnicalPlayStock(stock);
  }, []);

  const handleViewChart = useCallback((stock: Stock) => {
    setModalMode("chart");
    setTechnicalPlayStock(stock);
  }, []);

  const handleSelectStock = useCallback((stock: Stock) => {
    setSelectedStock(stock);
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
        {/* Main Content Grid */}
        <div className="grid gap-2 sm:gap-4 lg:grid-cols-3">
          {/* Left Column: Status Bar + Mission Selection + Results */}
          <div className="lg:col-span-2 space-y-2 sm:space-y-4">
            {/* Compact Header: Mode Toggle + Market Status */}
            <div className="flex flex-row items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg bg-black border border-slate-700">
              {/* Mode Toggle - Left */}
              <div className="flex items-center gap-2">
                {/* Phase Icon + Status Text - Left */}
                {status.phase === "closed" ? (
                  <svg viewBox="0 0 32 32" className="h-5 w-5">
                    <path
                      d="M16 4C9.4 4 4 9.4 4 16s5.4 12 12 12c1.5 0 2.9-.3 4.2-.7-4.8-1.8-8.2-6.4-8.2-11.8s3.4-10 8.2-11.8C18.9 4.3 17.5 4 16 4z"
                      fill="#F7B500"
                      opacity="0.9"
                    />
                  </svg>
                ) : status.phase === "fueling" ? (
                  <svg viewBox="0 0 32 32" className="h-5 w-5">
                    <line x1="4" y1="20" x2="28" y2="20" stroke="#f59e0b" strokeWidth="1.5" opacity="0.6" />
                    <path d="M16 20 A6 6 0 0 1 10 20 L22 20 A6 6 0 0 1 16 20" fill="#f59e0b" opacity="0.9" />
                    <line x1="16" y1="6" x2="16" y2="10" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
                    <line x1="8" y1="12" x2="10.5" y2="14.5" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
                    <line x1="24" y1="12" x2="21.5" y2="14.5" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
                  </svg>
                ) : (
                  <div className="relative h-5 w-5 flex items-center justify-center">
                    <div 
                      className="absolute w-2.5 h-2.5 rounded-full"
                      style={{ 
                        backgroundColor: status.phase === "liftoff" ? "#22c55e" : status.phase === "orbit" ? "#60a5fa" : "#fb7185",
                        opacity: 0.9
                      }}
                    />
                    {[...Array(8)].map((_, i) => (
                      <div
                        key={i}
                        className="absolute"
                        style={{
                          width: '1.5px',
                          height: '3px',
                          backgroundColor: status.phase === "liftoff" ? "#22c55e" : status.phase === "orbit" ? "#60a5fa" : "#fb7185",
                          opacity: 0.6,
                          transform: `rotate(${i * 45}deg) translateY(-8px)`,
                          transformOrigin: 'center center'
                        }}
                      />
                    ))}
                  </div>
                )}
                <div className="flex flex-col">
                  <span className="text-xs text-muted-foreground uppercase tracking-wide">Market Status</span>
                  <span className="text-base font-bold text-primary">{status.statusText}</span>
                </div>
              </div>

              {/* Optimal Now Indicator - Center (hidden on mobile) */}
              {(() => {
                const timeFrame = getCurrentTimeFrame();
                const hasOptimal = timeFrame.missions.length > 0;
                return (
                  <div className="hidden md:flex items-center gap-3 px-4 border-l border-r border-slate-700/50" data-testid="recommended-missions">
                    <div className="flex flex-col">
                      <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Optimal Now</span>
                      <span className="text-xs font-medium text-slate-400">{timeFrame.label}</span>
                    </div>
                    {hasOptimal && (
                      <span className="w-2 h-2 rounded-full bg-emerald-400" title="Optimal missions available" />
                    )}
                  </div>
                );
              })()}
              
              {/* Watchlist + Timer - Right */}
              <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 justify-end">
                <Button
                  variant="ghost"
                  onClick={() => setIsWatchlistOpen(true)}
                  className="relative flex items-center gap-1.5 text-muted-foreground hover:text-primary px-2"
                  data-testid="button-watchlist-main"
                >
                  <Eye className="h-4 w-4" />
                  <span className="text-xs font-semibold text-primary uppercase tracking-wide">Watchlist</span>
                  {watchlist.length > 0 && (
                    <span className="h-4 w-4 rounded-full bg-primary text-[9px] font-bold text-primary-foreground flex items-center justify-center">
                      {watchlist.length > 9 ? '9+' : watchlist.length}
                    </span>
                  )}
                </Button>
                <div className="w-px h-6 bg-slate-700/50" />
                <div className="hidden sm:flex flex-col items-end">
                  <span className="text-xs text-muted-foreground uppercase tracking-wide whitespace-nowrap">
                    {status.phase === "closed" ? "Countdown" : "Time Left"}
                  </span>
                  <span className="font-mono text-base font-bold text-primary">{localCountdown || status.timeRemaining}</span>
                </div>
                <span className="sm:hidden font-mono text-sm font-bold text-primary">{localCountdown || status.timeRemaining}</span>
                <button
                  onClick={() => cyclePhaseMutation.mutate()}
                  className="h-5 w-5 rounded-full flex-shrink-0 flex items-center justify-center hover:bg-slate-700 transition-colors"
                  title="Cycle market phase (demo)"
                  data-testid="button-cycle-phase"
                >
                  <div className={`h-2 w-2 rounded-full ${status.phase === "closed" ? "bg-slate-500" : status.phase === "liftoff" ? "bg-emerald-500" : status.phase === "orbit" ? "bg-blue-500" : status.phase === "reentry" ? "bg-rose-500" : "bg-primary"}`} />
                </button>
              </div>
            </div>
            {/* Mission Control - Tab Style */}
            <div className="bg-black rounded-lg border border-border overflow-hidden">
              {/* Tab Headers */}
              <div className="grid grid-cols-6 border-b border-gray-800">
                {MISSIONS.map((mission, index) => {
                  const isActive = selectedPack === mission.id;
                  const isOptimalTime = isMissionOptimalTime(mission.bestTime);
                  const isLast = index === MISSIONS.length - 1;
                  
                  return (
                    <button
                      key={mission.id}
                      onClick={() => {
                        setScanMode("mission");
                        setSelectedPack(mission.id);
                      }}
                      className={`relative py-2.5 px-1 transition-all duration-300 border-b-2 ${
                        isActive 
                          ? `${mission.borderColor} bg-gray-900/80` 
                          : 'border-transparent hover:bg-gray-900/40'
                      } ${!isLast ? 'border-r border-r-gray-700' : ''}`}
                      data-testid={`mission-tab-${mission.id}`}
                    >
                      <div className="flex flex-col items-center gap-0.5">
                        <div className="flex items-center gap-1">
                          <span className={`font-bold text-[10px] sm:text-xs tracking-wide whitespace-nowrap ${isActive ? 'text-white' : 'text-gray-400'}`}>
                            {mission.label}
                          </span>
                          {isOptimalTime && (
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" title="Optimal trading hours" />
                          )}
                        </div>
                        <span className={`text-[8px] font-medium uppercase tracking-wide ${mission.colorClass}`}>
                          {mission.riskLabel}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
              
              {/* Mission Brief */}
              <div className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-sm font-bold uppercase text-primary">Mission Brief</span>
                </div>
                {currentMission ? (
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <p className="text-sm text-gray-300">{currentMission.description}</p>
                      <div className="flex items-center gap-4 mt-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-gray-500 text-xs">Best Time:</span>
                          <span className={`text-xs font-medium ${isMissionOptimalTime(currentMission.bestTime) ? 'text-emerald-400' : 'text-gray-400'}`}>
                            {currentMission.bestTime}
                          </span>
                          {isMissionOptimalTime(currentMission.bestTime) && (
                            <span className="text-[10px] text-emerald-400 bg-emerald-400/10 px-1.5 py-0.5 rounded">ACTIVE NOW</span>
                          )}
                        </div>
                      </div>
                      {(() => {
                        const c = currentMission.criteria;
                        const filters: string[] = [];
                        if (c.minPrice !== undefined && c.maxPrice !== undefined) filters.push(`Price: $${c.minPrice} - $${c.maxPrice}`);
                        else if (c.minPrice !== undefined) filters.push(`Price: Above $${c.minPrice}`);
                        else if (c.maxPrice !== undefined) filters.push(`Price: Under $${c.maxPrice}`);
                        else filters.push(`Price: Any`);
                        if (c.minChange !== undefined && c.minChange > 0) filters.push(`Change: Up ${c.minChange}%+`);
                        else if (c.maxChange !== undefined && c.maxChange < 0) filters.push(`Change: Down ${Math.abs(c.maxChange)}%+`);
                        else if (c.maxChange !== undefined && c.maxChange === 0) filters.push(`Change: Red / Pullback`);
                        else filters.push(`Change: Any`);
                        if (c.minRelativeVolume !== undefined) filters.push(`Rel Vol: ${c.minRelativeVolume}x+`);
                        else filters.push(`Rel Vol: Any`);
                        if (c.minVolume !== undefined) filters.push(`Vol: ${(c.minVolume / 1000).toFixed(0)}K+`);
                        if (c.minMarketCap !== undefined) filters.push(`Mkt Cap: $${c.minMarketCap >= 1000000000 ? (c.minMarketCap / 1000000000).toFixed(0) + 'B' : (c.minMarketCap / 1000000).toFixed(0) + 'M'}+`);
                        if (c.maxMarketCap !== undefined) filters.push(`Mkt Cap: Under $${c.maxMarketCap >= 1000000000 ? (c.maxMarketCap / 1000000000).toFixed(0) + 'B' : (c.maxMarketCap / 1000000).toFixed(0) + 'M'}`);
                        return (
                          <div className="flex flex-wrap gap-1.5 mt-2" data-testid="mission-filter-details">
                            {filters.map((f, i) => (
                              <span key={i} className="text-[11px] text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded">
                                {f}
                              </span>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">Select a mission profile above to view details...</p>
                )}
              </div>
            </div>
              <FlightCommander 
                insight={insight || null}
                isLoading={isInsightLoading}
                noMissionsAvailable={!!packHasNoStocks}
                selectedPackName={currentMission?.label}
                isAiScannerMode={false}
                aiScannerReady={false}
              />
              
              {/* Results Section */}
              <div className="space-y-2 sm:space-y-4">
                <div className="flex items-center justify-between mb-1">
                  <h2 className="text-sm font-bold text-white uppercase tracking-wide ml-4">
                    {currentMission?.label || "Mission"} Results
                  </h2>
                  <div className="flex items-center gap-3">
                    {dataUpdatedAt > 0 && (
                      <div className="flex items-center gap-1.5 px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/30 rounded">
                        <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                        <span className="text-[10px] text-emerald-400 font-mono uppercase">
                          Live • {new Date(dataUpdatedAt).toLocaleTimeString()}
                        </span>
                      </div>
                    )}
                    <span className="text-sm text-muted-foreground">
                      {filteredStocks.length + searchedStocks.length} stocks
                    </span>
                  </div>
                </div>
                <div className="rounded-lg border border-border">
                  <StockTable
                    stocks={[...searchedStocks, ...filteredStocks]}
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
                </div>
              </div>
            </div>

            {/* Right Column: Search + Watchlist */}
            <div className="space-y-2 sm:space-y-4 pb-20 sm:pb-16">
              {/* Search Bar */}
              <div>
                <p className="text-[10px] sm:text-xs text-muted-foreground mb-1 sm:mb-2">Search for any stock:</p>
                <StockSearch onStockFound={(stock) => {
                  if (!watchlistSymbols.includes(stock.symbol)) {
                    addToWatchlistMutation.mutate(stock.id);
                  } else {
                    toast({
                      title: "Already in Watchlist",
                      description: `${stock.symbol} is already in your watchlist.`,
                      duration: 1000,
                    });
                  }
                }} />
              </div>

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
    </div>
  );
}
