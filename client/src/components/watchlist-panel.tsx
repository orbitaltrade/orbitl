import { useState } from "react";
import { Eye, X, TrendingUp, TrendingDown, Trash2, Maximize2, ArrowUpDown, Pin, BarChart3, ExternalLink } from "lucide-react";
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
      <Card className="border-border/50 bg-card/75">
        <div className="p-6 text-center">
          <Eye className="h-10 w-10 mx-auto text-muted-foreground/30 mb-3" />
          <h4 className="text-sm font-medium text-foreground mb-1">Your Watchlist is Empty</h4>
          <p className="text-xs text-muted-foreground">
            Add stocks during pre-market to track them here.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <>
      <Card className="border-border/50 bg-card/75 overflow-hidden">
        <div className="border-b border-border/50 bg-black/60 px-4 py-2">
          <div className="flex items-center justify-between">
            <button 
              onClick={() => setIsExpanded(true)}
              className="flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer"
              data-testid="button-expand-watchlist-header"
            >
              <Eye className="h-4 w-4 text-primary" />
              <span className="text-xs font-semibold uppercase tracking-widest text-primary">
                Watchlist
              </span>
            </button>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">{items.length} stocks</span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setIsExpanded(true)}
                className="h-6 px-2 text-xs text-primary hover:text-primary/80"
                data-testid="button-expand-watchlist"
              >
                <Maximize2 className="h-3 w-3 mr-1" />
                Expand
              </Button>
              {onClearAll && items.length > 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={onClearAll}
                  className="h-6 px-2 text-xs text-muted-foreground hover:text-destructive"
                  data-testid="button-clear-watchlist"
                >
                  <Trash2 className="h-3 w-3 mr-1" />
                  Clear
                </Button>
              )}
            </div>
          </div>
        </div>

        <ScrollArea className="max-h-[300px]">
          <div className="p-2 space-y-1">
            {items.slice(0, 4).map((item) => {
              const isPositive = item.stock.changePercent >= 0;

              return (
                <div
                  key={item.id}
                  onClick={() => onSelect(item)}
                  className="flex items-center justify-between rounded-md p-3 hover-elevate cursor-pointer bg-black/60 border border-transparent hover:border-border/30"
                  data-testid={`watchlist-item-${item.stock.symbol}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex flex-col min-w-0">
                      <span className="font-semibold text-foreground">{item.stock.symbol}</span>
                      <span className="text-xs text-muted-foreground truncate">
                        {item.stock.name}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex flex-col items-end">
                      <span className="font-mono text-sm font-semibold text-foreground">
                        ${item.stock.price.toFixed(2)}
                      </span>
                      <div className="flex items-center gap-1">
                        {isPositive ? (
                          <TrendingUp className="h-3 w-3 text-emerald-400" />
                        ) : (
                          <TrendingDown className="h-3 w-3 text-red-500" />
                        )}
                        <span className={`font-mono text-xs ${isPositive ? 'text-emerald-400' : 'text-red-500'}`}>
                          {isPositive ? '+' : ''}{item.stock.changePercent.toFixed(2)}%
                        </span>
                      </div>
                    </div>

                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemove(item.id);
                      }}
                      className="h-7 w-7"
                      data-testid={`watchlist-remove-${item.stock.symbol}`}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
            {items.length > 4 && (
              <button
                onClick={() => setIsExpanded(true)}
                className="w-full py-2 text-sm font-semibold text-primary hover:text-primary/80 transition-colors uppercase tracking-wider"
                data-testid="button-see-more-watchlist"
              >
                SEE MORE ({items.length - 4} more)
              </button>
            )}
          </div>
        </ScrollArea>
      </Card>

      <Dialog open={isExpanded} onOpenChange={(open) => {
        setIsExpanded(open);
        if (!open) setSelectedChartSymbol(null);
      }}>
        <DialogContent className="max-w-4xl max-h-[85vh] overflow-hidden bg-background/95 backdrop-blur-xl border-primary/30">
          <DialogHeader className="border-b border-primary/20 pb-3">
            <DialogTitle className="flex items-center gap-2 text-primary">
              <Eye className="h-5 w-5" />
              <span className="text-lg font-bold tracking-wide">WATCHLIST</span>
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
                <thead className="sticky top-0 bg-background/95 backdrop-blur-sm z-10">
                  <tr className="border-b border-primary/20 text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th 
                      className="py-3 px-2 cursor-pointer hover:text-primary transition-colors"
                      onClick={() => handleSort("symbol")}
                    >
                      <div className="flex items-center gap-1">
                        Symbol / Name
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
                    <th 
                      className="py-3 px-2 text-right cursor-pointer hover:text-primary transition-colors"
                      onClick={() => handleSort("volume")}
                    >
                      <div className="flex items-center justify-end gap-1">
                        Volume
                        {sortField === "volume" && <ArrowUpDown className="h-3 w-3 text-primary" />}
                      </div>
                    </th>
                    <th className="py-3 px-2 text-right">Mkt Cap</th>
                    <th className="py-3 px-2 text-center">Chart</th>
                    {onPinStock && <th className="py-3 px-2 text-center">Pin</th>}
                    <th className="py-3 px-2 text-center">Remove</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedItems.map((item) => {
                    const isPositive = item.stock.changePercent >= 0;
                    return (
                      <tr
                        key={item.id}
                        onClick={() => { onSelect(item); setIsExpanded(false); }}
                        className="border-b border-muted/10 hover:bg-primary/5 cursor-pointer transition-colors"
                        data-testid={`watchlist-row-${item.stock.symbol}`}
                      >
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
                              <TrendingUp className="h-3 w-3 text-emerald-400" />
                            ) : (
                              <TrendingDown className="h-3 w-3 text-rose-500" />
                            )}
                            <span className={`font-mono font-semibold ${isPositive ? 'text-emerald-400' : 'text-rose-500'}`}>
                              {isPositive ? '+' : ''}{item.stock.changePercent.toFixed(2)}%
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-right font-mono text-muted-foreground">
                          {formatVolume(item.stock.volume)}
                        </td>
                        <td className="py-3 px-2 text-right font-mono text-muted-foreground">
                          {formatMarketCap(item.stock.marketCap)}
                        </td>
                        <td className="py-3 px-2 text-center">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedChartSymbol(
                                selectedChartSymbol === item.stock.symbol ? null : item.stock.symbol
                              );
                            }}
                            className={selectedChartSymbol === item.stock.symbol ? "text-primary" : ""}
                            data-testid={`watchlist-chart-${item.stock.symbol}`}
                          >
                            <BarChart3 className={`h-4 w-4 ${selectedChartSymbol === item.stock.symbol ? "fill-primary" : ""}`} />
                          </Button>
                        </td>
                        {onPinStock && (
                          <td className="py-3 px-2 text-center">
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={(e) => {
                                e.stopPropagation();
                                onPinStock(item.stock.symbol);
                              }}
                              disabled={pinnedSymbols.includes(item.stock.symbol)}
                              className={pinnedSymbols.includes(item.stock.symbol) ? "text-primary" : ""}
                              data-testid={`watchlist-pin-${item.stock.symbol}`}
                            >
                              <Pin className={`h-4 w-4 ${pinnedSymbols.includes(item.stock.symbol) ? "fill-primary" : ""}`} />
                            </Button>
                          </td>
                        )}
                        <td className="py-3 px-2 text-center">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemove(item.id);
                            }}
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            data-testid={`watchlist-remove-expanded-${item.stock.symbol}`}
                          >
                            <X className="h-4 w-4" />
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
