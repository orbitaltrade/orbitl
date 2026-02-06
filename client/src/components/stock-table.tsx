import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, TrendingDown, ArrowUpDown, ArrowUp, ArrowDown, BarChart3, Eye, RefreshCw, Plus, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Stock, MarketPhase } from "@shared/schema";

type SortColumn = "rank" | "symbol" | "price" | "change" | "volume" | "relVol";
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
  if (volume >= 1000000000) return `${(volume / 1000000000).toFixed(1)}B`;
  if (volume >= 1000000) return `${(volume / 1000000).toFixed(1)}M`;
  if (volume >= 1000) return `${(volume / 1000).toFixed(0)}K`;
  return volume.toString();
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
  const [sortColumn, setSortColumn] = useState<SortColumn>("rank");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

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
      }
      return sortDirection === "asc" ? comparison : -comparison;
    });
    return sorted;
  }, [stocks, sortColumn, sortDirection]);

  const SortHeader = ({ column, label, className = "" }: { column: SortColumn; label: string; className?: string }) => (
    <th
      className={`px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500 cursor-pointer select-none hover:text-gray-300 transition-colors ${className}`}
      onClick={() => handleSort(column)}
      data-testid={`sort-${column}`}
    >
      <div className={`flex items-center gap-1 ${className.includes("text-right") ? "justify-end" : className.includes("text-center") ? "justify-center" : ""}`}>
        {label}
        {sortColumn === column ? (
          sortDirection === "asc" ? <ArrowUp className="h-3 w-3 text-primary" /> : <ArrowDown className="h-3 w-3 text-primary" />
        ) : (
          <ArrowUpDown className="h-2.5 w-2.5 opacity-30" />
        )}
      </div>
    </th>
  );

  if (isLoading) {
    return (
      <div className="bg-black rounded-lg overflow-hidden">
        <div className="flex flex-col items-center justify-center py-16 gap-4">
          <div className="relative">
            <div className="w-10 h-10 border-2 border-primary/20 rounded-full" />
            <div className="absolute top-0 left-0 w-10 h-10 border-2 border-transparent border-t-primary rounded-full animate-spin" />
          </div>
          <div className="text-center">
            <p className="text-primary font-semibold">Scanning Markets...</p>
            <p className="text-muted-foreground text-xs mt-1">Fetching live stock data</p>
          </div>
        </div>
        <div className="px-3 pb-3 space-y-1">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-3 py-3 rounded" style={{ opacity: 0.5 - i * 0.08 }}>
              <div className="h-4 w-6 rounded shimmer" />
              <div className="flex flex-col gap-1">
                <div className="h-4 w-14 rounded shimmer" />
                <div className="h-3 w-24 rounded shimmer" />
              </div>
              <div className="flex-1" />
              <div className="h-4 w-16 rounded shimmer" />
              <div className="h-4 w-14 rounded shimmer" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-black rounded-lg overflow-hidden">
      {onRefresh && (
        <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800/60">
          <span className="text-xs text-gray-500">
            {stocks.length} result{stocks.length !== 1 ? "s" : ""}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
            data-testid="button-refresh-data"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            {isRefreshing ? "Scanning..." : "Refresh"}
          </Button>
        </div>
      )}

      <div className="max-h-[460px] overflow-y-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-20 bg-black border-b border-gray-800/60">
            <tr>
              <SortHeader column="rank" label="#" className="w-12 pl-4 hidden sm:table-cell" />
              <SortHeader column="symbol" label="Stock" className="pl-3 sm:pl-0" />
              <SortHeader column="price" label="Price" className="text-right" />
              <SortHeader column="change" label="Change" className="text-right" />
              <SortHeader column="volume" label="Vol" className="text-right hidden sm:table-cell" />
              <SortHeader column="relVol" label="R.Vol" className="text-center hidden md:table-cell" />
              <th className="w-[100px] sm:w-[120px] px-2 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-center">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedStocks.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-12 px-4">
                  {isError ? (
                    <div className="space-y-1">
                      <p className="text-sm text-red-400 font-medium">Failed to load stocks</p>
                      <p className="text-xs text-muted-foreground">Check your connection and try again</p>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">
                      {selectedPackName
                        ? `No stocks match ${selectedPackName} criteria right now`
                        : "Select a mission to scan"}
                    </p>
                  )}
                </td>
              </tr>
            ) : (
              sortedStocks.map((stock) => {
                const isPositive = stock.changePercent >= 0;
                const isInWatchlist = watchlist.includes(stock.symbol);
                const originalRank = stocks.findIndex((s) => s.id === stock.id) + 1;

                return (
                  <tr
                    key={stock.id}
                    className="border-t border-gray-800/40 hover:bg-gray-900/50 cursor-pointer transition-colors"
                    data-testid={`row-stock-${stock.symbol}`}
                    onClick={() => onSelect(stock)}
                  >
                    <td className="hidden sm:table-cell pl-4 pr-1 py-2.5">
                      <span className={`inline-flex items-center justify-center w-6 h-5 rounded text-[11px] font-bold ${
                        originalRank <= 3 ? "bg-primary/15 text-primary" : "text-gray-600"
                      }`} data-testid={`badge-rank-${stock.symbol}`}>
                        {originalRank}
                      </span>
                    </td>
                    <td className="pl-3 sm:pl-3 pr-2 py-2.5">
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold text-white text-sm tracking-wide" data-testid={`text-symbol-${stock.symbol}`}>
                          {stock.symbol}
                        </span>
                        <span className="text-[11px] text-gray-500 truncate max-w-[100px] sm:max-w-[140px]" data-testid={`text-name-${stock.symbol}`}>
                          {stock.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right" data-testid={`text-price-${stock.symbol}`}>
                      <span className="font-mono font-semibold text-white text-sm">
                        ${stock.price.toFixed(2)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right" data-testid={`text-change-${stock.symbol}`}>
                      <div className="flex items-center justify-end gap-1">
                        {isPositive ? (
                          <TrendingUp className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <TrendingDown className="h-3.5 w-3.5 text-red-500 shrink-0" />
                        )}
                        <span className={`font-mono font-semibold text-sm ${isPositive ? "text-emerald-400" : "text-red-500"}`}>
                          {isPositive ? "+" : ""}{stock.changePercent.toFixed(2)}%
                        </span>
                      </div>
                    </td>
                    <td className="hidden sm:table-cell px-3 py-2.5 text-right" data-testid={`text-volume-${stock.symbol}`}>
                      <span className="font-mono text-xs text-gray-400">
                        {formatVolume(stock.volume)}
                      </span>
                    </td>
                    <td className="hidden md:table-cell px-3 py-2.5 text-center" data-testid={`text-relvol-${stock.symbol}`}>
                      {stock.relativeVolume ? (
                        <span className={`inline-block px-1.5 py-0.5 rounded text-[11px] font-semibold ${
                          stock.relativeVolume >= 10
                            ? "bg-emerald-500/15 text-emerald-400"
                            : stock.relativeVolume >= 3
                              ? "bg-amber-500/15 text-amber-400"
                              : "text-gray-500"
                        }`}>
                          {stock.relativeVolume.toFixed(1)}x
                        </span>
                      ) : (
                        <span className="text-gray-600">-</span>
                      )}
                    </td>
                    <td className="px-2 py-2.5">
                      <div className="flex items-center justify-center gap-0.5">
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
                            <Star className="h-4 w-4 fill-primary text-primary" />
                          ) : (
                            <Plus className="h-4 w-4" />
                          )}
                        </Button>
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
                        <Button
                          size="icon"
                          variant="ghost"
                          className="hidden sm:inline-flex"
                          onClick={(e) => {
                            e.stopPropagation();
                            onViewChart(stock);
                          }}
                          data-testid={`chart-btn-${stock.symbol}`}
                          title="View Chart"
                        >
                          <BarChart3 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
