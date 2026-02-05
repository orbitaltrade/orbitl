import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, TrendingDown, ArrowUpDown, ArrowUp, ArrowDown, BarChart3, Eye, RefreshCw, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  TableCell,
  TableHead,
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
  onSelect: (stock: Stock) => void;
  onViewTechnicalPlay: (stock: Stock) => void;
  onViewChart: (stock: Stock) => void;
  onRefresh?: () => void;
  isLoading?: boolean;
  isRefreshing?: boolean;
  isError?: boolean;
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
  onSelect,
  onViewTechnicalPlay,
  onViewChart,
  onRefresh,
  isLoading,
  isRefreshing,
  isError,
  selectedPackName,
  selectedPackColor,
}: StockTableProps) {
  const canWatch = marketPhase !== "closed";
  const [sortColumn, setSortColumn] = useState<SortColumn>("rank");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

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
      <div className="rounded-lg border border-border bg-black overflow-hidden">
        {/* Loading message */}
        <div className="flex flex-col items-center justify-center py-12 gap-4">
          <div className="relative">
            <div className="w-12 h-12 border-4 border-primary/20 rounded-full"></div>
            <div className="absolute top-0 left-0 w-12 h-12 border-4 border-transparent border-t-primary rounded-full animate-spin"></div>
          </div>
          <div className="text-center">
            <p className="text-primary font-semibold text-lg">Scanning Markets...</p>
            <p className="text-muted-foreground text-sm mt-1">Fetching live stock data from Finnhub</p>
          </div>
        </div>
        {/* Table rows skeleton */}
        <div className="divide-y divide-border/50">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 p-3" style={{ opacity: 0.6 - i * 0.1 }}>
              <div className="h-5 w-8 rounded shimmer" />
              <div className="flex flex-col gap-1.5">
                <div className="h-4 w-16 rounded shimmer" />
                <div className="h-3 w-24 rounded shimmer" />
              </div>
              <div className="h-5 w-20 rounded shimmer" />
              <div className="h-5 w-16 rounded shimmer" />
              <div className="flex-1" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  
  return (
    <div className="rounded-lg border border-border bg-black overflow-hidden">
      {/* Refresh Bar */}
      {onRefresh && (
        <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-black/50">
          <span className="text-xs text-muted-foreground">
            {stocks.length} stocks found
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="h-7 px-2 gap-1.5 text-xs"
            data-testid="button-refresh-data"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? 'Refreshing...' : 'Refresh Data'}
          </Button>
        </div>
      )}
      <div className="max-h-[420px] overflow-y-auto [&_table]:table-fixed">
        <table className="w-full caption-bottom text-sm">
          <thead className="sticky top-0 z-20 bg-black [&_tr]:border-b">
            <TableRow className="border-border hover:bg-transparent">
              <TableHead 
                className="hidden sm:table-cell w-20 text-xs font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer hover:text-foreground transition-colors pl-4"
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
                className="hidden sm:table-cell text-xs font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer hover:text-foreground transition-colors text-right"
                onClick={() => handleSort("volume")}
                data-testid="sort-volume"
              >
                <div className="flex items-center justify-end gap-1">
                  Volume
                  <SortIcon column="volume" />
                </div>
              </TableHead>
              <TableHead 
                className="hidden sm:table-cell text-xs font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer hover:text-foreground transition-colors text-center"
                onClick={() => handleSort("relVol")}
                data-testid="sort-relvol"
              >
                <div className="flex items-center justify-center gap-1">
                  Rel. Vol
                  <SortIcon column="relVol" />
                </div>
              </TableHead>
              <TableHead className="text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <span className="hidden sm:inline">Watchlist</span>
                <span className="sm:hidden">+</span>
              </TableHead>
              <TableHead className="text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Summary
              </TableHead>
              <TableHead className="hidden sm:table-cell text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground pl-2 pr-4">
                Chart
              </TableHead>
            </TableRow>
          </thead>
          <tbody className="[&_tr:last-child]:border-0">
            {sortedStocks.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8">
                  {isError ? (
                    <div className="space-y-1">
                      <p className="text-sm text-red-400 font-medium">Failed to load stocks</p>
                      <p className="text-xs text-muted-foreground">Check your connection and try again</p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">
                        {selectedPackName 
                          ? `No stocks match ${selectedPackName} criteria right now`
                          : "Select a mission to view stocks"
                        }
                      </p>
                      {selectedPackName && (
                        <p className="text-xs text-emerald-400">Data loaded successfully - 0 results</p>
                      )}
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ) : sortedStocks.map((stock) => {
              const isPositive = stock.changePercent >= 0;
              const isInWatchlist = watchlist.includes(stock.symbol);
              const originalRank = stocks.findIndex(s => s.id === stock.id) + 1;

              return (
                <TableRow 
                  key={stock.id} 
                  className="border-border hover-elevate cursor-pointer"
                  data-testid={`row-stock-${stock.symbol}`}
                  onClick={() => onSelect(stock)}
                >
                  <TableCell className="hidden sm:table-cell font-mono text-sm pl-4">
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
                  <TableCell className="hidden sm:table-cell text-right font-mono text-sm text-muted-foreground" data-testid={`text-volume-${stock.symbol}`}>
                    {formatVolume(stock.volume)}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-center" data-testid={`text-relvol-${stock.symbol}`}>
                    {stock.relativeVolume ? (
                      <span className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-xs font-semibold ${
                        stock.relativeVolume >= 10 
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                          : stock.relativeVolume >= 2 
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            : 'bg-zinc-700/50 text-zinc-400 border border-zinc-600/30'
                      }`}>
                        {stock.relativeVolume.toFixed(1)}x
                      </span>
                    ) : '-'}
                  </TableCell>
                  <TableCell className="text-center">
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
                  </TableCell>
                  <TableCell className="text-center">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        onViewTechnicalPlay(stock);
                      }}
                      data-testid={`summary-btn-${stock.symbol}`}
                      title="AI Summary"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell pl-2">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        onViewChart(stock);
                      }}
                      data-testid={`chart-btn-${stock.symbol}`}
                    >
                      <BarChart3 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
