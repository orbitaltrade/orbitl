import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { TrendingUp, TrendingDown, Plus, BarChart3, Volume2, DollarSign, ExternalLink, Rocket, Loader2, Target, AlertTriangle, Zap, ChevronDown, ChevronUp, Calendar } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiRequest, queryClient } from "@/lib/queryClient";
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
  onToggleWatchlist: (stockId: string) => void;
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

interface StockForecast {
  stockId: string;
  symbol: string;
  name: string;
  currentPrice: number;
  generatedAt: string;
  direction: "bullish" | "bearish" | "neutral";
  confidence: number;
  priceTarget: number;
  expectedMove: string;
  keyFactors: string[];
  riskLevel: "low" | "medium" | "high";
  summary: string;
}

type ChartTimeframe = "d" | "w" | "m" | "q" | "y";

export function StockPreviewModal({ 
  stock, 
  isOpen, 
  onClose, 
  onToggleWatchlist, 
  isInWatchlist,
  isPending 
}: StockPreviewModalProps) {
  const [showForecast, setShowForecast] = useState(false);
  const [showChart, setShowChart] = useState(false);
  const [chartTimeframe, setChartTimeframe] = useState<ChartTimeframe>("d");
  
  // Fetch AI insight for this stock
  const { data: insight, isLoading: insightLoading } = useQuery<AiInsight>({
    queryKey: ["/api/ai-insight", stock?.id],
    enabled: !!stock?.id && isOpen,
  });

  // Fetch 1-day forecast only when expanded
  const { data: forecast, isLoading: forecastLoading, refetch: fetchForecast } = useQuery<StockForecast>({
    queryKey: ["/api/forecast", stock?.id],
    enabled: false, // Manual trigger only
  });

  const handleToggleForecast = async () => {
    if (!showForecast && !forecast) {
      await fetchForecast();
    }
    setShowForecast(!showForecast);
  };
  
  if (!stock) return null;

  const isPositive = stock.changePercent >= 0;
  const chartUrl = `https://finviz.com/chart.ashx?t=${stock.symbol}&ty=c&ta=1&p=${chartTimeframe}&s=l`;
  
  const timeframeLabels: Record<ChartTimeframe, string> = {
    d: "Daily",
    w: "Weekly",
    m: "Monthly",
    q: "Quarterly",
    y: "Yearly"
  };
  const finvizUrl = `https://finviz.com/quote.ashx?t=${stock.symbol}`;
  const tradingViewUrl = `https://www.tradingview.com/chart/?symbol=${stock.symbol}`;

  const handleToggleWatchlist = () => {
    onToggleWatchlist(stock.symbol);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg border-border bg-card max-h-[90vh] overflow-y-auto">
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

          {/* 1-Day Forecast Section */}
          <div className="rounded-lg border border-primary/30 bg-primary/5 overflow-hidden" data-testid="forecast-section">
            <button
              onClick={handleToggleForecast}
              className="w-full flex items-center justify-between p-3 hover-elevate transition-colors"
              data-testid="button-toggle-forecast"
            >
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold text-primary">1-Day Move Forecast</span>
              </div>
              {forecastLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
              ) : showForecast ? (
                <ChevronUp className="h-4 w-4 text-primary" />
              ) : (
                <ChevronDown className="h-4 w-4 text-primary" />
              )}
            </button>
            
            {showForecast && (
              <div className="px-3 pb-3 space-y-3">
                {forecastLoading ? (
                  <div className="flex items-center gap-2 text-muted-foreground text-sm py-2">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Generating AI forecast...
                  </div>
                ) : forecast ? (
                  <>
                    {/* Direction Badge */}
                    <div className="flex items-center justify-between">
                      <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                        forecast.direction === 'bullish' 
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                          : forecast.direction === 'bearish'
                          ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                          : 'bg-primary/20 text-primary border border-primary/30'
                      }`}>
                        {forecast.direction === 'bullish' ? (
                          <TrendingUp className="h-3 w-3" />
                        ) : forecast.direction === 'bearish' ? (
                          <TrendingDown className="h-3 w-3" />
                        ) : (
                          <Zap className="h-3 w-3" />
                        )}
                        {forecast.direction.toUpperCase()}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>Confidence:</span>
                        <div className="flex gap-0.5">
                          {[1, 2, 3, 4, 5].map((level) => (
                            <div
                              key={level}
                              className={`h-2 w-2 rounded-full ${
                                level <= forecast.confidence
                                  ? 'bg-primary'
                                  : 'bg-muted'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Price Target & Expected Move */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-md bg-black/30 p-2 border border-border">
                        <div className="text-xs text-muted-foreground mb-0.5">Price Target</div>
                        <div className="font-mono font-bold text-foreground" data-testid="forecast-price-target">
                          ${forecast.priceTarget.toFixed(2)}
                        </div>
                      </div>
                      <div className="rounded-md bg-black/30 p-2 border border-border">
                        <div className="text-xs text-muted-foreground mb-0.5">Expected Move</div>
                        <div className={`font-mono font-bold ${
                          forecast.direction === 'bullish' ? 'text-emerald-400' 
                          : forecast.direction === 'bearish' ? 'text-rose-400'
                          : 'text-foreground'
                        }`} data-testid="forecast-expected-move">
                          {forecast.expectedMove}
                        </div>
                      </div>
                    </div>

                    {/* Summary */}
                    <p className="text-sm text-muted-foreground leading-relaxed" data-testid="forecast-summary">
                      {forecast.summary}
                    </p>

                    {/* Key Factors */}
                    <div className="space-y-1.5">
                      <div className="text-xs text-muted-foreground font-medium">Key Factors:</div>
                      <ul className="space-y-1">
                        {forecast.keyFactors.map((factor, index) => (
                          <li key={index} className="text-xs text-muted-foreground flex items-start gap-2">
                            <span className="text-primary mt-0.5">-</span>
                            {factor}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Risk Level */}
                    <div className={`inline-flex items-center gap-1.5 text-xs ${
                      forecast.riskLevel === 'high' ? 'text-rose-400'
                      : forecast.riskLevel === 'medium' ? 'text-primary'
                      : 'text-emerald-400'
                    }`}>
                      <AlertTriangle className="h-3 w-3" />
                      Risk Level: {forecast.riskLevel.charAt(0).toUpperCase() + forecast.riskLevel.slice(1)}
                    </div>

                    {/* Disclaimer */}
                    <p className="text-[10px] text-muted-foreground/60 italic">
                      For educational purposes only. Not financial advice.
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Click to generate a 1-day price movement forecast using AI analysis.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Collapsible Chart Section */}
          <div className="rounded-lg border border-primary/30 bg-primary/5 overflow-hidden" data-testid="chart-section">
            <button
              onClick={() => setShowChart(!showChart)}
              className="w-full flex items-center justify-between p-3 hover-elevate transition-colors"
              data-testid="button-toggle-chart"
            >
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold text-primary">Price Chart</span>
              </div>
              {showChart ? (
                <ChevronUp className="h-4 w-4 text-primary" />
              ) : (
                <ChevronDown className="h-4 w-4 text-primary" />
              )}
            </button>
            
            {showChart && (
              <div className="px-3 pb-3 space-y-2">
                <div className="flex items-center justify-end">
                  <Select value={chartTimeframe} onValueChange={(v) => setChartTimeframe(v as ChartTimeframe)}>
                    <SelectTrigger className="h-6 w-24 text-xs bg-black/30 border-primary/30" data-testid="select-chart-timeframe">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="d" data-testid="option-daily">Daily</SelectItem>
                      <SelectItem value="w" data-testid="option-weekly">Weekly</SelectItem>
                      <SelectItem value="m" data-testid="option-monthly">Monthly</SelectItem>
                      <SelectItem value="q" data-testid="option-quarterly">Quarterly</SelectItem>
                      <SelectItem value="y" data-testid="option-yearly">Yearly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="rounded-md overflow-hidden border border-primary/20" data-testid="chart-container">
                  <img 
                    src={chartUrl}
                    alt={`${stock.symbol} ${timeframeLabels[chartTimeframe].toLowerCase()} chart`}
                    className="w-full h-auto"
                    style={{ filter: 'invert(1) hue-rotate(180deg)', backgroundColor: '#000' }}
                    data-testid="preview-chart"
                  />
                </div>
              </div>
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
              onClick={handleToggleWatchlist}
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
