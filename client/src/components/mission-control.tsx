import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { X, Plus, Target, TrendingUp, TrendingDown, AlertTriangle, Clock, Rocket, Eye, ArrowUpDown, Search, BarChart3 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import type { Stock, WatchlistItem } from "@shared/schema";

type PickerSortField = "symbol" | "price" | "change";
type PickerSortDirection = "asc" | "desc";

interface MissionControlProps {
  stocks: Stock[];
  pinnedSymbols: string[];
  onPinStock: (symbol: string) => void;
  onUnpinStock: (symbol: string) => void;
  onSelectStock: (stock: Stock) => void;
  watchlist?: WatchlistItem[];
}

type SignalType = "BUY" | "HOLD" | "WAIT" | "CAUTION";

function getSignal(stock: Stock): { signal: SignalType; reason: string; color: string } {
  const change = stock.changePercent;
  const relVol = stock.relativeVolume || 1;
  
  if (change > 5 && relVol > 2) {
    return { signal: "BUY", reason: "Strong momentum + high volume", color: "emerald" };
  } else if (change > 3 && relVol > 1.5) {
    return { signal: "BUY", reason: "Positive trend with volume", color: "emerald" };
  } else if (change < -5) {
    return { signal: "CAUTION", reason: "Sharp decline - wait for reversal", color: "rose" };
  } else if (change < -2) {
    return { signal: "WAIT", reason: "Pullback in progress", color: "amber" };
  } else if (Math.abs(change) < 1 && relVol < 1) {
    return { signal: "HOLD", reason: "Low activity - no clear signal", color: "slate" };
  } else if (change > 0 && relVol > 1) {
    return { signal: "HOLD", reason: "Steady uptrend", color: "blue" };
  } else {
    return { signal: "WAIT", reason: "Watching for setup", color: "amber" };
  }
}

function formatPrice(price: number): string {
  return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatVolume(volume: number): string {
  if (volume >= 1000000) return `${(volume / 1000000).toFixed(1)}M`;
  if (volume >= 1000) return `${(volume / 1000).toFixed(0)}K`;
  return volume.toString();
}

function calculateLevels(stock: Stock) {
  const currentPrice = stock.price;
  const volatility = Math.abs(stock.changePercent) / 100;
  const avgVolatility = Math.max(volatility, 0.02);
  
  const isUptrend = stock.changePercent > 0;
  
  // Use same calculation as Technical Analysis modal
  const stopLoss = isUptrend
    ? currentPrice * (1 - avgVolatility * 1.0)
    : currentPrice * (1 + avgVolatility * 1.0);
    
  const target = isUptrend
    ? currentPrice * (1 + avgVolatility * 1.5)
    : currentPrice * (1 - avgVolatility * 1.5);
  
  return {
    stopLoss: stopLoss.toFixed(2),
    target: target.toFixed(2),
    isUptrend,
  };
}

function getSignalLabel(signal: SignalType): string {
  switch (signal) {
    case "BUY": return "BULLISH";
    case "HOLD": return "NEUTRAL";
    case "WAIT": return "CAUTIOUS";
    case "CAUTION": return "BEARISH";
    default: return "NEUTRAL";
  }
}

function StockCard({ stock, onUnpin, onSelect }: { stock: Stock; onUnpin: () => void; onSelect: () => void }) {
  const { signal } = getSignal(stock);
  const levels = calculateLevels(stock);
  const isPositive = stock.changePercent >= 0;
  const target = parseFloat(levels.target);
  const estJump = target - stock.price;
  
  const signalColors: Record<SignalType, string> = {
    BUY: "bg-emerald-500/30 text-emerald-400 border-emerald-500/50",
    HOLD: "bg-blue-500/30 text-blue-400 border-blue-500/50",
    WAIT: "bg-amber-500/30 text-amber-400 border-amber-500/50",
    CAUTION: "bg-rose-500/30 text-rose-400 border-rose-500/50",
  };

  const tradingViewUrl = `https://www.tradingview.com/chart/?symbol=${stock.symbol}`;

  return (
    <div 
      className="group relative flex-1 min-w-[280px] rounded-lg border border-white/20 bg-black p-4 cursor-pointer hover:border-primary/50 transition-all"
      onClick={onSelect}
      data-testid={`mission-card-${stock.symbol}`}
    >
      <button
        onClick={(e) => { e.stopPropagation(); onUnpin(); }}
        className="absolute top-2 right-2 p-1 rounded-full hover:bg-white/10 transition-colors opacity-0 group-hover:opacity-100"
        data-testid={`button-unpin-${stock.symbol}`}
      >
        <X className="h-4 w-4 text-muted-foreground" />
      </button>

      {/* Header: Symbol & Change Badge */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-xl font-bold text-primary tracking-wide">{stock.symbol}</h3>
          <p className="text-[10px] text-muted-foreground truncate max-w-[150px]">{stock.name}</p>
        </div>
        <div className={`flex items-center gap-1 px-2 py-1 rounded ${isPositive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
          {isPositive ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
          <span className="text-sm font-bold">{isPositive ? '+' : ''}{stock.changePercent.toFixed(2)}%</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        {/* Price */}
        <div className="bg-white/5 rounded p-2 border border-white/10">
          <span className="text-muted-foreground block mb-0.5">Price</span>
          <span className="text-lg font-bold font-mono text-foreground">${formatPrice(stock.price)}</span>
        </div>
        
        {/* Price Target */}
        <div className="bg-white/5 rounded p-2 border border-white/10">
          <span className="text-muted-foreground block mb-0.5">Price Target</span>
          <span className="text-lg font-bold font-mono text-emerald-400">${levels.target}</span>
        </div>
        
        {/* Est. Jump */}
        <div className="bg-white/5 rounded p-2 border border-white/10">
          <span className="text-muted-foreground block mb-0.5">Est. Jump</span>
          <span className={`text-lg font-bold font-mono ${estJump >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {estJump >= 0 ? '+' : ''}${estJump.toFixed(2)}
          </span>
        </div>
        
        {/* Signal */}
        <div className="bg-white/5 rounded p-2 border border-white/10">
          <span className="text-muted-foreground block mb-0.5">Signal</span>
          <Badge 
            variant="outline" 
            className={`text-xs font-semibold ${signalColors[signal]}`}
          >
            {getSignalLabel(signal)}
          </Badge>
        </div>
      </div>

      {/* Chart Link */}
      <div className="mt-3 flex justify-end">
        <a 
          href={tradingViewUrl} 
          target="_blank" 
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors"
          data-testid={`chart-link-${stock.symbol}`}
        >
          <BarChart3 className="h-4 w-4" />
          <span>View Chart</span>
        </a>
      </div>
    </div>
  );
}

export function MissionControl({ stocks, pinnedSymbols, onPinStock, onUnpinStock, onSelectStock, watchlist = [] }: MissionControlProps) {
  const [showWatchlistPicker, setShowWatchlistPicker] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [pickerSortField, setPickerSortField] = useState<PickerSortField>("change");
  const [pickerSortDir, setPickerSortDir] = useState<PickerSortDirection>("desc");
  
  const pinnedStocks = pinnedSymbols
    .map(symbol => stocks.find(s => s.symbol === symbol))
    .filter((s): s is Stock => s !== undefined);
  
  // Filter out already pinned stocks from watchlist
  const availableWatchlist = watchlist.filter(item => !pinnedSymbols.includes(item.stock.symbol));
  
  // Filter by search
  const filteredWatchlist = availableWatchlist.filter(item => 
    item.stock.symbol.toLowerCase().includes(pickerSearch.toLowerCase()) ||
    item.stock.name.toLowerCase().includes(pickerSearch.toLowerCase())
  );
  
  // Sort watchlist
  const sortedWatchlist = [...filteredWatchlist].sort((a, b) => {
    let comparison = 0;
    switch (pickerSortField) {
      case "symbol":
        comparison = a.stock.symbol.localeCompare(b.stock.symbol);
        break;
      case "price":
        comparison = b.stock.price - a.stock.price;
        break;
      case "change":
        comparison = b.stock.changePercent - a.stock.changePercent;
        break;
    }
    return pickerSortDir === "asc" ? -comparison : comparison;
  });
  
  const handlePickerSort = (field: PickerSortField) => {
    if (pickerSortField === field) {
      setPickerSortDir(pickerSortDir === "desc" ? "asc" : "desc");
    } else {
      setPickerSortField(field);
      setPickerSortDir("desc");
    }
  };
  
  const handleAddFromWatchlist = (symbol: string) => {
    onPinStock(symbol);
    setShowWatchlistPicker(false);
    setPickerSearch("");
  };

  const WatchlistPickerDialog = (
    <Dialog open={showWatchlistPicker} onOpenChange={(open) => {
      setShowWatchlistPicker(open);
      if (!open) setPickerSearch("");
    }}>
      <DialogContent className="sm:max-w-lg bg-background/95 backdrop-blur-xl border-primary/30">
        <DialogHeader className="border-b border-primary/20 pb-3">
          <DialogTitle className="flex items-center gap-2 text-primary">
            <Target className="h-5 w-5" />
            Add to Mission Control
          </DialogTitle>
        </DialogHeader>
        
        {availableWatchlist.length === 0 ? (
          <div className="py-8 text-center">
            <Eye className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
            <p className="text-sm text-muted-foreground">
              {watchlist.length === 0 
                ? "Your watchlist is empty. Add stocks to your watchlist first."
                : "All watchlist stocks are already pinned."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search watchlist..."
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                className="pl-9 bg-black/40 border-border/50 focus:border-primary/50"
                data-testid="input-picker-search"
              />
            </div>
            
            {/* Sort Headers */}
            <div className="flex items-center gap-2 px-3 py-2 bg-black/40 rounded-md text-xs font-medium text-muted-foreground">
              <button
                onClick={() => handlePickerSort("symbol")}
                className="flex items-center gap-1 hover:text-primary transition-colors flex-1"
                data-testid="button-sort-symbol"
              >
                SYMBOL
                {pickerSortField === "symbol" && (
                  <ArrowUpDown className="h-3 w-3 text-primary" />
                )}
              </button>
              <button
                onClick={() => handlePickerSort("price")}
                className="flex items-center gap-1 hover:text-primary transition-colors w-20 justify-end"
                data-testid="button-sort-price"
              >
                PRICE
                {pickerSortField === "price" && (
                  <ArrowUpDown className="h-3 w-3 text-primary" />
                )}
              </button>
              <button
                onClick={() => handlePickerSort("change")}
                className="flex items-center gap-1 hover:text-primary transition-colors w-24 justify-end"
                data-testid="button-sort-change"
              >
                CHANGE
                {pickerSortField === "change" && (
                  <ArrowUpDown className="h-3 w-3 text-primary" />
                )}
              </button>
            </div>
            
            {/* Stock List */}
            <ScrollArea className="h-[320px]">
              {sortedWatchlist.length === 0 ? (
                <div className="py-6 text-center text-sm text-muted-foreground">
                  No stocks match your search
                </div>
              ) : (
                <div className="space-y-1">
                  {sortedWatchlist.map((item) => {
                    const isPositive = item.stock.changePercent >= 0;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleAddFromWatchlist(item.stock.symbol)}
                        className="w-full flex items-center gap-2 px-3 py-2.5 rounded-md bg-black/20 hover:bg-white/10 hover:border-primary/30 border border-transparent transition-all group"
                        data-testid={`watchlist-pick-${item.stock.symbol}`}
                      >
                        <div className="flex-1 flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-md bg-white/10 flex items-center justify-center">
                            <span className="text-xs font-bold text-primary">
                              {item.stock.symbol.slice(0, 2)}
                            </span>
                          </div>
                          <div className="flex flex-col items-start min-w-0">
                            <span className="font-semibold text-foreground group-hover:text-primary transition-colors">
                              {item.stock.symbol}
                            </span>
                            <span className="text-xs text-muted-foreground truncate max-w-[180px]">
                              {item.stock.name}
                            </span>
                          </div>
                        </div>
                        <div className="w-20 text-right">
                          <span className="font-mono text-sm text-foreground">
                            ${item.stock.price.toFixed(2)}
                          </span>
                        </div>
                        <div className="w-24 flex justify-end">
                          <div className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium ${
                            isPositive 
                              ? "bg-emerald-500/15 text-emerald-400" 
                              : "bg-rose-500/15 text-rose-400"
                          }`}>
                            {isPositive ? (
                              <TrendingUp className="h-3 w-3" />
                            ) : (
                              <TrendingDown className="h-3 w-3" />
                            )}
                            {isPositive ? "+" : ""}{item.stock.changePercent.toFixed(2)}%
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
            
            {/* Footer hint */}
            <div className="text-center text-xs text-muted-foreground pt-2 border-t border-border/30">
              Click a stock to pin it to Mission Control
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
  
  if (pinnedStocks.length === 0) {
    return (
      <>
        <Card className="p-4 bg-card/50 border-primary/20">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-bold text-primary tracking-wide">MISSION CONTROL</h2>
              <Badge variant="outline" className="ml-2 text-xs border-primary/30 text-primary/70">
                Pin up to 3 stocks
              </Badge>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowWatchlistPicker(true)}
              className="border-primary/30 text-primary hover:bg-primary/10"
              data-testid="button-add-mission-stock"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Stock
            </Button>
          </div>
          <div className="rounded-lg border border-white/10 bg-black/20 p-8 text-center">
            <Target className="h-10 w-10 mx-auto text-muted-foreground/30 mb-3" />
            <p className="text-sm text-muted-foreground">
              No stocks pinned yet. Add from your watchlist or use the pin icon on any stock.
            </p>
          </div>
        </Card>
        {WatchlistPickerDialog}
      </>
    );
  }

  return (
    <>
      <Card className="p-4 bg-card/50 border-primary/20">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-bold text-primary tracking-wide">MISSION CONTROL</h2>
            <Badge variant="outline" className="ml-2 text-xs border-primary/30 text-primary/70">
              {pinnedStocks.length}/3 stocks
            </Badge>
          </div>
          {pinnedStocks.length < 3 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowWatchlistPicker(true)}
              className="border-primary/30 text-primary hover:bg-primary/10"
              data-testid="button-add-mission-stock"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Stock
            </Button>
          )}
        </div>
        
        <div className="flex gap-4 flex-wrap">
          {pinnedStocks.map(stock => (
            <StockCard 
              key={stock.symbol}
              stock={stock}
              onUnpin={() => onUnpinStock(stock.symbol)}
              onSelect={() => onSelectStock(stock)}
            />
          ))}
        </div>
      </Card>
      {WatchlistPickerDialog}
    </>
  );
}
