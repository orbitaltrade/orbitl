import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, TrendingDown, ArrowUpDown, ArrowUp, ArrowDown, BarChart3, Eye, RefreshCw, Plus, ExternalLink, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Stock, MarketPhase } from "@shared/schema";

type SortColumn = "rank" | "symbol" | "price" | "change" | "volume" | "relVol" | "mktCap";
type SortDirection = "asc" | "desc";

interface StockTableProps {
  stocks: Stock[];
  marketPhase: MarketPhase;
  watchlist: string[];
  onToggleWatchlist: (stockId: string) => void;
  onSimulateTrade: (stock: Stock) => void;
  onViewTechnicalPlay: (stock: Stock) => void;
  isLoading?: boolean;
  selectedPackName?: string;
  selectedPackColor?: string;
}

function formatVolume(volume: number): string {
  if (volume >= 1000000000) {
    return `${(volume / 1000000000).toFixed(1)}B`;
  }
  if (volume >= 1000000) {
    return `${(volume / 1000000).toFixed(1)}M`;
  }
  if (volume >= 1000) {
    return `${(volume / 1000).toFixed(1)}K`;
  }
  return volume.toString();
}

function formatMarketCap(cap: number): string {
  if (cap >= 1000000000000) {
    return `$${(cap / 1000000000000).toFixed(1)}T`;
  }
  if (cap >= 1000000000) {
    return `$${(cap / 1000000000).toFixed(1)}B`;
  }
  if (cap >= 1000000) {
    return `$${(cap / 1000000).toFixed(1)}M`;
  }
  return `$${cap.toLocaleString()}`;
}

