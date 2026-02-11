import { useQuery } from "@tanstack/react-query";
import { ExternalLink, TrendingUp, TrendingDown, Target, Shield, AlertTriangle, Loader2, Plus, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import type { Stock } from "@shared/schema";

interface StockSummary {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  relativeVolume: number;
  marketCap: number;
  movementReason: string;
  sentiment: "bullish" | "bearish" | "neutral";
  keyLevels: {
    support: number;
    resistance: number;
    target1: number;
    target2: number;
    stopLoss: number;
  };
  tradingInsight: string;
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  catalysts: string[];
  generatedAt: string;
}

interface ChartModalProps {
  stock: Stock | null;
  isOpen: boolean;
  onClose: () => void;
  mode?: "chart" | "summary";
  onToggleWatchlist?: (stockId: string) => void;
  isInWatchlist?: boolean;
  isPending?: boolean;
}

export function ChartModal({ stock, isOpen, onClose, mode = "summary", onToggleWatchlist, isInWatchlist, isPending }: ChartModalProps) {
  const { data: summary, isLoading: isSummaryLoading } = useQuery<StockSummary>({
    queryKey: ["/api/stock-summary", stock?.symbol],
    enabled: isOpen && !!stock && mode === "summary",
  });

  if (!stock) return null;
  
  const isPositive = stock.changePercent >= 0;

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case "bullish": return "text-emerald-400";
      case "bearish": return "text-red-500";
      default: return "text-yellow-400";
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case "LOW": return "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
      case "MEDIUM": return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
      case "HIGH": return "bg-red-500/20 text-red-500 border-red-500/30";
      default: return "bg-gray-500/20 text-gray-400 border-gray-500/30";
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl bg-black border-border p-0 gap-0">
        <DialogHeader className="p-4 border-b border-border">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="flex items-center gap-2 text-xl font-bold text-foreground">
                {stock.symbol}
                <Badge 
                  variant="outline" 
                  className={isPositive ? "border-emerald-500/30 text-emerald-400" : "border-red-600/30 text-red-500"}
                >
                  {isPositive ? "+" : ""}{stock.changePercent.toFixed(2)}%
                </Badge>
                <span className="text-lg font-mono text-foreground">${stock.price.toFixed(2)}</span>
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground">
                {stock.name}
              </DialogDescription>
            </div>
            <a 
              href={`https://www.tradingview.com/chart/?symbol=${stock.symbol}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors px-3 py-1.5 border border-border rounded"
              data-testid="link-tradingview-fullscreen"
            >
              <ExternalLink className="h-3 w-3" />
              Open in TradingView
            </a>
          </div>
        </DialogHeader>

        <div>
          {mode === "chart" && (
            <iframe
              src={`https://s.tradingview.com/widgetembed/?frameElementId=tradingview_widget&symbol=${stock.symbol}&interval=D&hidesidetoolbar=1&symboledit=0&saveimage=0&toolbarbg=f1f3f6&studies=[]&theme=dark&style=1&timezone=America%2FNew_York&withdateranges=1&showpopupbutton=0&studies_overrides={}&overrides={}&enabled_features=[]&disabled_features=[]&locale=en&utm_source=&utm_medium=widget&utm_campaign=chart`}
              className="w-full h-[450px]"
              frameBorder="0"
              allowTransparency={true}
              scrolling="no"
              data-testid="tradingview-chart-iframe"
            />
          )}

          {mode === "summary" && (
          <div className="p-4 space-y-4 max-h-[500px] overflow-y-auto">
            {isSummaryLoading ? (
              <div className="flex flex-col items-center justify-center h-full gap-3 py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">Generating AI analysis...</p>
              </div>
            ) : summary ? (
              <>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    {summary.sentiment === "bullish" ? (
                      <TrendingUp className="h-4 w-4 text-emerald-400" />
                    ) : summary.sentiment === "bearish" ? (
                      <TrendingDown className="h-4 w-4 text-red-500" />
                    ) : (
                      <Target className="h-4 w-4 text-yellow-400" />
                    )}
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                      Why It's Moving
                    </h3>
                    <Badge variant="outline" className={getSentimentColor(summary.sentiment)}>
                      {summary.sentiment.toUpperCase()}
                    </Badge>
                  </div>
                  <p className="text-sm text-foreground leading-relaxed">
                    {summary.movementReason}
                  </p>
                </div>

                {summary.keyLevels && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Target className="h-4 w-4 text-primary" />
                      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                        Key Levels
                      </h3>
                    </div>
                    <div className="grid grid-cols-5 gap-2" data-testid="key-levels-grid">
                      <div className="text-center p-2 rounded bg-red-500/10 border border-red-500/20">
                        <div className="text-[10px] uppercase text-red-400 font-medium">Stop</div>
                        <div className="text-sm font-mono text-red-400" data-testid="level-stop">${summary.keyLevels.stopLoss.toFixed(2)}</div>
                      </div>
                      <div className="text-center p-2 rounded bg-yellow-500/10 border border-yellow-500/20">
                        <div className="text-[10px] uppercase text-yellow-400 font-medium">Support</div>
                        <div className="text-sm font-mono text-yellow-400" data-testid="level-support">${summary.keyLevels.support.toFixed(2)}</div>
                      </div>
                      <div className="text-center p-2 rounded bg-blue-500/10 border border-blue-500/20">
                        <div className="text-[10px] uppercase text-blue-400 font-medium">Resist</div>
                        <div className="text-sm font-mono text-blue-400" data-testid="level-resistance">${summary.keyLevels.resistance.toFixed(2)}</div>
                      </div>
                      <div className="text-center p-2 rounded bg-emerald-500/10 border border-emerald-500/20">
                        <div className="text-[10px] uppercase text-emerald-400 font-medium">Target 1</div>
                        <div className="text-sm font-mono text-emerald-400" data-testid="level-target1">${summary.keyLevels.target1.toFixed(2)}</div>
                      </div>
                      <div className="text-center p-2 rounded bg-emerald-500/10 border border-emerald-500/20">
                        <div className="text-[10px] uppercase text-emerald-400 font-medium">Target 2</div>
                        <div className="text-sm font-mono text-emerald-400" data-testid="level-target2">${summary.keyLevels.target2.toFixed(2)}</div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-blue-400" />
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                      Trading Insight
                    </h3>
                    <Badge variant="outline" className={getRiskColor(summary.riskLevel)}>
                      {summary.riskLevel} RISK
                    </Badge>
                  </div>
                  <p className="text-sm text-foreground leading-relaxed bg-blue-500/10 p-3 rounded border border-blue-500/20">
                    {summary.tradingInsight}
                  </p>
                </div>

                {summary.catalysts && summary.catalysts.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-yellow-400" />
                      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                        Catalysts
                      </h3>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {summary.catalysts.map((catalyst, i) => (
                        <Badge key={i} variant="outline" className="text-xs bg-yellow-500/10 border-yellow-500/20 text-yellow-400">
                          {catalyst}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full gap-2 py-8">
                <AlertTriangle className="h-6 w-6 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Unable to load AI analysis</p>
              </div>
            )}
          </div>
          )}
        </div>

        {onToggleWatchlist && (
          <div className="border-t border-border p-4 flex justify-end gap-2">
            <Button variant="outline" onClick={onClose} data-testid="button-close-summary">
              Close
            </Button>
            {isInWatchlist ? (
              <Button disabled data-testid="button-already-in-watchlist-summary">
                <Check className="h-4 w-4 mr-2" />
                In Watchlist
              </Button>
            ) : (
              <Button 
                onClick={() => {
                  onToggleWatchlist(stock.symbol);
                  onClose();
                }}
                disabled={isPending}
                data-testid="button-add-to-watchlist-summary"
              >
                <Plus className="h-4 w-4 mr-2" />
                {isPending ? "Adding..." : "Add to Watchlist"}
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
