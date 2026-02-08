import { useQuery } from "@tanstack/react-query";
import { ExternalLink, TrendingUp, TrendingDown, Target, Shield, AlertTriangle, Loader2, Newspaper, Plus, Check, X, BarChart3, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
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
  news: Array<{
    symbol: string;
    headline: string;
    source: string;
    url: string;
    sentiment: string;
  }>;
  generatedAt: string;
}

interface InlineStockDetailProps {
  stock: Stock;
  mode: "chart" | "summary";
  onChangeMode: (mode: "chart" | "summary") => void;
  onClose: () => void;
  onToggleWatchlist?: (stockId: string) => void;
  isInWatchlist?: boolean;
  isPending?: boolean;
}

export function InlineStockDetail({ stock, mode, onChangeMode, onClose, onToggleWatchlist, isInWatchlist, isPending }: InlineStockDetailProps) {
  const { data: summary, isLoading: isSummaryLoading } = useQuery<StockSummary>({
    queryKey: ["/api/stock-summary", stock.symbol],
    enabled: mode === "summary",
  });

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
    <Card className="overflow-hidden" data-testid="inline-stock-detail">
      <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-border">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-lg font-bold text-foreground" data-testid="detail-symbol">{stock.symbol}</span>
          <Badge 
            variant="outline" 
            className={`no-default-hover-elevate no-default-active-elevate ${isPositive ? "border-emerald-500/30 text-emerald-400" : "border-red-600/30 text-red-500"}`}
          >
            {isPositive ? "+" : ""}{stock.changePercent.toFixed(2)}%
          </Badge>
          <span className="font-mono text-sm text-foreground">${stock.price.toFixed(2)}</span>
          <span className="text-xs text-muted-foreground truncate hidden sm:inline">{stock.name}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button
            size="sm"
            variant={mode === "summary" ? "default" : "ghost"}
            onClick={() => onChangeMode("summary")}
            data-testid="detail-tab-summary"
          >
            <FileText className="h-3.5 w-3.5 mr-1" />
            Summary
          </Button>
          <Button
            size="sm"
            variant={mode === "chart" ? "default" : "ghost"}
            onClick={() => onChangeMode("chart")}
            data-testid="detail-tab-chart"
          >
            <BarChart3 className="h-3.5 w-3.5 mr-1" />
            Chart
          </Button>
          <a 
            href={`https://www.tradingview.com/chart/?symbol=${stock.symbol}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[10px] text-muted-foreground hover:text-primary transition-colors px-2 py-1"
            data-testid="link-tradingview-fullscreen"
          >
            <ExternalLink className="h-3 w-3" />
            <span className="hidden sm:inline">TradingView</span>
          </a>
          <Button size="icon" variant="ghost" onClick={onClose} data-testid="button-close-detail">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div>
        {mode === "chart" && (
          <iframe
            src={`https://s.tradingview.com/widgetembed/?frameElementId=tradingview_widget&symbol=${stock.symbol}&interval=D&hidesidetoolbar=1&symboledit=0&saveimage=0&toolbarbg=f1f3f6&studies=[]&theme=dark&style=1&timezone=America%2FNew_York&withdateranges=1&showpopupbutton=0&studies_overrides={}&overrides={}&enabled_features=[]&disabled_features=[]&locale=en`}
            className="w-full h-[400px]"
            frameBorder="0"
            allowTransparency={true}
            scrolling="no"
            data-testid="tradingview-chart-iframe"
          />
        )}

        {mode === "summary" && (
          <div className="p-4 space-y-4 max-h-[450px] overflow-y-auto">
            {isSummaryLoading ? (
              <div className="flex flex-col items-center justify-center gap-3 py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">Generating AI analysis...</p>
              </div>
            ) : summary ? (
              <>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {summary.sentiment === "bullish" ? (
                      <TrendingUp className="h-4 w-4 text-emerald-400" />
                    ) : summary.sentiment === "bearish" ? (
                      <TrendingDown className="h-4 w-4 text-red-500" />
                    ) : (
                      <Target className="h-4 w-4 text-yellow-400" />
                    )}
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Why It's Moving</h3>
                    <Badge variant="outline" className={`no-default-hover-elevate no-default-active-elevate ${getSentimentColor(summary.sentiment)}`}>
                      {summary.sentiment.toUpperCase()}
                    </Badge>
                  </div>
                  <p className="text-sm text-foreground leading-relaxed">{summary.movementReason}</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Shield className="h-4 w-4 text-blue-400" />
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Trading Insight</h3>
                    <Badge variant="outline" className={`no-default-hover-elevate no-default-active-elevate ${getRiskColor(summary.riskLevel)}`}>
                      {summary.riskLevel} RISK
                    </Badge>
                  </div>
                  <p className="text-sm text-foreground leading-relaxed bg-blue-500/10 p-3 rounded-md border border-blue-500/20">{summary.tradingInsight}</p>
                </div>

                {summary.catalysts && summary.catalysts.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-yellow-400" />
                      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Catalysts</h3>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {summary.catalysts.map((catalyst, i) => (
                        <Badge key={i} variant="outline" className="text-xs bg-yellow-500/10 border-yellow-500/20 text-yellow-400 no-default-hover-elevate no-default-active-elevate">
                          {catalyst}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {summary.news && summary.news.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Newspaper className="h-4 w-4 text-muted-foreground" />
                      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Related News</h3>
                    </div>
                    <div className="space-y-1.5">
                      {summary.news.map((item, i) => (
                        <a 
                          key={i}
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block text-xs text-muted-foreground hover:text-foreground transition-colors truncate"
                          data-testid={`inline-news-${i}`}
                        >
                          {item.headline}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 py-8">
                <AlertTriangle className="h-6 w-6 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Unable to load AI analysis</p>
              </div>
            )}
          </div>
        )}
      </div>

      {onToggleWatchlist && (
        <div className="border-t border-border px-4 py-2 flex justify-end gap-2">
          {isInWatchlist ? (
            <Button size="sm" disabled data-testid="button-already-in-watchlist-inline">
              <Check className="h-3.5 w-3.5 mr-1" />
              In Watchlist
            </Button>
          ) : (
            <Button 
              size="sm"
              onClick={() => onToggleWatchlist(stock.symbol)}
              disabled={isPending}
              data-testid="button-add-to-watchlist-inline"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              {isPending ? "Adding..." : "Add to Watchlist"}
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
