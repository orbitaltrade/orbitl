import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { 
  X, TrendingUp, TrendingDown, Target, Shield, Zap, BarChart3, 
  Volume2, DollarSign, ExternalLink, Rocket, Loader2, AlertTriangle, 
  ChevronDown, ChevronUp, Plus
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Stock, AiInsight } from "@shared/schema";

interface UnifiedStockModalProps {
  stock: Stock | null;
  isOpen: boolean;
  onClose: () => void;
  onToggleWatchlist?: (stockId: string) => void;
  isInWatchlist?: boolean;
  isPending?: boolean;
}

function formatVolume(volume: number): string {
  if (volume >= 1000000000) return `${(volume / 1000000000).toFixed(1)}B`;
  if (volume >= 1000000) return `${(volume / 1000000).toFixed(1)}M`;
  if (volume >= 1000) return `${(volume / 1000).toFixed(1)}K`;
  return volume.toString();
}

function formatMarketCap(cap: number): string {
  if (cap >= 1000000000000) return `$${(cap / 1000000000000).toFixed(1)}T`;
  if (cap >= 1000000000) return `$${(cap / 1000000000).toFixed(1)}B`;
  if (cap >= 1000000) return `$${(cap / 1000000).toFixed(1)}M`;
  return `$${cap.toLocaleString()}`;
}

function calculateTechnicalLevels(stock: Stock) {
  const currentPrice = stock.price;
  const volatility = Math.abs(stock.changePercent) / 100;
  const avgVolatility = Math.max(volatility, 0.02);
  const isUptrend = stock.changePercent > 0;
  
  const entry = isUptrend 
    ? currentPrice * (1 - avgVolatility * 0.3)
    : currentPrice * (1 + avgVolatility * 0.3);
  const target1 = isUptrend
    ? currentPrice * (1 + avgVolatility * 1.5)
    : currentPrice * (1 - avgVolatility * 1.5);
  const target2 = isUptrend
    ? currentPrice * (1 + avgVolatility * 2.5)
    : currentPrice * (1 - avgVolatility * 2.5);
  const stopLoss = isUptrend
    ? currentPrice * (1 - avgVolatility * 1.0)
    : currentPrice * (1 + avgVolatility * 1.0);
  const riskReward = Math.abs(target1 - entry) / Math.abs(entry - stopLoss);
  
  // Support/Resistance levels
  const resistance1 = currentPrice * (1 + avgVolatility * 1.0);
  const resistance2 = currentPrice * (1 + avgVolatility * 2.0);
  const support1 = currentPrice * (1 - avgVolatility * 1.0);
  const support2 = currentPrice * (1 - avgVolatility * 2.0);
  
  return {
    entry: entry.toFixed(2),
    target1: target1.toFixed(2),
    target2: target2.toFixed(2),
    stopLoss: stopLoss.toFixed(2),
    riskReward: riskReward.toFixed(1),
    direction: isUptrend ? "long" : "short",
    resistance1: resistance1.toFixed(2),
    resistance2: resistance2.toFixed(2),
    support1: support1.toFixed(2),
    support2: support2.toFixed(2),
    current: currentPrice.toFixed(2),
  };
}