function formatCountdown(seconds: number): string {
  if (seconds <= 0) return "Refreshing...";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function RefreshCountdown() {
  const [countdown, setCountdown] = useState<number>(0);
  
  const { data } = useQuery<{ secondsUntilRefresh: number }>({
    queryKey: ["/api/data/refresh-countdown"],
    refetchInterval: 30000, // Refresh the countdown info every 30 seconds
  });

  useEffect(() => {
    if (data?.secondsUntilRefresh) {
      setCountdown(data.secondsUntilRefresh);
    }
  }, [data]);

  useEffect(() => {
    if (countdown <= 0) return;
    const interval = setInterval(() => {
      setCountdown(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [countdown > 0]);

  return (
    <div className="flex items-center justify-center gap-2 mt-4 text-sm">
      <RefreshCw className={`h-4 w-4 text-primary ${countdown <= 0 ? 'animate-spin' : ''}`} />
      <span className="text-muted-foreground">Next scan in:</span>
      <span className="font-mono text-primary font-semibold" data-testid="refresh-countdown">
        {formatCountdown(countdown)}
      </span>
    </div>
  );
}

export function StockTable({
  stocks,
  marketPhase,
  watchlist,
  onToggleWatchlist,
  onSimulateTrade,
  onViewTechnicalPlay,
  isLoading,
  selectedPackName,
  selectedPackColor,
}: StockTableProps) {
  const canWatch = marketPhase !== "closed";
  const [sortColumn, setSortColumn] = useState<SortColumn>("rank");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [selectedChartSymbol, setSelectedChartSymbol] = useState<string | null>(null);

  // Reset sort to rank ascending when mission pack changes
  useEffect(() => {
    setSortColumn("rank");
    setSortDirection("asc");
  }, [selectedPackName]);

  const handleSort = (column: SortColumn) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortColumn(column);
      setSortDirection(column === "symbol" ? "asc" : "desc");
    }
  };

  const sortedStocks = useMemo(() => {
    const sorted = [...stocks];
    sorted.sort((a, b) => {
      let comparison = 0;
      switch (sortColumn) {
        case "rank":
          comparison = stocks.indexOf(a) - stocks.indexOf(b);
          break;
        case "symbol":
          comparison = a.symbol.localeCompare(b.symbol);
          break;
        case "price":
          comparison = a.price - b.price;
          break;
        case "change":
          comparison = a.changePercent - b.changePercent;
          break;
        case "volume":
          comparison = a.volume - b.volume;
          break;
        case "relVol":
          comparison = a.relativeVolume - b.relativeVolume;
          break;
        case "mktCap":
          comparison = a.marketCap - b.marketCap;
          break;
      }
      return sortDirection === "asc" ? comparison : -comparison;
    });
    return sorted;
  }, [stocks, sortColumn, sortDirection]);

  const SortIcon = ({ column }: { column: SortColumn }) => {
    if (sortColumn !== column) {
      return <ArrowUpDown className="h-3 w-3 opacity-50" />;
    }
    return sortDirection === "asc" 
      ? <ArrowUp className="h-3 w-3 text-primary" />
      : <ArrowDown className="h-3 w-3 text-primary" />;
  };

  if (isLoading) {
    return (
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        {/* Table header skeleton */}
        <div className="border-b border-border bg-muted/30 p-3">
          <div className="flex items-center gap-4">
            <div className="h-4 w-8 rounded shimmer" />
            <div className="h-4 w-20 rounded shimmer" />
            <div className="h-4 w-16 rounded shimmer" />
            <div className="h-4 w-14 rounded shimmer" />
            <div className="h-4 w-12 rounded shimmer" />
            <div className="flex-1" />
            <div className="h-4 w-16 rounded shimmer" />
          </div>
        </div>
        {/* Table rows skeleton */}
        <div className="divide-y divide-border/50">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 p-3" style={{ opacity: 1 - i * 0.08 }}>
              <div className="h-5 w-8 rounded shimmer" />
              <div className="flex flex-col gap-1.5">
                <div className="h-4 w-16 rounded shimmer" />
                <div className="h-3 w-24 rounded shimmer" />
              </div>
              <div className="h-5 w-20 rounded shimmer" />
              <div className="h-5 w-16 rounded shimmer" />
              <div className="h-5 w-14 rounded shimmer" />
              <div className="flex-1" />
              <div className="flex gap-2">
                <div className="h-8 w-8 rounded shimmer" />
                <div className="h-8 w-8 rounded shimmer" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Glow effect based on selected mission pack color
  const glowStyles: Record<string, string> = {
    amber: "shadow-[0_0_30px_-5px_rgba(245,158,11,0.3)]",
    emerald: "shadow-[0_0_30px_-5px_rgba(16,185,129,0.3)]",
    blue: "shadow-[0_0_30px_-5px_rgba(59,130,246,0.3)]",
    rose: "shadow-[0_0_30px_-5px_rgba(244,63,94,0.3)]",
  };
  const glowClass = selectedPackColor ? glowStyles[selectedPackColor] || "" : "";

  if (stocks.length === 0) {
    return (
      <div className={`rounded-lg border border-border bg-card p-12 text-center transition-shadow duration-500 ${glowClass}`}>
        <BarChart3 className="h-12 w-12 mx-auto text-primary/50 mb-4" />
        <h3 className="text-lg font-semibold text-primary mb-2">
          {selectedPackName ? "NO TARGETS FOR THIS MISSION" : "MARKET DATA UNAVAILABLE"}
        </h3>
        <p className="text-sm text-muted-foreground">
          {selectedPackName 
            ? `No stocks currently match the ${selectedPackName} criteria. Try another mission pack.`
            : "Real-time data will appear when market opens"
          }
        </p>
        {!selectedPackName && <RefreshCountdown />}
      </div>
    );
  }

  return (
    <div className={`rounded-lg border border-border bg-card overflow-hidden transition-shadow duration-500 ${glowClass}`}>
      {/* TradingView Chart Section */}
      {selectedChartSymbol && (
        <div className="border-b border-primary/30 bg-black overflow-hidden" data-testid="stocktable-tradingview-widget">
          <div className="p-2 border-b border-primary/20 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              <span className="text-sm font-semibold text-primary">LIVE CHART: {selectedChartSymbol}</span>
            </div>
            <div className="flex items-center gap-2">
              <a 
                href={`https://www.tradingview.com/chart/?symbol=${selectedChartSymbol}`} 
                target="_blank" 
                rel="noopener noreferrer"
                data-testid="stocktable-tradingview-link"
              >
                <Button size="sm" variant="ghost" className="h-7 text-xs">
                  <ExternalLink className="h-3 w-3 mr-1" />
                  Open TradingView
                </Button>
              </a>
              <Button 
                size="icon" 
                variant="ghost" 
                className="h-6 w-6" 
                onClick={() => setSelectedChartSymbol(null)}
                data-testid="stocktable-close-chart"
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          </div>
          <iframe
            src={`https://s.tradingview.com/widgetembed/?symbol=${selectedChartSymbol}&interval=D&hidesidetoolbar=1&symboledit=0&saveimage=0&toolbarbg=000000&studies=[]&theme=dark&style=1&timezone=America/New_York&withdateranges=0&hidevolume=0&width=100%25&height=280&colorTheme=dark`}
            title={`${selectedChartSymbol} TradingView Chart`}
            className="w-full"
            style={{ height: "280px", border: "none" }}
            data-testid="stocktable-tradingview-iframe"
          />
        </div>
      )}
      <div>
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead 
                className="w-20 text-xs font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                onClick={() => handleSort("rank")}
                data-testid="sort-rank"
              >
                <div className="flex items-center gap-1">
                  Rank
                  <SortIcon column="rank" />
                </div>
              </TableHead>
              <TableHead 
                className="text-xs font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                onClick={() => handleSort("symbol")}
                data-testid="sort-symbol"
              >
                <div className="flex items-center gap-1">
                  Symbol
                  <SortIcon column="symbol" />
                </div>
              </TableHead>
              <TableHead 
                className="text-xs font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                onClick={() => handleSort("price")}
                data-testid="sort-price"
              >
                <div className="flex items-center gap-1">
                  Price
                  <SortIcon column="price" />
                </div>
              </TableHead>
              <TableHead 
                className="text-xs font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                onClick={() => handleSort("change")}
                data-testid="sort-change"
              >
                <div className="flex items-center gap-1">
                  Change
                  <SortIcon column="change" />
                </div>
              </TableHead>
              <TableHead 
                className="text-xs font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                onClick={() => handleSort("volume")}
                data-testid="sort-volume"
              >
                <div className="flex items-center gap-1">
                  Volume
                  <SortIcon column="volume" />
                </div>
              </TableHead>
              <TableHead 
                className="text-xs font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                onClick={() => handleSort("relVol")}
                data-testid="sort-relvol"
              >
                <div className="flex items-center gap-1">
                  Rel Vol
                  <SortIcon column="relVol" />
                </div>
              </TableHead>
              <TableHead className="text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Chart
              </TableHead>
              <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedStocks.map((stock) => {
              const isPositive = stock.changePercent >= 0;
              const isInWatchlist = watchlist.includes(stock.symbol);
              const originalRank = stocks.findIndex(s => s.id === stock.id) + 1;

              return (
                <TableRow 
                  key={stock.id} 
                  className="border-border hover-elevate cursor-pointer"
                  data-testid={`row-stock-${stock.symbol}`}
                  onClick={() => onSimulateTrade(stock)}
                >
                  <TableCell className="font-mono text-sm">
                    <Badge 
                      variant="outline" 
                      className={`border-0 ${originalRank === 1 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
                      data-testid={`badge-rank-${stock.symbol}`}
                    >
                      #{originalRank}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-semibold text-foreground" data-testid={`text-symbol-${stock.symbol}`}>{stock.symbol}</span>
                      <span className="text-xs text-muted-foreground truncate max-w-[120px]" data-testid={`text-name-${stock.symbol}`}>
                        {stock.name}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono font-semibold text-foreground" data-testid={`text-price-${stock.symbol}`}>
                    ${stock.price.toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5" data-testid={`text-change-${stock.symbol}`}>
                      {isPositive ? (
                        <TrendingUp className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <TrendingDown className="h-4 w-4 text-red-500" />
                      )}
                      <span className={`font-mono font-semibold ${isPositive ? 'text-emerald-400' : 'text-red-500'}`}>
                        {isPositive ? '+' : ''}{stock.changePercent.toFixed(2)}%
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-sm text-foreground" data-testid={`text-volume-${stock.symbol}`}>
                    {formatVolume(stock.volume)}
                  </TableCell>
                  <TableCell>
                    <Badge 
                      variant="outline" 
                      className={`border-0 font-mono ${stock.relativeVolume >= 3 ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'}`}
                      data-testid={`badge-relvol-${stock.symbol}`}
                    >
                      {stock.relativeVolume > 0 ? `${stock.relativeVolume.toFixed(1)}x` : 'N/A'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedChartSymbol(
                          selectedChartSymbol === stock.symbol ? null : stock.symbol
                        );
                      }}
                      className={selectedChartSymbol === stock.symbol ? "text-primary" : ""}
                      data-testid={`chart-btn-${stock.symbol}`}
                    >
                      <BarChart3 className={`h-4 w-4 ${selectedChartSymbol === stock.symbol ? "fill-primary" : ""}`} />
                    </Button>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWatchlist(stock.symbol);
                        }}
                        data-testid={`watchlist-btn-${stock.symbol}`}
                        title={isInWatchlist ? "Remove from Watchlist" : "Add to Watchlist"}
                      >
                        {isInWatchlist ? (
                          <div className="w-4 h-0.5 bg-red-600 rounded-full" />
                        ) : (
                          <Plus className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSimulateTrade(stock);
                        }}
                        data-testid={`view-btn-${stock.symbol}`}
                        title="View Details"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
