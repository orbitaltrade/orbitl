import { useState } from "react";
import { Eye, X, ArrowUp, ArrowDown, Trash2, ArrowUpDown, BarChart3, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { WatchlistItem } from "@shared/schema";

interface WatchlistDrawerProps {
  items: WatchlistItem[];
  onRemove: (id: string) => void;
  onSelect: (item: WatchlistItem) => void;
  onClearAll?: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type SortField = "symbol" | "price" | "change" | "volume";

function formatVolume(volume: number): string {
  if (volume >= 1000000) return `${(volume / 1000000).toFixed(1)}M`;
  if (volume >= 1000) return `${(volume / 1000).toFixed(0)}K`;
  return volume.toString();
}

export function WatchlistDrawer({ items, onRemove, onSelect, onClearAll, open, onOpenChange }: WatchlistDrawerProps) {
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

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-lg bg-black border-l border-primary/30 p-0 flex flex-col">
        <SheetHeader className="p-4 border-b border-primary/20 flex-shrink-0">
          <SheetTitle className="flex items-center gap-2 text-primary">
            <Eye className="h-5 w-5" />
            <span className="text-sm font-bold tracking-wide uppercase">Watchlist</span>
            <span className="text-sm text-muted-foreground ml-2">({items.length} stocks)</span>
          </SheetTitle>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <p className="text-muted-foreground text-center">
              No stocks in watchlist.<br />
              <span className="text-xs">Add stocks from the main table.</span>
            </p>
          </div>
        ) : (
          <>
            {selectedChartSymbol && (
              <div className="flex-shrink-0 border-b border-primary/20 bg-black">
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
                      data-testid="drawer-tradingview-link"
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
                      data-testid="button-close-drawer-chart"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
                <iframe
                  src={`https://s.tradingview.com/widgetembed/?symbol=${selectedChartSymbol}&interval=D&hidesidetoolbar=1&symboledit=0&saveimage=0&toolbarbg=000000&studies=[]&theme=dark&style=1&timezone=America/New_York&withdateranges=0&hidevolume=0&width=100%25&height=200&colorTheme=dark`}
                  title={`${selectedChartSymbol} TradingView Chart`}
                  className="w-full"
                  style={{ height: "200px", border: "none" }}
                  data-testid="drawer-tradingview-iframe"
                />
              </div>
            )}

            <div className="flex items-center justify-between text-[10px] text-muted-foreground uppercase tracking-wide px-4 py-2 border-b border-border flex-shrink-0">
              <span 
                className="cursor-pointer hover:text-primary transition-colors flex items-center gap-1"
                onClick={() => handleSort("symbol")}
                data-testid="drawer-sort-symbol"
              >
                Symbol
                {sortField === "symbol" && <ArrowUpDown className="h-2.5 w-2.5 text-primary" />}
              </span>
              <div className="flex items-center gap-4">
                <span 
                  className="cursor-pointer hover:text-primary transition-colors flex items-center gap-1"
                  onClick={() => handleSort("price")}
                  data-testid="drawer-sort-price"
                >
                  Price
                  {sortField === "price" && <ArrowUpDown className="h-2.5 w-2.5 text-primary" />}
                </span>
                <span 
                  className="cursor-pointer hover:text-primary transition-colors flex items-center gap-1"
                  onClick={() => handleSort("change")}
                  data-testid="drawer-sort-change"
                >
                  Change
                  {sortField === "change" && <ArrowUpDown className="h-2.5 w-2.5 text-primary" />}
                </span>
                <span className="w-16 text-center">Chart</span>
                <span className="w-8"></span>
              </div>
            </div>

            <ScrollArea className="flex-1">
              <div className="p-2 space-y-1">
                {sortedItems.map((item) => {
                  const isPositive = item.stock.changePercent >= 0;

                  return (
                    <div
                      key={item.id}
                      onClick={() => { onSelect(item); onOpenChange(false); }}
                      className="flex items-center justify-between rounded-md p-3 hover-elevate cursor-pointer border border-border"
                      data-testid={`drawer-item-${item.stock.symbol}`}
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="font-semibold text-sm text-foreground">{item.stock.symbol}</span>
                        <span className="text-xs text-muted-foreground truncate max-w-[120px]">{item.stock.name}</span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-mono text-sm text-foreground">
                          ${item.stock.price.toFixed(2)}
                        </span>
                        <div className="flex items-center gap-1 min-w-[70px] justify-end">
                          {isPositive ? (
                            <ArrowUp className="h-3 w-3 text-emerald-500" />
                          ) : (
                            <ArrowDown className="h-3 w-3 text-red-500" />
                          )}
                          <span className={`font-mono text-xs ${isPositive ? 'text-emerald-500' : 'text-red-500'}`}>
                            {isPositive ? '+' : ''}{item.stock.changePercent.toFixed(1)}%
                          </span>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedChartSymbol(item.stock.symbol);
                          }}
                          className="h-7 w-7"
                          data-testid={`drawer-chart-${item.stock.symbol}`}
                        >
                          <BarChart3 className="h-3.5 w-3.5 text-primary" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemove(item.id);
                          }}
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          data-testid={`drawer-remove-${item.stock.symbol}`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>

            {onClearAll && items.length > 0 && (
              <div className="p-4 border-t border-border flex-shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { onClearAll(); }}
                  className="w-full text-destructive hover:bg-destructive/10"
                  data-testid="button-drawer-clear-all"
                >
                  <Trash2 className="h-3 w-3 mr-2" />
                  Clear All
                </Button>
              </div>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
