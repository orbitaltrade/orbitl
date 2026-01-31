import { Eye, X, TrendingUp, TrendingDown, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { WatchlistItem } from "@shared/schema";

interface WatchlistPanelProps {
  items: WatchlistItem[];
  onRemove: (id: string) => void;
  onSelect: (item: WatchlistItem) => void;
  onClearAll?: () => void;
}

export function WatchlistPanel({ items, onRemove, onSelect, onClearAll }: WatchlistPanelProps) {
  if (items.length === 0) {
    return (
      <Card className="border-border/50 bg-card/50">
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
    <Card className="border-border/50 bg-card/50 overflow-hidden">
      <div className="border-b border-border/50 bg-black/20 px-4 py-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-primary" />
            <span className="text-xs font-semibold uppercase tracking-widest text-primary">
              Watchlist
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">{items.length} stocks</span>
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
          {items.map((item) => {
            const isPositive = item.stock.changePercent >= 0;

            return (
              <div
                key={item.id}
                onClick={() => onSelect(item)}
                className="flex items-center justify-between rounded-md p-3 hover-elevate cursor-pointer bg-black/20 border border-transparent hover:border-border/30"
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
                        <TrendingDown className="h-3 w-3 text-rose-400" />
                      )}
                      <span className={`font-mono text-xs ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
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
        </div>
      </ScrollArea>
    </Card>
  );
}
