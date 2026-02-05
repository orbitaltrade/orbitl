import { useState } from "react";
import { Eye, X, ArrowUp, ArrowDown, Trash2, ArrowUpDown, BarChart3, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { WatchlistItem, Stock } from "@shared/schema";

interface WatchlistDrawerProps {
  items: WatchlistItem[];
  onRemove: (id: string) => void;
  onSelect: (item: WatchlistItem) => void;
  onViewSummary?: (stock: Stock) => void;
  onClearAll?: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type SortField = "symbol" | "price" | "change" | "weeklyChange" | "volume";

function formatVolume(volume: number): string {
  if (volume >= 1000000) return `${(volume / 1000000).toFixed(1)}M`;
  if (volume >= 1000) return `${(volume / 1000).toFixed(0)}K`;
  return volume.toString();
}

export function WatchlistDrawer({ items, onRemove, onSelect, onViewSummary, onClearAll, open, onOpenChange }: WatchlistDrawerProps) {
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
      case "weeklyChange":
        comparison = (b.stock.weeklyChangePercent || 0) - (a.stock.weeklyChangePercent || 0);
        break;
      case "volume":
        comparison = b.stock.volume - a.stock.volume;
        break;
    }
    return sortAsc ? -comparison : comparison;
  });

  const SortIcon = ({ field }: { field: SortField }) => (
    sortField === field ? <ArrowUpDown className="h-3 w-3 text-primary" /> : null
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-full bg-black border-l border-primary/30 p-0 flex flex-col">
        <SheetHeader className="p-4 border-b border-primary/20 flex-shrink-0">
          <div className="flex items-center justify-between">
            <SheetTitle className="flex items-center gap-2 text-primary">
              <Eye className="h-5 w-5" />
              <span className="text-sm font-bold tracking-wide uppercase">Watchlist</span>
              <span className="text-sm text-muted-foreground ml-2">({items.length} stocks)</span>
            </SheetTitle>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="h-8 w-8"
              data-testid="button-close-watchlist"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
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
                  src={`https://s.tradingview.com/widgetembed/?symbol=${selectedChartSymbol}&interval=D&hidesidetoolbar=1&symboledit=0&saveimage=0&toolbarbg=000000&studies=[]&theme=dark&style=1&timezone=America/New_York&withdateranges=0&hidevolume=0&width=100%25&height=250&colorTheme=dark`}
                  title={`${selectedChartSymbol} TradingView Chart`}
                  className="w-full"
                  style={{ height: "250px", border: "none" }}
                  data-testid="drawer-tradingview-iframe"
                />
              </div>
            )}

            <div className="flex-1 overflow-auto">
              <Table>
                <TableHeader className="sticky top-0 z-20 bg-black [&_th]:bg-black">
                  <TableRow className="border-border hover:bg-transparent">
                    <TableHead 
                      className="text-xs font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer hover:text-foreground transition-colors pl-4"
                      onClick={() => handleSort("symbol")}
                      data-testid="drawer-sort-symbol"
                    >
                      <div className="flex items-center gap-1">
                        Symbol
                        <SortIcon field="symbol" />
                      </div>
                    </TableHead>
                    <TableHead 
                      className="text-xs font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer hover:text-foreground transition-colors text-right"
                      onClick={() => handleSort("price")}
                      data-testid="drawer-sort-price"
                    >
                      <div className="flex items-center justify-end gap-1">
                        Price
                        <SortIcon field="price" />
                      </div>
                    </TableHead>
                    <TableHead 
                      className="text-xs font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer hover:text-foreground transition-colors text-right"
                      onClick={() => handleSort("change")}
                      data-testid="drawer-sort-change"
                    >
                      <div className="flex items-center justify-end gap-1">
                        Day
                        <SortIcon field="change" />
                      </div>
                    </TableHead>
                    <TableHead 
                      className="hidden sm:table-cell text-xs font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer hover:text-foreground transition-colors text-right"
                      onClick={() => handleSort("weeklyChange")}
                      data-testid="drawer-sort-weekly"
                    >
                      <div className="flex items-center justify-end gap-1">
                        Week
                        <SortIcon field="weeklyChange" />
                      </div>
                    </TableHead>
                    <TableHead 
                      className="hidden sm:table-cell text-xs font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer hover:text-foreground transition-colors text-right"
                      onClick={() => handleSort("volume")}
                      data-testid="drawer-sort-volume"
                    >
                      <div className="flex items-center justify-end gap-1">
                        Volume
                        <SortIcon field="volume" />
                      </div>
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground text-center">
                      Chart
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground text-center">
                      View
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground text-center pr-4">
                      Remove
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedItems.map((item) => {
                    const isPositive = item.stock.changePercent >= 0;

                    return (
                      <TableRow
                        key={item.id}
                        className="border-border hover:bg-muted/30 cursor-pointer"
                        data-testid={`drawer-item-${item.stock.symbol}`}
                      >
                        <TableCell className="pl-4">
                          <div className="flex flex-col">
                            <span className="font-semibold text-sm text-foreground">{item.stock.symbol}</span>
                            <span className="text-xs text-muted-foreground truncate max-w-[200px]">{item.stock.name}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-mono text-sm text-foreground">
                          ${item.stock.price.toFixed(2)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {isPositive ? (
                              <ArrowUp className="h-3 w-3 text-emerald-500" />
                            ) : (
                              <ArrowDown className="h-3 w-3 text-red-500" />
                            )}
                            <span className={`font-mono text-sm ${isPositive ? 'text-emerald-500' : 'text-red-500'}`}>
                              {isPositive ? '+' : ''}{item.stock.changePercent.toFixed(2)}%
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell text-right">
                          {item.stock.weeklyChangePercent !== undefined ? (
                            <div className="flex items-center justify-end gap-1">
                              {item.stock.weeklyChangePercent >= 0 ? (
                                <ArrowUp className="h-3 w-3 text-emerald-500" />
                              ) : (
                                <ArrowDown className="h-3 w-3 text-red-500" />
                              )}
                              <span className={`font-mono text-sm ${item.stock.weeklyChangePercent >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                                {item.stock.weeklyChangePercent >= 0 ? '+' : ''}{item.stock.weeklyChangePercent.toFixed(2)}%
                              </span>
                            </div>
                          ) : (
                            <span className="font-mono text-sm text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell text-right font-mono text-sm text-muted-foreground">
                          {formatVolume(item.stock.volume)}
                        </TableCell>
                        <TableCell className="text-center">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedChartSymbol(item.stock.symbol);
                            }}
                            className="h-8 w-8"
                            data-testid={`drawer-chart-${item.stock.symbol}`}
                          >
                            <BarChart3 className="h-4 w-4 text-primary" />
                          </Button>
                        </TableCell>
                        <TableCell className="text-center">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onViewSummary) {
                                onViewSummary(item.stock);
                              } else {
                                onSelect(item);
                                onOpenChange(false);
                              }
                            }}
                            className="h-8 w-8"
                            data-testid={`drawer-view-${item.stock.symbol}`}
                            title="View Summary"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                        <TableCell className="text-center pr-4">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemove(item.id);
                            }}
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            data-testid={`drawer-remove-${item.stock.symbol}`}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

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
