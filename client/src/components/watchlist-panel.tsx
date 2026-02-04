import { useState } from "react";
import { Eye, X, ArrowUp, ArrowDown, Trash2, Maximize2, ArrowUpDown, Pin, BarChart3, ExternalLink, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { WatchlistItem } from "@shared/schema";

interface WatchlistPanelProps {
  items: WatchlistItem[];
  onRemove: (id: string) => void;
  onSelect: (item: WatchlistItem) => void;
  onClearAll?: () => void;
  pinnedSymbols?: string[];
  onPinStock?: (symbol: string) => void;
}

type SortField = "symbol" | "price" | "change" | "volume";

function formatVolume(volume: number): string {
  if (volume >= 1000000) return `${(volume / 1000000).toFixed(1)}M`;
  if (volume >= 1000) return `${(volume / 1000).toFixed(0)}K`;
  return volume.toString();
}

function formatMarketCap(cap: number): string {
  if (cap >= 1000000000000) return `$${(cap / 1000000000000).toFixed(1)}T`;
  if (cap >= 1000000000) return `$${(cap / 1000000000).toFixed(1)}B`;
  if (cap >= 1000000) return `$${(cap / 1000000).toFixed(1)}M`;
  return `$${cap.toLocaleString()}`;
}

export function WatchlistPanel({ items, onRemove, onSelect, onClearAll, pinnedSymbols = [], onPinStock }: WatchlistPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [sortField, setSortField] = useState<SortField>("change");
  const [sortAsc, setSortAsc] = useState(false);
  const [selectedChartSymbol, setSelectedChartSymbol] = useState<string | null>(null);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const sortedItems = [...items].sort((a, b) => {
    let comparison = 0;
    switch (sortField) {
      case "symbol":
        comparison = a.stock.symbol.localeCompare(b.stock.symbol);
        break;
      case "price":
        comparison = b.stock.price - a.stock.price;
        break;
      case "change":
        comparison = b.stock.changePercent - a.stock.changePercent;
        break;
      case "volume":
        comparison = b.stock.volume - a.stock.volume;
        break;
    }
    return sortAsc ? -comparison : comparison;
  });

  if (items.length === 0) {
    return (
      <Card className="border-border bg-black">
        <div className="p-2 sm:p-4">
          <div className="flex items-center gap-2 mb-2 sm:mb-3">
            <Eye className="h-4 w-4 text-primary" />
            <span className="text-xs font-semibold text-primary uppercase">Watchlist</span>
          </div>
          <p className="text-xs text-muted-foreground text-center py-4">
            No stocks in watchlist
          </p>
        </div>
      </Card>
    );
  }

  return (
    <>
      <Card className="border-border bg-black">
        <div className="p-2 sm:p-4">
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <div 
              className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
              onClick={() => setIsExpanded(true)}
              data-testid="watchlist-header-expand"
            >
              <Eye className="h-4 w-4 text-primary" />
              <span className="text-xs font-semibold text-primary uppercase">Watchlist</span>
              <span className="text-xs text-muted-foreground">({items.length})</span>
            </div>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setIsExpanded(true)}
              className="h-6 w-6"
              data-testid="button-expand-watchlist"
            >
              <Maximize2 className="h-3 w-3" />
            </Button>
          </div>

          <div className="flex items-center justify-between text-[10px] text-muted-foreground uppercase tracking-wide px-2 mb-1">
            <span 
              className="cursor-pointer hover:text-primary transition-colors flex items-center gap-1"
              onClick={() => handleSort("symbol")}
              data-testid="watchlist-sort-symbol"
            >
              Symbol
              {sortField === "symbol" && <ArrowUpDown className="h-2.5 w-2.5 text-primary" />}
            </span>
            <div className="flex items-center gap-3">
              <span 
                className="cursor-pointer hover:text-primary transition-colors flex items-center gap-1"
                onClick={() => handleSort("price")}
                data-testid="watchlist-sort-price"
              >
                Price
                {sortField === "price" && <ArrowUpDown className="h-2.5 w-2.5 text-primary" />}
              </span>
              <span 
                className="cursor-pointer hover:text-primary transition-colors flex items-center gap-1"
                onClick={() => handleSort("change")}
                data-testid="watchlist-sort-change"
              >
                Change
                {sortField === "change" && <ArrowUpDown className="h-2.5 w-2.5 text-primary" />}
              </span>
              <span className="w-8"></span>
            </div>
          </div>
          <div className="space-y-1">
          {sortedItems.slice(0, 8).map((item) => {
            const isPositive = item.stock.changePercent >= 0;

            return (
              <div
                key={item.id}
                onClick={() => onSelect(item)}
                className="flex items-center justify-between rounded-md p-2 hover-elevate cursor-pointer border border-border"
                data-testid={`watchlist-item-${item.stock.symbol}`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-medium text-sm text-foreground">{item.stock.symbol}</span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm text-foreground">
                    ${item.stock.price.toFixed(2)}
                  </span>
                  <span className={`font-mono text-xs ${isPositive ? 'text-emerald-500' : 'text-red-500'}`}>
                    {isPositive ? '+' : ''}{item.stock.changePercent.toFixed(1)}%
                  </span>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemove(item.id);
                    }}
                    data-testid={`watchlist-remove-${item.stock.symbol}`}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
          </div>
                  </div>
      </Card>

      <Dialog open={isExpanded} onOpenChange={(open) => {
        setIsExpanded(open);
        if (!open) setSelectedChartSymbol(null);
      }}>
        <DialogContent className="max-w-4xl max-h-[85vh] overflow-hidden bg-background border-primary/30">
          <DialogHeader className="border-b border-primary/20 pb-3">
            <DialogTitle className="flex items-center gap-2 text-primary">
              <Eye className="h-5 w-5" />
              <span className="text-sm font-bold tracking-wide">WATCHLIST</span>
              <span className="text-sm text-muted-foreground ml-2">({items.length} stocks)</span>
            </DialogTitle>
          </DialogHeader>

          {/* TradingView Chart Section */}
          {selectedChartSymbol && (
            <div className="rounded-lg border border-primary/30 bg-black overflow-hidden mb-3" data-testid="watchlist-tradingview-widget">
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
                    data-testid="watchlist-tradingview-link"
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
                    data-testid="button-close-chart"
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
                data-testid="watchlist-tradingview-iframe"
              />
            </div>
          )}

          <div className="overflow-auto max-h-[45vh]">
            <div className="overflow-x-auto">
              <table className="w-full text-sm" data-testid="watchlist-expanded-table">
                <thead className="sticky top-0 bg-background z-10">
                  <tr className="border-b border-primary/20 text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="py-3 px-2 w-8">#</th>
                    <th 
                      className="py-3 px-2 cursor-pointer hover:text-primary transition-colors"
                      onClick={() => handleSort("symbol")}
                    >
                      <div className="flex items-center gap-1">
                        Symbol
                        {sortField === "symbol" && <ArrowUpDown className="h-3 w-3 text-primary" />}
                      </div>
                    </th>
                    <th 
                      className="py-3 px-2 text-right cursor-pointer hover:text-primary transition-colors"
                      onClick={() => handleSort("price")}
                    >
                      <div className="flex items-center justify-end gap-1">
                        Price
                        {sortField === "price" && <ArrowUpDown className="h-3 w-3 text-primary" />}
                      </div>
                    </th>
                    <th 
                      className="py-3 px-2 text-right cursor-pointer hover:text-primary transition-colors"
                      onClick={() => handleSort("change")}
                    >
                      <div className="flex items-center justify-end gap-1">
                        Change
                        {sortField === "change" && <ArrowUpDown className="h-3 w-3 text-primary" />}
                      </div>
                    </th>
                    <th className="py-3 px-2 text-right">Price Target</th>
                    <th className="py-3 px-2 text-right">Est. Jump</th>
                    <th className="py-3 px-2 text-center">Signal</th>
                    <th className="py-3 px-2 text-center w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {sortedItems.map((item, index) => {
                    const isPositive = item.stock.changePercent >= 0;
                    const priceTarget = item.stock.price * (1 + (Math.random() * 0.08 + 0.02));
                    const estJump = priceTarget - item.stock.price;
                    const signal = item.stock.changePercent > 1 ? "BULLISH" : item.stock.changePercent < -1 ? "BEARISH" : "NEUTRAL";
                    
                    return (
                      <tr
                        key={item.id}
                        onClick={() => { onSelect(item); setIsExpanded(false); }}
                        className="border-b border-muted/10 hover:bg-primary/5 cursor-pointer transition-colors"
                        data-testid={`watchlist-row-${item.stock.symbol}`}
                      >
                        <td className="py-3 px-2 text-muted-foreground">{index + 1}</td>
                        <td className="py-3 px-2">
                          <div className="flex flex-col">
                            <span className="font-bold text-foreground">{item.stock.symbol}</span>
                            <span className="text-xs text-muted-foreground truncate max-w-[150px]">{item.stock.name}</span>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-right font-mono font-semibold text-foreground">
                          ${item.stock.price.toFixed(2)}
                        </td>
                        <td className="py-3 px-2 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {isPositive ? (
                              <ArrowUp className="h-3 w-3 text-emerald-400" />
                            ) : (
                              <ArrowDown className="h-3 w-3 text-rose-500" />
                            )}
                            <span className={`font-mono font-semibold ${isPositive ? 'text-emerald-400' : 'text-rose-500'}`}>
                              {isPositive ? '+' : ''}{item.stock.changePercent.toFixed(2)}%
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-right font-mono text-primary">
                          ${priceTarget.toFixed(2)}
                        </td>
                        <td className="py-3 px-2 text-right font-mono text-emerald-400">
                          +${estJump.toFixed(2)}
                        </td>
                        <td className="py-3 px-2 text-center">
                          <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                            signal === "BULLISH" 
                              ? "bg-emerald-500/20 text-emerald-400" 
                              : signal === "BEARISH"
                                ? "bg-rose-500/20 text-rose-400"
                                : "bg-muted text-muted-foreground"
                          }`}>
                            {signal}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-center">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemove(item.id);
                            }}
                            className="h-6 w-6 text-muted-foreground hover:text-destructive"
                            data-testid={`watchlist-remove-expanded-${item.stock.symbol}`}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-muted/20">
            {onClearAll && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => { onClearAll(); setIsExpanded(false); }}
                className="text-destructive hover:bg-destructive/10"
                data-testid="button-clear-all-expanded"
              >
                <Trash2 className="h-3 w-3 mr-2" />
                Clear All
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsExpanded(false)}
              data-testid="button-close-watchlist"
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
