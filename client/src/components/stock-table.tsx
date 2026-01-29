import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, TrendingDown, Plus, ArrowUpDown, Volume2, BarChart3, LineChart, Eye, Clock, RefreshCw } from "lucide-react";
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

interface StockTableProps {
  stocks: Stock[];
  marketPhase: MarketPhase;
  watchlist: string[];
  onAddToWatchlist: (stockId: string) => void;
  onSimulateTrade: (stock: Stock) => void;
  onViewTechnicalPlay: (stock: Stock) => void;
  isLoading?: boolean;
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
  onAddToWatchlist,
  onSimulateTrade,
  onViewTechnicalPlay,
  isLoading,
}: StockTableProps) {
  const canTrade = marketPhase === "liftoff" || marketPhase === "orbit";
  const canWatch = marketPhase !== "closed";

  if (isLoading) {
    return (
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="p-4 space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <div className="h-8 w-16 rounded shimmer" />
              <div className="h-8 w-32 rounded shimmer" />
              <div className="h-8 flex-1 rounded shimmer" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (stocks.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-12 text-center">
        <BarChart3 className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
        <h3 className="text-lg font-semibold text-foreground mb-2">No Stocks Found</h3>
        <p className="text-sm text-muted-foreground">
          No stocks currently match this mission pack's criteria.
        </p>
        <RefreshCountdown />
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="w-20 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <div className="flex items-center gap-1">
                  Rank
                </div>
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Symbol
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Price
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <div className="flex items-center gap-1">
                  Change
                  <ArrowUpDown className="h-3 w-3" />
                </div>
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Volume2 className="h-3 w-3" />
                  Volume
                </div>
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Rel Vol
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Mkt Cap
              </TableHead>
              <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {stocks.map((stock, index) => {
              const isPositive = stock.changePercent >= 0;
              const isInWatchlist = watchlist.includes(stock.id);

              return (
                <TableRow 
                  key={stock.id} 
                  className="border-border hover-elevate cursor-pointer"
                  data-testid={`row-stock-${stock.symbol}`}
                  onClick={() => onViewTechnicalPlay(stock)}
                >
                  <TableCell className="font-mono text-sm">
                    <Badge 
                      variant="outline" 
                      className={`border-0 ${index === 0 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
                      data-testid={`badge-rank-${stock.symbol}`}
                    >
                      #{index + 1}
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
                        <TrendingDown className="h-4 w-4 text-rose-400" />
                      )}
                      <span className={`font-mono font-semibold ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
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
                      className={`border-0 font-mono ${stock.relativeVolume >= 3 ? 'bg-amber-500/20 text-amber-400' : 'bg-muted text-muted-foreground'}`}
                      data-testid={`badge-relvol-${stock.symbol}`}
                    >
                      {stock.relativeVolume.toFixed(1)}x
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-sm text-muted-foreground" data-testid={`text-mktcap-${stock.symbol}`}>
                    {formatMarketCap(stock.marketCap)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          window.open(`https://finviz.com/quote.ashx?t=${stock.symbol}`, '_blank');
                        }}
                        title="Open Chart"
                        data-testid={`chart-btn-${stock.symbol}`}
                      >
                        <LineChart className="h-4 w-4" />
                      </Button>
                      {!isInWatchlist ? (
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddToWatchlist(stock.id);
                          }}
                          title="Add to Watchlist"
                          data-testid={`watchlist-add-${stock.symbol}`}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      ) : (
                        <Button
                          size="icon"
                          variant="secondary"
                          title="In Watchlist"
                          data-testid={`badge-watching-${stock.symbol}`}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      )}
                      {canTrade && (
                        <Button
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSimulateTrade(stock);
                          }}
                          data-testid={`trade-btn-${stock.symbol}`}
                        >
                          Trade
                        </Button>
                      )}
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
