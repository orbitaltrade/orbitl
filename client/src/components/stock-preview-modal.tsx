import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, TrendingDown, Plus, BarChart3, Volume2, DollarSign, ExternalLink, ZoomIn, X, Rocket, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { Stock, AiInsight } from "@shared/schema";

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
  const [isChartExpanded, setIsChartExpanded] = useState(false);
  
  // Fetch AI insight for this stock
  const { data: insight, isLoading: insightLoading } = useQuery<AiInsight>({
    queryKey: ["/api/ai-insight", stock?.id],
    enabled: !!stock?.id && isOpen,
  });
  
  if (!stock) return null;

  const isPositive = stock.changePercent >= 0;
  const chartUrl = `https://finviz.com/chart.ashx?t=${stock.symbol}&ty=c&ta=1&p=d&s=l`;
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

          <div className="rounded-lg border border-border overflow-hidden">
            <div className="bg-black/30 px-3 py-2 text-xs text-muted-foreground border-b border-border flex items-center justify-between">
              <span>Daily Chart</span>
              <span className="flex items-center gap-1 text-primary">
                <ZoomIn className="h-3 w-3" />
                Click to expand
              </span>
            </div>
            <div 
              className="cursor-pointer relative group"
              onClick={() => setIsChartExpanded(true)}
              data-testid="chart-container"
            >
              <img 
                src={chartUrl}
                alt={`${stock.symbol} chart`}
                className="w-full h-auto"
                style={{ filter: 'invert(1) hue-rotate(180deg)', backgroundColor: '#000' }}
                data-testid="preview-chart"
              />
              <div className="absolute inset-0 bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <ZoomIn className="h-8 w-8 text-primary" />
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-primary/30 bg-primary/5 p-3" data-testid="quick-insight">
            <div className="flex items-center gap-2 mb-2">
              <Rocket className="h-4 w-4 text-primary" />
              <span className="text-sm font-semibold text-primary">Quick Take</span>
            </div>
            {insightLoading ? (
              <div className="flex items-center gap-2 text-muted-foreground text-sm">
                <Loader2 className="h-3 w-3 animate-spin" />
                Analyzing...
              </div>
            ) : insight ? (
              <p className="text-sm text-muted-foreground leading-relaxed" data-testid="insight-text">
                {insight.message}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                {isPositive 
                  ? `${stock.symbol} is showing bullish momentum with ${stock.changePercent.toFixed(1)}% gains. Volume of ${formatVolume(stock.volume)} indicates solid interest.`
                  : `${stock.symbol} is consolidating at $${stock.price.toFixed(2)}. Watch for potential reversal opportunities with current volume at ${formatVolume(stock.volume)}.`
                }
              </p>
            )}
          </div>

          <div className="flex gap-2">
            <a href={finvizUrl} target="_blank" rel="noopener noreferrer" className="flex-1" data-testid="link-finviz">
              <Button variant="outline" className="w-full" size="sm">
                <ExternalLink className="h-3.5 w-3.5 mr-2" />
                Finviz
              </Button>
            </a>
            <a href={tradingViewUrl} target="_blank" rel="noopener noreferrer" className="flex-1" data-testid="link-tradingview">
              <Button variant="outline" className="w-full" size="sm">
                <ExternalLink className="h-3.5 w-3.5 mr-2" />
                TradingView
              </Button>
            </a>
          </div>
        </div>

        {isChartExpanded && (
          <div 
            className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4"
            onClick={() => setIsChartExpanded(false)}
            data-testid="expanded-chart-overlay"
          >
            <Button
              size="icon"
              variant="outline"
              className="absolute top-4 right-4"
              onClick={() => setIsChartExpanded(false)}
              data-testid="button-close-expanded-chart"
            >
              <X className="h-5 w-5" />
            </Button>
            <div className="max-w-4xl w-full">
              <div className="text-center mb-4">
                <span className="text-xl font-bold text-primary">{stock.symbol}</span>
                <span className="text-muted-foreground ml-2">Daily Chart</span>
              </div>
              <img 
                src={chartUrl}
                alt={`${stock.symbol} expanded chart`}
                className="w-full h-auto rounded-lg"
                style={{ filter: 'invert(1) hue-rotate(180deg)', backgroundColor: '#000' }}
                data-testid="expanded-chart"
              />
            </div>
          </div>
        )}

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
