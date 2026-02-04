import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { X, ExternalLink, TrendingUp, TrendingDown, Target, Shield, AlertTriangle, Loader2, Newspaper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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

interface ChartModalProps {
  stock: Stock | null;
  isOpen: boolean;
  onClose: () => void;
  mode?: "chart" | "summary";
}

export function ChartModal({ stock, isOpen, onClose, mode = "summary" }: ChartModalProps) {
  const { data: summary, isLoading: isSummaryLoading } = useQuery<StockSummary>({
    queryKey: ["/api/stock-summary", stock?.symbol],
    enabled: isOpen && !!stock && mode === "summary",
  });

  useEffect(() => {
    if (!isOpen) return;
    
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);
  
  if (!isOpen || !stock) return null;
  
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div 
        className="absolute inset-0 bg-black/90" 
        onClick={onClose}
      />
      <Card className="relative z-10 w-full max-w-5xl border-border bg-black overflow-hidden my-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border p-4">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-foreground">{stock.symbol}</h2>
                <Badge 
                  variant="outline" 
                  className={isPositive ? "border-emerald-500/30 text-emerald-400" : "border-red-600/30 text-red-500"}
                >
                  {isPositive ? "+" : ""}{stock.changePercent.toFixed(2)}%
                </Badge>
                <span className="text-lg font-mono text-foreground">${stock.price.toFixed(2)}</span>
              </div>
              <p className="text-sm text-muted-foreground">{stock.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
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
            <Button 
              size="icon" 
              variant="ghost" 
              onClick={onClose}
              data-testid="button-close-chart"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        <div>
          {/* Chart Mode */}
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

          {/* Summary Mode */}
          {mode === "summary" && (
          <div className="p-4 space-y-4 max-h-[500px] overflow-y-auto">
            {isSummaryLoading ? (
              <div className="flex flex-col items-center justify-center h-full gap-3 py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">Generating AI analysis...</p>
              </div>
            ) : summary ? (
              <>
                {/* Movement Reason */}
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

                {/* Key Levels */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4 text-primary" />
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                      Key Levels
                    </h3>
                    <Badge variant="outline" className={getRiskColor(summary.riskLevel)}>
                      {summary.riskLevel} RISK
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="flex justify-between p-2 bg-red-500/10 rounded border border-red-500/20">
                      <span className="text-muted-foreground">Stop Loss</span>
                      <span className="font-mono text-red-400">${summary.keyLevels.stopLoss.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between p-2 bg-gray-500/10 rounded border border-gray-500/20">
                      <span className="text-muted-foreground">Support</span>
                      <span className="font-mono text-foreground">${summary.keyLevels.support.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between p-2 bg-gray-500/10 rounded border border-gray-500/20">
                      <span className="text-muted-foreground">Resistance</span>
                      <span className="font-mono text-foreground">${summary.keyLevels.resistance.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between p-2 bg-emerald-500/10 rounded border border-emerald-500/20">
                      <span className="text-muted-foreground">Target 1</span>
                      <span className="font-mono text-emerald-400">${summary.keyLevels.target1.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between p-2 bg-emerald-500/10 rounded border border-emerald-500/20 col-span-2">
                      <span className="text-muted-foreground">Target 2</span>
                      <span className="font-mono text-emerald-400">${summary.keyLevels.target2.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                {/* Trading Insight */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-blue-400" />
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                      Trading Insight
                    </h3>
                  </div>
                  <p className="text-sm text-foreground leading-relaxed bg-blue-500/10 p-3 rounded border border-blue-500/20">
                    {summary.tradingInsight}
                  </p>
                </div>

                {/* Catalysts */}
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

                {/* Related News */}
                {summary.news && summary.news.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Newspaper className="h-4 w-4 text-muted-foreground" />
                      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                        Related News
                      </h3>
                    </div>
                    <div className="space-y-1.5">
                      {summary.news.map((item, i) => (
                        <a 
                          key={i}
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block text-xs text-muted-foreground hover:text-foreground transition-colors truncate"
                          data-testid={`summary-news-${i}`}
                        >
                          {item.headline}
                        </a>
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
      </Card>
    </div>
  );
}
