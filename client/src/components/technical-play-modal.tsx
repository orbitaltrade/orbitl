import { X, TrendingUp, TrendingDown, Target, Shield, Zap, BarChart3, Activity, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Stock } from "@shared/schema";

interface TechnicalPlayModalProps {
  stock: Stock | null;
  isOpen: boolean;
  onClose: () => void;
  onTrade: (stock: Stock) => void;
  canTrade: boolean;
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

export function TechnicalPlayModal({ stock, isOpen, onClose, onTrade, canTrade }: TechnicalPlayModalProps) {
  if (!isOpen || !stock) return null;
  
  const levels = calculateTechnicalLevels(stock);
  const play = getPlayType(stock);
  const isPositive = stock.changePercent >= 0;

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
                  className={isPositive ? "border-emerald-500/30 text-emerald-400" : "border-rose-500/30 text-rose-400"}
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

        <div className="p-4 space-y-4 overflow-y-auto flex-1">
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
                <Activity className="h-4 w-4 text-muted-foreground" />
                <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Relative Volume
                </span>
              </div>
              <p className="text-2xl font-bold font-mono text-foreground">
                {stock.relativeVolume?.toFixed(1) || "N/A"}x
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                vs. average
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
              
              <div className="bg-rose-500/10 border border-rose-500/20 rounded-lg p-3">
                <div className="flex items-center gap-1 mb-1">
                  <Shield className="h-3 w-3 text-rose-400" />
                  <span className="text-xs text-rose-400 font-semibold">Stop Loss</span>
                </div>
                <p className="text-xl font-bold font-mono text-rose-400">${levels.stopLoss}</p>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
                <span className="text-xs text-amber-400 font-semibold">Target 1</span>
                <p className="text-xl font-bold font-mono text-amber-400">${levels.target1}</p>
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
              className={parseFloat(levels.riskReward) >= 2 ? "border-emerald-500/30 text-emerald-400" : parseFloat(levels.riskReward) >= 1.5 ? "border-amber-500/30 text-amber-400" : "border-rose-500/30 text-rose-400"}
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
        </div>

        <div className="border-t border-border/50 p-4 bg-black/20">
          <div className="flex gap-3">
            <Button 
              variant="outline" 
              className="flex-1"
              onClick={onClose}
            >
              Close
            </Button>
            <Button 
              className="flex-1"
              onClick={() => onTrade(stock)}
              disabled={!canTrade}
              data-testid="button-open-trade"
            >
              {canTrade ? "Open Trade" : "Market Closed"}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
