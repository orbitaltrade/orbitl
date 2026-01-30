import { TrendingUp, TrendingDown, Plus, BarChart3, Volume2, DollarSign, ExternalLink } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { Stock } from "@shared/schema";

interface StockPreviewModalProps {
  stock: Stock | null;
  isOpen: boolean;
  onClose: () => void;
  onAddToWatchlist: (stockId: string) => void;
  isInWatchlist: boolean;
  isPending?: boolean;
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

export function StockPreviewModal({ 
  stock, 
  isOpen, 
  onClose, 
  onAddToWatchlist, 
  isInWatchlist,
  isPending 
}: StockPreviewModalProps) {
  if (!stock) return null;

  const isPositive = stock.changePercent >= 0;
  const finvizUrl = `https://finviz.com/quote.ashx?t=${stock.symbol}`;
  const tradingViewUrl = `https://www.tradingview.com/chart/?symbol=${stock.symbol}`;

  const handleAddToWatchlist = () => {
    onAddToWatchlist(stock.id);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg border-border bg-card">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/20 border border-primary/30">
              <BarChart3 className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-xl">Stock Overview</DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Review stock data before adding to watchlist
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="flex items-center justify-between rounded-lg border border-border bg-black/20 p-4">
            <div>
              <h4 className="text-lg font-bold text-foreground" data-testid="preview-symbol">{stock.symbol}</h4>
              <p className="text-sm text-muted-foreground" data-testid="preview-name">{stock.name}</p>
            </div>
            <div className="text-right">
              <p className="text-lg font-mono font-bold text-foreground" data-testid="preview-price">
                ${stock.price.toFixed(2)}
              </p>
              <div className="flex items-center justify-end gap-1">
                {isPositive ? (
                  <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5 text-rose-400" />
                )}
                <span 
                  className={`font-mono text-sm ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}
                  data-testid="preview-change"
                >
                  {isPositive ? '+' : ''}{stock.changePercent.toFixed(2)}%
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border bg-black/20 p-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <Volume2 className="h-3 w-3" />
                Volume
              </div>
              <p className="font-mono font-semibold text-foreground" data-testid="preview-volume">
                {formatVolume(stock.volume)}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-black/20 p-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <DollarSign className="h-3 w-3" />
                Market Cap
              </div>
              <p className="font-mono font-semibold text-foreground" data-testid="preview-marketcap">
                {formatMarketCap(stock.marketCap)}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-black/20 p-3">
            <div className="text-xs text-muted-foreground mb-2">View Chart</div>
            <div className="flex gap-2">
              <a
                href={finvizUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1"
                data-testid="link-finviz"
              >
                <Button variant="outline" className="w-full" size="sm">
                  <ExternalLink className="h-3.5 w-3.5 mr-2" />
                  Finviz
                </Button>
              </a>
              <a
                href={tradingViewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1"
                data-testid="link-tradingview"
              >
                <Button variant="outline" className="w-full" size="sm">
                  <ExternalLink className="h-3.5 w-3.5 mr-2" />
                  TradingView
                </Button>
              </a>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} data-testid="button-cancel-preview">
            Cancel
          </Button>
          {isInWatchlist ? (
            <Button disabled data-testid="button-already-in-watchlist">
              Already in Watchlist
            </Button>
          ) : (
            <Button 
              onClick={handleAddToWatchlist}
              disabled={isPending}
              data-testid="button-add-to-watchlist"
            >
              <Plus className="h-4 w-4 mr-2" />
              {isPending ? "Adding..." : "Add to Watchlist"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