function getPlayType(stock: Stock): { type: string; description: string } {
  if (stock.changePercent > 20) {
    return { type: "Momentum Breakout", description: "Strong upward momentum with volume confirmation" };
  } else if (stock.changePercent > 10) {
    return { type: "Gap & Go", description: "Gapping up with continuation potential" };
  } else if (stock.changePercent > 5) {
    return { type: "Trend Follow", description: "Following established uptrend" };
  } else if (stock.changePercent < -10) {
    return { type: "Oversold Bounce", description: "Looking for reversal after decline" };
  } else if (stock.changePercent < -5) {
    return { type: "Mean Reversion", description: "Price extended, expecting reversion" };
  } else {
    return { type: "Range Trade", description: "Trading within support/resistance" };
  }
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

export function UnifiedStockModal({ 
  stock, 
  isOpen, 
  onClose, 
  onToggleWatchlist,
  isInWatchlist = false,
  isPending = false
}: UnifiedStockModalProps) {
  const [showForecast, setShowForecast] = useState(false);
  
  const { data: insight, isLoading: insightLoading } = useQuery<AiInsight>({
    queryKey: ["/api/ai-insight", stock?.id],
    enabled: !!stock?.id && isOpen,
  });

  const { data: forecast, isLoading: forecastLoading, refetch: fetchForecast } = useQuery<StockForecast>({
    queryKey: ["/api/forecast", stock?.id],
    enabled: false,
  });

  const handleToggleForecast = async () => {
    if (!showForecast && !forecast) {
      await fetchForecast();
    }
    setShowForecast(!showForecast);
  };

  const handleToggleWatchlist = () => {
    if (onToggleWatchlist && stock) {
      onToggleWatchlist(stock.symbol);
      onClose();
    }
  };

  if (!isOpen || !stock) return null;

  const isPositive = stock.changePercent >= 0;
  const levels = calculateTechnicalLevels(stock);
  const play = getPlayType(stock);
  const finvizUrl = `https://finviz.com/quote.ashx?t=${stock.symbol}`;
  const tradingViewUrl = `https://www.tradingview.com/chart/?symbol=${stock.symbol}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-black/70 backdrop-blur-sm" 
        onClick={onClose}
      />
      <Card className="relative z-10 w-full max-w-4xl border-primary/30 bg-card max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/50 p-4 bg-gradient-to-r from-primary/10 to-transparent">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/20">
              <BarChart3 className="h-5 w-5 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-foreground" data-testid="modal-symbol">{stock.symbol}</h2>
                <Badge 
                  variant="outline" 
                  className={isPositive ? "border-emerald-500/30 text-emerald-400" : "border-red-600/30 text-red-500"}
                >
                  {isPositive ? <TrendingUp className="h-3 w-3 mr-1" /> : <TrendingDown className="h-3 w-3 mr-1" />}
                  {isPositive ? "+" : ""}{stock.changePercent.toFixed(2)}%
                </Badge>
                <span className="text-lg font-mono font-bold text-foreground">${stock.price.toFixed(2)}</span>
              </div>
              <p className="text-sm text-muted-foreground" data-testid="modal-name">{stock.name}</p>
            </div>
          </div>
          <Button size="icon" variant="ghost" onClick={onClose} data-testid="button-close-modal">
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Two Column Layout */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* LEFT COLUMN: SUMMARY */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-widest text-primary border-b border-primary/30 pb-2 flex items-center gap-2">
                <Rocket className="h-4 w-4" />
                SUMMARY
              </h3>

              {/* Key Metrics */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-border bg-black/20 p-3">
                  <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                    <Volume2 className="h-3 w-3" />
                    Volume
                  </div>
                  <p className="font-mono font-semibold text-foreground">
                    {formatVolume(stock.volume)}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-black/20 p-3">
                  <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                    <DollarSign className="h-3 w-3" />
                    Market Cap
                  </div>
                  <p className="font-mono font-semibold text-foreground">
                    {formatMarketCap(stock.marketCap)}
                  </p>
                </div>
              </div>

              {/* Play Type */}
              <div className="bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Zap className="h-4 w-4 text-primary" />
                  <span className="text-xs font-semibold uppercase tracking-widest text-primary">
                    {play.type}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">{play.description}</p>
              </div>

              {/* Quick Take */}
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
                      ? `${stock.symbol} is showing bullish momentum with ${stock.changePercent.toFixed(1)}% gains.`
                      : `${stock.symbol} is consolidating at $${stock.price.toFixed(2)}. Watch for reversal.`
                    }
                  </p>
                )}
              </div>

              {/* 1-Day Forecast (Collapsible) */}
              <div className="rounded-lg border border-border/50 bg-black/20 overflow-hidden" data-testid="forecast-section">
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
                  <div className="px-3 pb-3 space-y-3 border-t border-border/50">
                    {forecastLoading ? (
                      <div className="flex items-center gap-2 text-muted-foreground text-sm py-2">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Generating AI forecast...
                      </div>
                    ) : forecast ? (
                      <>
                        <div className="flex items-center justify-between pt-3">
                          <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                            forecast.direction === 'bullish' 
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                              : forecast.direction === 'bearish'
                              ? 'bg-red-600/20 text-red-500 border border-red-600/30'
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
                                    level <= forecast.confidence ? 'bg-primary' : 'bg-muted'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="rounded-md bg-black/30 p-2 border border-border">
                            <div className="text-xs text-muted-foreground mb-0.5">Price Target</div>
                            <div className="font-mono font-bold text-foreground">
                              ${forecast.priceTarget.toFixed(2)}
                            </div>
                          </div>
                          <div className="rounded-md bg-black/30 p-2 border border-border">
                            <div className="text-xs text-muted-foreground mb-0.5">Expected Move</div>
                            <div className={`font-mono font-bold ${
                              forecast.direction === 'bullish' ? 'text-emerald-400' 
                              : forecast.direction === 'bearish' ? 'text-red-500'
                              : 'text-foreground'
                            }`}>
                              {forecast.expectedMove}
                            </div>
                          </div>
                        </div>

                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {forecast.summary}
                        </p>

                        <div className={`inline-flex items-center gap-1.5 text-xs ${
                          forecast.riskLevel === 'high' ? 'text-red-500'
                          : forecast.riskLevel === 'medium' ? 'text-primary'
                          : 'text-emerald-400'
                        }`}>
                          <AlertTriangle className="h-3 w-3" />
                          Risk Level: {forecast.riskLevel.charAt(0).toUpperCase() + forecast.riskLevel.slice(1)}
                        </div>
                      </>
                    ) : (
                      <p className="text-sm text-muted-foreground py-2">
                        Click to generate forecast.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: TECHNICAL ANALYSIS */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-widest text-primary border-b border-primary/30 pb-2 flex items-center gap-2">
                <Target className="h-4 w-4" />
                TECHNICAL ANALYSIS
              </h3>

              {/* Technical Levels */}
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-emerald-400 font-semibold">Entry</span>
                      <Badge variant="outline" className="border-emerald-500/30 text-emerald-400 text-xs">
                        {levels.direction.toUpperCase()}
                      </Badge>
                    </div>
                    <p className="text-xl font-bold font-mono text-emerald-400">${levels.entry}</p>
                  </div>
                  
                  <div className="bg-red-600/10 border border-red-600/20 rounded-lg p-3">
                    <div className="flex items-center gap-1 mb-1">
                      <Shield className="h-3 w-3 text-red-500" />
                      <span className="text-xs text-red-500 font-semibold">Stop Loss</span>
                    </div>
                    <p className="text-xl font-bold font-mono text-red-500">${levels.stopLoss}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-primary/10 border border-primary/20 rounded-lg p-3">
                    <span className="text-xs text-primary font-semibold">Target 1</span>
                    <p className="text-xl font-bold font-mono text-primary">${levels.target1}</p>
                  </div>
                  
                  <div className="bg-primary/10 border border-primary/20 rounded-lg p-3">
                    <span className="text-xs text-primary font-semibold">Target 2</span>
                    <p className="text-xl font-bold font-mono text-primary">${levels.target2}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between bg-black/20 border border-border/30 rounded-lg p-3">
                  <span className="text-sm text-muted-foreground">Risk/Reward Ratio</span>
                  <Badge 
                    variant="outline" 
                    className={parseFloat(levels.riskReward) >= 2 ? "border-emerald-500/30 text-emerald-400" : parseFloat(levels.riskReward) >= 1.5 ? "border-primary/30 text-primary" : "border-red-600/30 text-red-500"}
                  >
                    1:{levels.riskReward}
                  </Badge>
                </div>
              </div>

              {/* Price Levels - Support/Resistance */}
              <div className="space-y-2" data-testid="price-levels-section">
                <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Price Levels</span>
                <div className="space-y-1">
                  <div className="flex items-center justify-between py-1.5 px-2 rounded bg-rose-500/10 border border-rose-500/20">
                    <span className="text-xs font-medium text-rose-400">Resistance 2</span>
                    <span className="text-sm font-bold font-mono text-rose-400">${levels.resistance2}</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 px-2 rounded bg-rose-500/10 border border-rose-500/20">
                    <span className="text-xs font-medium text-rose-400">Resistance 1</span>
                    <span className="text-sm font-bold font-mono text-rose-400">${levels.resistance1}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 px-3 rounded bg-primary/20 border border-primary/40">
                    <span className="text-xs font-bold text-primary">CURRENT</span>
                    <span className="text-base font-bold font-mono text-primary">${levels.current}</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 px-2 rounded bg-emerald-500/10 border border-emerald-500/20">
                    <span className="text-xs font-medium text-emerald-400">Support 1</span>
                    <span className="text-sm font-bold font-mono text-emerald-400">${levels.support1}</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 px-2 rounded bg-emerald-500/10 border border-emerald-500/20">
                    <span className="text-xs font-medium text-emerald-400">Support 2</span>
                    <span className="text-sm font-bold font-mono text-emerald-400">${levels.support2}</span>
                  </div>
                </div>
              </div>

              {/* TradingView Chart */}
              <div className="rounded-lg border border-primary/30 bg-black overflow-hidden" data-testid="tradingview-widget">
                <div className="p-2 border-b border-primary/20">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-primary" />
                    <span className="text-sm font-semibold text-primary">LIVE CHART</span>
                  </div>
                </div>
                <iframe
                  src={`https://s.tradingview.com/widgetembed/?symbol=${stock.symbol}&interval=D&hidesidetoolbar=1&symboledit=0&saveimage=0&toolbarbg=000000&studies=[]&theme=dark&style=1&timezone=America/New_York&withdateranges=0&hidevolume=0&width=100%25&height=250&colorTheme=dark`}
                  title={`${stock.symbol} TradingView Chart`}
                  className="w-full"
                  style={{ height: "250px", border: "none" }}
                  data-testid="tradingview-iframe"
                />
              </div>

              {/* External Links */}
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
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-border/50 p-4 bg-black/20 flex items-center justify-between gap-3">
          <p className="text-[10px] text-muted-foreground/60 italic">
            For educational purposes only. Not financial advice.
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose} data-testid="button-close-footer">
              Close
            </Button>
            {onToggleWatchlist && (
              isInWatchlist ? (
                <Button disabled data-testid="button-already-in-watchlist">
                  In Watchlist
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
              )
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
