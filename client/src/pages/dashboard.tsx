import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/header";
import { FlightCommander } from "@/components/flight-commander";
import { StockTable } from "@/components/stock-table";
import { StockSearch } from "@/components/stock-search";
import { WatchlistPanel } from "@/components/watchlist-panel";
import { TopMoonshots } from "@/components/top-moonshots";
import { StockPreviewModal } from "@/components/stock-preview-modal";
import { BreakingNews } from "@/components/breaking-news";
import { SettingsModal } from "@/components/settings-modal";
import { TechnicalPlayModal } from "@/components/technical-play-modal";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Target, Sparkles, RotateCcw, ChevronDown, Moon, Sun } from "lucide-react";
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

interface GeneratedMoonshot {
  symbol: string;
  reasoning: string;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  potentialUpside: string;
  technicalSetup?: string;
  stock: Stock;
}

interface GenerateMoonshotsResponse {
  moonshots: GeneratedMoonshot[];
  generatedAt: string;
  totalAnalyzed: number;
}

export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const { isLive, lastUpdate } = useLiveData();
  const [scanMode, setScanMode] = useState<"mission" | "scanner">("mission");
  const [selectedPack, setSelectedPack] = useState<string | null>(null);
  const [previewStock, setPreviewStock] = useState<Stock | null>(null);
  const [technicalPlayStock, setTechnicalPlayStock] = useState<Stock | null>(null);
  const [selectedStock, setSelectedStock] = useState<Stock | null>(null);
  const [currentTime, setCurrentTime] = useState("");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [scanResults, setScanResults] = useState<GeneratedMoonshot[] | null>(null);
  const [scanTimestamp, setScanTimestamp] = useState<string | null>(null);
  const [searchedStocks, setSearchedStocks] = useState<Stock[]>([]);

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

  // AI Scanner mutation
  const scanMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/generate-moonshots");
      return res.json() as Promise<GenerateMoonshotsResponse>;
    },
    onSuccess: (data) => {
      setScanResults(data.moonshots);
      setScanTimestamp(data.generatedAt);
      toast({
        title: "Scan Complete",
        description: `Found ${data.moonshots.length} high-potential opportunities.`,
      });
    },
    onError: () => {
      toast({
        title: "Scan Failed",
        description: "Unable to scan stocks. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Flight Commander uses selected stock or pack's top stock
  // If a pack is selected but has no stocks, show "no missions available"
  const packHasNoStocks = selectedPack && stocks.length === 0;
  const topStockForInsight = stocks.length > 0 ? stocks[0] : null;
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
    setTechnicalPlayStock(stock);
  }, []);

  const handleSelectStock = useCallback((stock: Stock) => {
    setSelectedStock(stock);
  }, []);

  const handleMoonshotSelect = useCallback((stock: Stock) => {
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
    <div className="min-h-screen bg-background relative">
      {/* Subtle Star Field Background */}
      <div className="starfield" />
      
      <Header 
        currentTime={currentTime} 
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <main className="container mx-auto px-2 sm:px-4 py-2 sm:py-4 pb-16 space-y-2 sm:space-y-4 max-w-7xl relative z-10">
        {/* Compact Header: Mode Toggle + Market Status */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg bg-black border border-slate-700">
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
            <span className="text-base font-bold text-primary">{status.statusText}</span>
          </div>
          
          {/* Timer - Right */}
          <div className="flex items-center gap-3 flex-1 min-w-0 justify-end">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm text-muted-foreground">{status.phase === "liftoff" || status.phase === "orbit" ? "Closes in" : "Opens in"}</span>
              <span className="font-mono text-base font-bold text-primary">{status.timeRemaining}</span>
            </div>
            <button
              onClick={() => cyclePhaseMutation.mutate()}
              className="h-5 w-5 rounded-full flex-shrink-0 flex items-center justify-center hover:bg-slate-700 transition-colors"
              title="Cycle market phase (demo)"
              data-testid="button-cycle-phase"
            >
              <div className={`h-2 w-2 rounded-full ${status.phase === "closed" ? "bg-slate-500" : status.phase === "liftoff" ? "bg-emerald-500 animate-pulse" : status.phase === "orbit" ? "bg-blue-500" : status.phase === "reentry" ? "bg-rose-500" : "bg-primary"}`} />
            </button>
          </div>
        </div>

        {/* Mission/Scanner Controls */}
        <div className="space-y-4">
          {/* Controls Row */}
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={selectedPack || ""}
              onValueChange={(value) => {
                setScanMode("mission");
                setSelectedPack(value);
              }}
            >
              <SelectTrigger 
                className="w-full sm:w-[200px] h-[40px] bg-black text-sm text-foreground border border-border animate-pulse-subtle"
                data-testid="select-mission"
              >
                <SelectValue placeholder="Select a mission...">
                  {selectedPack && missionPacks.find(p => p.id === selectedPack)?.name}
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="bg-black border-slate-700">
                {missionPacks.map((pack) => {
                  const riskLevels: Record<string, number> = { preflight: 2, lotto: 4, bluechip: 3, squeeze: 2, safe: 1, landing: 3 };
                  const riskLevel = riskLevels[pack.id] || 1;
                  
                  return (
                    <SelectItem 
                      key={pack.id} 
                      value={pack.id}
                      className="text-sm cursor-pointer"
                      data-testid={`mission-option-${pack.id}`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-semibold">{pack.name}</span>
                        <span 
                          className="text-[10px] font-bold uppercase"
                          style={{ 
                            color: riskLevel === 1 ? '#22c55e' : 
                                   riskLevel === 2 ? '#eab308' : 
                                   riskLevel === 3 ? '#f97316' : '#dc2626'
                          }}
                        >
                          {riskLevel === 1 ? 'LOW RISK' : 
                           riskLevel === 2 ? 'MODERATE' : 
                           riskLevel === 3 ? 'HIGH RISK' : 'VOLATILE'}
                        </span>
                        <span className="text-xs text-muted-foreground">{pack.description}</span>
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>

            {/* Mission Pack Quick Cards */}
            <div className="hidden sm:flex items-center gap-1.5 flex-1 overflow-x-auto">
              {missionPacks.map((pack) => {
                const riskLevels: Record<string, number> = { preflight: 2, lotto: 4, bluechip: 3, squeeze: 2, safe: 1, landing: 3 };
                const riskLevel = riskLevels[pack.id] || 1;
                const riskColor = riskLevel === 1 ? '#22c55e' : riskLevel === 2 ? '#eab308' : riskLevel === 3 ? '#f97316' : '#dc2626';
                const riskText = riskLevel === 1 ? 'LOW RISK' : riskLevel === 2 ? 'MODERATE' : riskLevel === 3 ? 'HIGH RISK' : 'VOLATILE';
                const isSelected = selectedPack === pack.id;
                
                return (
                  <button
                    key={pack.id}
                    onClick={() => {
                      setScanMode("mission");
                      setSelectedPack(pack.id);
                    }}
                    className={`px-2 py-1.5 rounded border text-xs font-medium transition-all whitespace-nowrap ${
                      isSelected 
                        ? 'bg-primary/20 border-primary text-primary' 
                        : 'bg-black border-border hover:border-primary/50 text-muted-foreground hover:text-foreground'
                    }`}
                    data-testid={`mission-card-${pack.id}`}
                  >
                    <span className="mr-1.5">{pack.name}</span>
                    <span 
                      className="text-[9px] font-bold uppercase"
                      style={{ color: riskColor }}
                    >
                      {riskText}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Content Grid - Results on left, AI Picks + Watchlist on right */}
          <div className="grid gap-2 sm:gap-4 lg:grid-cols-3">
            {/* Left Column: Mission Brief + Results */}
            <div className="lg:col-span-2 space-y-2 sm:space-y-4">
              <FlightCommander 
                insight={insight || null}
                isLoading={isInsightLoading}
                noMissionsAvailable={!!packHasNoStocks}
                selectedPackName={missionPacks.find(p => p.id === selectedPack)?.name}
                isAiScannerMode={false}
                aiScannerReady={false}
              />
              
              {/* Results Section */}
              <div className="space-y-2 sm:space-y-4">
                <div className="flex items-center justify-between mb-1">
                  <h2 className="text-sm font-bold text-primary uppercase tracking-wide ml-4">
                    {selectedPack === "preflight" ? "Pre-Market Movers" : `${missionPacks.find(p => p.id === selectedPack)?.name || "Mission"} Results`}
                  </h2>
                  <span className="text-sm text-muted-foreground">
                    {stocks.length + searchedStocks.length} {stocks.length + searchedStocks.length === 1 ? "stock" : "stocks"} found
                  </span>
                </div>
                <div className="max-h-[280px] overflow-y-auto rounded-lg border border-border">
                  <StockTable
                    stocks={[...searchedStocks, ...stocks]}
                    marketPhase={status.phase}
                    watchlist={watchlistSymbols}
                    onToggleWatchlist={handleToggleWatchlist}
                    onSelect={handleSelectStock}
                    onViewTechnicalPlay={handleViewTechnicalPlay}
                    isLoading={isStocksLoading}
                    selectedPackName={missionPacks.find(p => p.id === selectedPack)?.name}
                    selectedPackColor={missionPacks.find(p => p.id === selectedPack)?.color}
                  />
                </div>
              </div>
            </div>

            {/* Right Column: Search + AI Picks + Watchlist */}
            <div className="space-y-2 sm:space-y-4">
              {/* Search Bar */}
              <div>
                <p className="text-[10px] sm:text-xs text-muted-foreground mb-1 sm:mb-2">Search for any stock:</p>
                <StockSearch onStockFound={(stock) => {
                  if (!stocks.some(s => s.symbol === stock.symbol) && !searchedStocks.some(s => s.symbol === stock.symbol)) {
                    setSearchedStocks(prev => [stock, ...prev]);
                  }
                }} />
              </div>
              
              {/* AI Picks Panel */}
              <div className="rounded-lg border border-border bg-black p-2 sm:p-4 animate-pulse-subtle">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-bold text-primary uppercase tracking-wide flex items-center gap-2">
                    <svg viewBox="0 0 32 32" className="h-3 w-3">
                      <path
                        d="M16 4C9.4 4 4 9.4 4 16s5.4 12 12 12c1.5 0 2.9-.3 4.2-.7-4.8-1.8-8.2-6.4-8.2-11.8s3.4-10 8.2-11.8C18.9 4.3 17.5 4 16 4z"
                        fill="currentColor"
                      />
                    </svg>
                    GENERATE MOONSHOTS
                  </h3>
                  <button
                    onClick={() => scanMutation.mutate()}
                    disabled={scanMutation.isPending}
                    className="text-[10px] font-semibold px-2 py-1 rounded bg-primary/20 text-primary hover-elevate transition-all"
                    data-testid="button-scan-stocks"
                  >
                    {scanMutation.isPending ? "SCANNING..." : "SCAN"}
                  </button>
                </div>
                
                {scanMutation.isPending ? (
                  <div className="text-center py-4">
                    <div className="animate-spin h-5 w-5 border-2 border-primary border-t-transparent rounded-full mx-auto mb-2" />
                    <p className="text-xs text-muted-foreground">Analyzing stocks...</p>
                  </div>
                ) : scanResults && scanResults.length > 0 ? (
                  <div>
                    <div className="flex items-center justify-between px-2 py-1 text-[10px] text-muted-foreground uppercase tracking-wide border-b border-border bg-black sticky top-0 z-10">
                      <div className="flex items-center gap-2">
                        <span className="w-4">#</span>
                        <span>Symbol</span>
                        <span className="ml-1">Signal</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span>Setup</span>
                        <span>Target</span>
                      </div>
                    </div>
                    <div className="space-y-2 max-h-[180px] overflow-y-auto">
                    {scanResults.map((result, idx) => (
                      <div 
                        key={idx}
                        className="flex items-center justify-between p-2 rounded bg-slate-800 hover-elevate cursor-pointer"
                        onClick={() => {
                          const stock = allStocks.find(s => s.symbol === result.symbol);
                          if (stock) handleViewTechnicalPlay(stock);
                        }}
                      >
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className="w-4 text-xs text-muted-foreground">{idx + 1}</span>
                          <span className="font-bold text-sm text-foreground">{result.symbol}</span>
                          <span 
                            className="text-[10px] font-bold px-1.5 py-0.5 rounded"
                            style={{
                              backgroundColor: result.confidence === "HIGH" ? "rgba(34, 197, 94, 0.2)" : 
                                               result.confidence === "MEDIUM" ? "rgba(234, 179, 8, 0.2)" : "rgba(239, 68, 68, 0.2)",
                              color: result.confidence === "HIGH" ? "#22c55e" : 
                                     result.confidence === "MEDIUM" ? "#eab308" : "#ef4444"
                            }}
                          >
                            {result.confidence}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-[10px] text-muted-foreground truncate max-w-[80px]" title={result.technicalSetup}>
                            {result.technicalSetup || "—"}
                          </span>
                          <span className="text-xs font-semibold text-emerald-400 w-10 text-right">
                            {result.potentialUpside}
                          </span>
                        </div>
                      </div>
                    ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground text-center py-4">
                    Click SCAN to find AI opportunities
                  </p>
                )}
              </div>

              {/* Watchlist */}
              <WatchlistPanel
                items={watchlist}
                onRemove={handleRemoveFromWatchlist}
                onSelect={handleWatchlistSelect}
                onClearAll={handleClearWatchlist}
              />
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

      <TechnicalPlayModal
        stock={technicalPlayStock}
        isOpen={technicalPlayStock !== null}
        onClose={() => setTechnicalPlayStock(null)}
        onAddToWatchlist={handleToggleWatchlist}
        isInWatchlist={technicalPlayStock ? watchlistSymbols.includes(technicalPlayStock.symbol) : false}
        isPending={addToWatchlistMutation.isPending}
      />
    </div>
  );
}
