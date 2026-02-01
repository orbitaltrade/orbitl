import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { X, TrendingUp, TrendingDown, Target, Shield, Zap, BarChart3, Activity, Clock, Volume2, DollarSign, ExternalLink, Rocket, Loader2, AlertTriangle, ChevronDown, ChevronUp, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Stock, AiInsight } from "@shared/schema";

interface TechnicalPlayModalProps {
  stock: Stock | null;
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: "overview" | "range-trade";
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
  
  return {
    entry: entry.toFixed(2),
    target1: target1.toFixed(2),
    target2: target2.toFixed(2),
    stopLoss: stopLoss.toFixed(2),
    riskReward: riskReward.toFixed(1),
    direction: isUptrend ? "long" : "short",
    confidence: stock.relativeVolume && stock.relativeVolume > 2 ? "high" : stock.relativeVolume && stock.relativeVolume > 1 ? "medium" : "low"
  };
}

function getPlayType(stock: Stock): { type: string; description: string } {
  if (stock.changePercent > 20) {
    return { type: "Momentum Breakout", description: "Strong upward momentum with high volume confirmation" };
  } else if (stock.changePercent > 10) {
    return { type: "Gap & Go", description: "Gapping up with continuation potential" };
  } else if (stock.changePercent > 5) {
    return { type: "Trend Follow", description: "Following established uptrend with pullback entry" };
  } else if (stock.changePercent < -10) {
    return { type: "Oversold Bounce", description: "Looking for reversal after sharp decline" };
  } else if (stock.changePercent < -5) {
    return { type: "Mean Reversion", description: "Price extended from average, expecting reversion" };
  } else {
    return { type: "Range Trade", description: "Trading within established support/resistance" };
  }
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

function calculateProjectedEOD(stock: Stock): number {
  const currentPrice = stock.price;
  const changePercent = stock.changePercent;
  const relVol = stock.relativeVolume || 1;
  
  // Simple momentum-based projection
  // If strong volume and positive momentum, project continuation
  // If weak volume, project mean reversion
  let projectedMove = 0;
  
  if (relVol > 2 && changePercent > 0) {
    // Strong volume + positive = continuation
    projectedMove = changePercent * 0.3;
  } else if (relVol > 2 && changePercent < 0) {
    // Strong volume + negative = continuation down
    projectedMove = changePercent * 0.2;
  } else if (relVol < 1 && Math.abs(changePercent) > 3) {
    // Weak volume + extended = mean reversion
    projectedMove = -changePercent * 0.15;
  } else {
    // Normal conditions = slight continuation
    projectedMove = changePercent * 0.1;
  }
  
  return currentPrice * (1 + projectedMove / 100);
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

type ExpandedSection = "quicktake" | "forecast" | null;

export function TechnicalPlayModal({ stock, isOpen, onClose, defaultTab = "range-trade" }: TechnicalPlayModalProps) {
  const [expandedSection, setExpandedSection] = useState<ExpandedSection>("quicktake");
  
  if (!isOpen || !stock) return null;
  
  const levels = calculateTechnicalLevels(stock);
  const play = getPlayType(stock);
  const isPositive = stock.changePercent >= 0;
  
  const finvizUrl = `https://finviz.com/quote.ashx?t=${stock.symbol}`;
  const tradingViewUrl = `https://www.tradingview.com/chart/?symbol=${stock.symbol}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm" 
        onClick={onClose}
      />
      <Card className="relative z-10 w-full max-w-xl border-primary/30 bg-card max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between border-b border-border/50 p-4 bg-gradient-to-r from-primary/10 to-transparent">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/20">
              <Target className="h-5 w-5 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-foreground">{stock.symbol}</h2>
                <Badge 
                  variant="outline" 
                  className={isPositive ? "border-emerald-500/30 text-emerald-400" : "border-red-600/30 text-red-500"}
                >
                  {isPositive ? <TrendingUp className="h-3 w-3 mr-1" /> : <TrendingDown className="h-3 w-3 mr-1" />}
                  {isPositive ? "+" : ""}{stock.changePercent.toFixed(2)}%
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">{stock.name}</p>
            </div>
          </div>
          <Button 
            size="icon" 
            variant="ghost" 
            onClick={onClose}
            data-testid="button-close-technical"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <Tabs key={`${stock.symbol}-${defaultTab}`} defaultValue={defaultTab} className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="w-full justify-start rounded-none border-b border-border/50 bg-transparent p-0 h-auto">
            <TabsTrigger 
              value="range-trade" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
              data-testid="tab-range-trade"
            >
              <Target className="h-4 w-4 mr-2" />
              Technical Analysis
            </TabsTrigger>
            <TabsTrigger 
              value="overview" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
              data-testid="tab-overview"
            >
              <BarChart3 className="h-4 w-4 mr-2" />
              Stock Overview
            </TabsTrigger>
          </TabsList>

          <TabsContent value="range-trade" className="flex-1 overflow-y-auto m-0 p-4 space-y-4">
            <RangeTradeContent stock={stock} levels={levels} play={play} isPositive={isPositive} />
          </TabsContent>

          <TabsContent value="overview" className="flex-1 overflow-y-auto m-0 p-4 space-y-4">
            <StockOverviewContent 
              stock={stock} 
              isPositive={isPositive}
              expandedSection={expandedSection}
              setExpandedSection={setExpandedSection}
              finvizUrl={finvizUrl}
              tradingViewUrl={tradingViewUrl}
            />
          </TabsContent>
        </Tabs>

        <div className="border-t border-border/50 p-4 bg-black/20">
          <Button 
            variant="outline" 
            className="w-full"
            onClick={onClose}
          >
            Close
          </Button>
        </div>
      </Card>
    </div>
  );
}

function RangeTradeContent({ stock, levels, play, isPositive }: { 
  stock: Stock; 
  levels: ReturnType<typeof calculateTechnicalLevels>; 
  play: ReturnType<typeof getPlayType>;
  isPositive: boolean;
}) {
  const [showChart, setShowChart] = useState(false);
  
  return (
    <>
      {/* Live TradingView Chart - Collapsible */}
      <div className="rounded-lg border border-primary/30 bg-black overflow-hidden">
        <button
          onClick={() => setShowChart(!showChart)}
          className="w-full flex items-center justify-between px-3 py-2 bg-black/50 hover:bg-primary/10 transition-colors"
          data-testid="button-toggle-chart"
        >
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            <span className="text-xs font-semibold uppercase tracking-widest text-primary">
              Live Chart: {stock.symbol}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <a 
              href={`https://www.tradingview.com/chart/?symbol=${stock.symbol}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
              data-testid="link-tradingview-chart"
            >
              <ExternalLink className="h-3 w-3" />
              Open TradingView
            </a>
            {showChart ? <ChevronUp className="h-4 w-4 text-primary" /> : <ChevronDown className="h-4 w-4 text-primary" />}
          </div>
        </button>
        {showChart && (
          <iframe
            src={`https://s.tradingview.com/widgetembed/?frameElementId=tradingview_widget&symbol=${stock.symbol}&interval=D&hidesidetoolbar=0&symboledit=0&saveimage=0&toolbarbg=f1f3f6&studies=[]&theme=dark&style=1&timezone=America%2FNew_York&withdateranges=1&showpopupbutton=0&studies_overrides={}&overrides={}&enabled_features=[]&disabled_features=[]&locale=en&utm_source=&utm_medium=widget&utm_campaign=chart`}
            className="w-full h-[280px]"
            frameBorder="0"
            allowTransparency={true}
            scrolling="no"
            data-testid="tradingview-chart-iframe"
          />
        )}
      </div>

      <div className="bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 rounded-lg p-4">
        <div className="flex items-center gap-2 mb-2">
          <Zap className="h-4 w-4 text-primary" />
          <span className="text-xs font-semibold uppercase tracking-widest text-primary">
            {play.type}
          </span>
        </div>
        <p className="text-sm text-muted-foreground">{play.description}</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-black/20 border border-border/30 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
            <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Current Price
            </span>
          </div>
          <p className="text-2xl font-bold font-mono text-foreground">
            ${stock.price.toFixed(2)}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Vol: {stock.volume ? (stock.volume / 1000000).toFixed(1) + "M" : "N/A"}
          </p>
        </div>
        
        <div className="bg-black/20 border border-border/30 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-3">
            <Target className="h-4 w-4 text-muted-foreground" />
            <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Projected EOD
            </span>
          </div>
          <p className="text-2xl font-bold font-mono text-foreground">
            ${calculateProjectedEOD(stock).toFixed(2)}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            End Of Day Estimate
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
          <Target className="h-4 w-4" />
          Technical Levels
        </h3>
        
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
      </div>

      <div className="flex items-center justify-between bg-black/20 border border-border/30 rounded-lg p-3">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">Risk/Reward Ratio</span>
        </div>
        <Badge 
          variant="outline" 
          className={parseFloat(levels.riskReward) >= 2 ? "border-emerald-500/30 text-emerald-400" : parseFloat(levels.riskReward) >= 1.5 ? "border-primary/30 text-primary" : "border-red-600/30 text-red-500"}
        >
          1:{levels.riskReward}
        </Badge>
      </div>

      {stock.news && (
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
          <span className="text-xs text-blue-400 font-semibold">Catalyst</span>
          <p className="text-sm text-foreground mt-1">{stock.news}</p>
        </div>
      )}
    </>
  );
}

function StockOverviewContent({ 
  stock, 
  isPositive,
  expandedSection,
  setExpandedSection,
  finvizUrl,
  tradingViewUrl
}: { 
  stock: Stock; 
  isPositive: boolean;
  expandedSection: ExpandedSection;
  setExpandedSection: (v: ExpandedSection) => void;
  finvizUrl: string;
  tradingViewUrl: string;
}) {
  const [showChart, setShowChart] = useState(false);
  
  const { data: insight, isLoading: insightLoading } = useQuery<AiInsight>({
    queryKey: ["/api/ai-insight", stock?.id],
    enabled: !!stock?.id,
  });

  const { data: forecast, isLoading: forecastLoading, refetch: fetchForecast } = useQuery<StockForecast>({
    queryKey: ["/api/forecast", stock?.id],
    enabled: false,
  });

  const handleToggleSection = async (section: ExpandedSection) => {
    if (expandedSection === section) {
      setExpandedSection(null);
    } else {
      if (section === "forecast" && !forecast) {
        await fetchForecast();
      }
      setExpandedSection(section);
    }
  };

  return (
    <>
      {/* Quick Take - At Top */}
      <div className="rounded-lg border border-primary/30 bg-gradient-to-br from-primary/10 to-primary/5 overflow-hidden">
        <button
          onClick={() => handleToggleSection("quicktake")}
          className="w-full flex items-center justify-between p-3 hover-elevate"
          data-testid="button-toggle-quicktake-overview"
        >
          <div className="flex items-center gap-2">
            <Rocket className="h-4 w-4 text-primary" />
            <span className="text-xs font-semibold uppercase tracking-widest text-primary">
              Quick Take
            </span>
          </div>
          {expandedSection === "quicktake" ? (
            <ChevronUp className="h-4 w-4 text-primary" />
          ) : (
            <ChevronDown className="h-4 w-4 text-primary" />
          )}
        </button>
        
        {expandedSection === "quicktake" && (
          <div className="border-t border-primary/20 p-3">
            {insightLoading ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Generating AI insight...</span>
              </div>
            ) : insight ? (
              <p className="text-sm text-foreground leading-relaxed">{insight.message}</p>
            ) : (
              <p className="text-sm text-muted-foreground">
                AI insight not available for this stock.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Live TradingView Chart - Collapsible */}
      <div className="rounded-lg border border-primary/30 bg-black overflow-hidden">
        <button
          onClick={() => setShowChart(!showChart)}
          className="w-full flex items-center justify-between px-3 py-2 bg-black/50 hover:bg-primary/10 transition-colors"
          data-testid="button-toggle-chart-overview"
        >
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            <span className="text-xs font-semibold uppercase tracking-widest text-primary">
              Live Chart: {stock.symbol}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <a 
              href={`https://www.tradingview.com/chart/?symbol=${stock.symbol}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
              data-testid="link-tradingview-chart-overview"
            >
              <ExternalLink className="h-3 w-3" />
              Open TradingView
            </a>
            {showChart ? <ChevronUp className="h-4 w-4 text-primary" /> : <ChevronDown className="h-4 w-4 text-primary" />}
          </div>
        </button>
        {showChart && (
          <iframe
            src={`https://s.tradingview.com/widgetembed/?frameElementId=tradingview_widget&symbol=${stock.symbol}&interval=D&hidesidetoolbar=0&symboledit=0&saveimage=0&toolbarbg=f1f3f6&studies=[]&theme=dark&style=1&timezone=America%2FNew_York&withdateranges=1&showpopupbutton=0&studies_overrides={}&overrides={}&enabled_features=[]&disabled_features=[]&locale=en&utm_source=&utm_medium=widget&utm_campaign=chart`}
            className="w-full h-[280px]"
            frameBorder="0"
            allowTransparency={true}
            scrolling="no"
            data-testid="tradingview-chart-iframe-overview"
          />
        )}
      </div>

      {/* Price & 1-Day Forecast */}
      <div className="flex items-center justify-between rounded-lg border border-border bg-black/20 p-4">
        <div>
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <Calendar className="h-4 w-4" />
            <span className="text-xs uppercase tracking-wide">1-Day Forecast</span>
          </div>
          {forecastLoading ? (
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span className="text-sm text-muted-foreground">Loading...</span>
            </div>
          ) : forecast ? (
            <p className={`text-lg font-mono font-bold ${
              forecast.direction === "bullish" ? "text-emerald-400" : 
              forecast.direction === "bearish" ? "text-red-500" : 
              "text-yellow-400"
            }`}>
              {forecast.expectedMove}
            </p>
          ) : (
            <button 
              onClick={() => fetchForecast()}
              className="text-sm text-primary hover:underline"
            >
              Generate forecast
            </button>
          )}
        </div>
        <div className="text-right">
          <p className="text-lg font-mono font-bold text-foreground">
            ${stock.price.toFixed(2)}
          </p>
          <div className="flex items-center justify-end gap-1">
            {isPositive ? (
              <TrendingUp className="h-4 w-4 text-emerald-400" />
            ) : (
              <TrendingDown className="h-4 w-4 text-red-500" />
            )}
            <span className={`text-sm font-medium ${isPositive ? "text-emerald-400" : "text-red-500"}`}>
              {isPositive ? "+" : ""}{stock.changePercent.toFixed(2)}%
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-border bg-black/20 p-3">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <Volume2 className="h-4 w-4" />
            <span className="text-xs">Volume</span>
          </div>
          <p className="font-mono font-semibold text-foreground">
            {stock.volume ? formatVolume(stock.volume) : "N/A"}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-black/20 p-3">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <DollarSign className="h-4 w-4" />
            <span className="text-xs">Market Cap</span>
          </div>
          <p className="font-mono font-semibold text-foreground">
            {stock.marketCap ? formatMarketCap(stock.marketCap) : "N/A"}
          </p>
        </div>
      </div>

      {/* 1-Day Move Forecast - Collapsible */}
      <div className="rounded-lg border border-border/50 bg-black/20 overflow-hidden">
        <button
          onClick={() => handleToggleSection("forecast")}
          className="w-full flex items-center justify-between p-3 hover-elevate"
          data-testid="button-toggle-forecast"
        >
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary" />
            <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              1-Day Move Forecast
            </span>
          </div>
          {expandedSection === "forecast" ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </button>
        
        {expandedSection === "forecast" && (
          <div className="border-t border-border/50 p-3">
            {forecastLoading ? (
              <div className="flex items-center gap-2 text-muted-foreground py-4 justify-center">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Generating forecast...</span>
              </div>
            ) : forecast ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {forecast.direction === "bullish" ? (
                      <TrendingUp className="h-5 w-5 text-emerald-400" />
                    ) : forecast.direction === "bearish" ? (
                      <TrendingDown className="h-5 w-5 text-red-500" />
                    ) : (
                      <Activity className="h-5 w-5 text-yellow-400" />
                    )}
                    <span className={`font-semibold capitalize ${
                      forecast.direction === "bullish" ? "text-emerald-400" : 
                      forecast.direction === "bearish" ? "text-red-500" : 
                      "text-yellow-400"
                    }`}>
                      {forecast.direction}
                    </span>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {forecast.confidence}% confidence
                  </Badge>
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-black/30 rounded p-2">
                    <span className="text-xs text-muted-foreground">Target</span>
                    <p className="font-mono font-semibold text-primary">${forecast.priceTarget.toFixed(2)}</p>
                  </div>
                  <div className="bg-black/30 rounded p-2">
                    <span className="text-xs text-muted-foreground">Expected Move</span>
                    <p className="font-mono font-semibold text-foreground">{forecast.expectedMove}</p>
                  </div>
                </div>
                
                <p className="text-sm text-muted-foreground">{forecast.summary}</p>
                
                <div className="flex items-center gap-2">
                  <AlertTriangle className={`h-4 w-4 ${
                    forecast.riskLevel === "high" ? "text-red-500" :
                    forecast.riskLevel === "medium" ? "text-yellow-400" :
                    "text-emerald-400"
                  }`} />
                  <span className="text-xs text-muted-foreground">Risk: {forecast.riskLevel}</span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                Forecast not available for this stock.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          className="flex-1"
          onClick={() => window.open(finvizUrl, '_blank')}
          data-testid="button-finviz"
        >
          <ExternalLink className="h-4 w-4 mr-2" />
          FinViz
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="flex-1"
          onClick={() => window.open(tradingViewUrl, '_blank')}
          data-testid="button-tradingview"
        >
          <ExternalLink className="h-4 w-4 mr-2" />
          TradingView
        </Button>
      </div>

      {stock.news && (
        <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-3">
          <span className="text-xs font-semibold text-blue-400">Latest News</span>
          <p className="text-sm text-foreground mt-1">{stock.news}</p>
        </div>
      )}
    </>
  );
}
