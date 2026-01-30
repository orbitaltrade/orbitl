import { useState, useMemo } from "react";
import { Rocket, TrendingUp, TrendingDown, AlertCircle, BarChart3, Maximize2, Target, DoorOpen, ShieldAlert, ExternalLink, ZoomIn, X } from "lucide-react";
import chartPatternsImg from "@assets/n95tn2h9mlh71_1769713721350.webp";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Stock } from "@shared/schema";

interface TradeModalProps {
  stock: Stock | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (stockId: string, type: "long" | "short", shares: number) => void;
  isPending?: boolean;
  balance?: number;
}

function calculateTradeLevels(price: number, changePercent: number) {
  const volatilityFactor = Math.abs(changePercent) / 100;
  const baseRange = Math.max(0.02, volatilityFactor);
  
  const entry = price;
  const stopLoss = price * (1 - baseRange * 1.5);
  const exit = price * (1 + baseRange * 2);
  const target = price * (1 + baseRange * 3);
  const riskReward = ((exit - entry) / (entry - stopLoss)).toFixed(1);
  
  return { entry, stopLoss, exit, target, riskReward };
}

export function TradeModal({ stock, isOpen, onClose, onSubmit, isPending, balance }: TradeModalProps) {
  const [shares, setShares] = useState("100");
  const [positionType, setPositionType] = useState<"long" | "short">("long");
  const [isChartExpanded, setIsChartExpanded] = useState(false);

  const levels = useMemo(() => {
    if (!stock) return null;
    return calculateTradeLevels(stock.price, stock.changePercent);
  }, [stock?.price, stock?.changePercent]);

  if (!stock) return null;

  const shareCount = parseInt(shares) || 0;
  const totalValue = shareCount * stock.price;
  const isPositive = stock.changePercent >= 0;
  const hasInsufficientBalance = balance !== undefined && totalValue > balance;
  const chartUrl = `https://finviz.com/chart.ashx?t=${stock.symbol}&ty=c&ta=1&p=d&s=l`;
  const finvizUrl = `https://finviz.com/quote.ashx?t=${stock.symbol}`;
  const tradingViewUrl = `https://www.tradingview.com/chart/?symbol=${stock.symbol}`;

  const handleSubmit = () => {
    if (shareCount > 0 && !hasInsufficientBalance) {
      onSubmit(stock.id, positionType, shareCount);
      setShares("100");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg border-border bg-card max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/20 border border-primary/30">
              <Rocket className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-xl">Trade Setup</DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Review levels and open a position
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="flex items-center justify-between rounded-lg border border-border bg-black/20 p-4">
            <div>
              <h4 className="text-lg font-bold text-foreground" data-testid="trade-symbol">{stock.symbol}</h4>
              <p className="text-sm text-muted-foreground">{stock.name}</p>
            </div>
            <div className="text-right">
              <p className="text-lg font-mono font-bold text-foreground" data-testid="trade-price">
                ${stock.price.toFixed(2)}
              </p>
              <div className="flex items-center justify-end gap-1">
                {isPositive ? (
                  <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5 text-rose-400" />
                )}
                <span className={`font-mono text-sm ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {isPositive ? '+' : ''}{stock.changePercent.toFixed(2)}%
                </span>
              </div>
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
              data-testid="trade-chart-container"
            >
              <img 
                src={chartUrl}
                alt={`${stock.symbol} chart`}
                className="w-full h-auto"
                style={{ filter: 'invert(1) hue-rotate(180deg)', backgroundColor: '#000' }}
                data-testid="trade-chart"
              />
              <div className="absolute inset-0 bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <ZoomIn className="h-8 w-8 text-primary" />
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <a href={finvizUrl} target="_blank" rel="noopener noreferrer" className="flex-1" data-testid="trade-link-finviz">
              <Button variant="outline" className="w-full" size="sm">
                <ExternalLink className="h-3.5 w-3.5 mr-2" />
                Finviz
              </Button>
            </a>
            <a href={tradingViewUrl} target="_blank" rel="noopener noreferrer" className="flex-1" data-testid="trade-link-tradingview">
              <Button variant="outline" className="w-full" size="sm">
                <ExternalLink className="h-3.5 w-3.5 mr-2" />
                TradingView
              </Button>
            </a>
          </div>

          {isChartExpanded && (
            <div 
              className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4"
              onClick={() => setIsChartExpanded(false)}
              data-testid="trade-expanded-chart-overlay"
            >
              <Button
                size="icon"
                variant="outline"
                className="absolute top-4 right-4"
                onClick={() => setIsChartExpanded(false)}
                data-testid="button-close-trade-expanded-chart"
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
                  data-testid="trade-expanded-chart"
                />
              </div>
            </div>
          )}

          {levels && (
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-3">
              <h4 className="text-sm font-semibold text-primary flex items-center gap-2">
                <Target className="h-4 w-4" />
                Trade Levels
              </h4>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <DoorOpen className="h-3 w-3" />
                    Entry
                  </span>
                  <span className="font-mono text-foreground" data-testid="level-entry">
                    ${levels.entry.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Target className="h-3 w-3 text-emerald-400" />
                    Exit
                  </span>
                  <span className="font-mono text-emerald-400" data-testid="level-exit">
                    ${levels.exit.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <ShieldAlert className="h-3 w-3 text-rose-400" />
                    Stop Loss
                  </span>
                  <span className="font-mono text-rose-400" data-testid="level-stoploss">
                    ${levels.stopLoss.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Target className="h-3 w-3 text-primary" />
                    Target
                  </span>
                  <span className="font-mono text-primary" data-testid="level-target">
                    ${levels.target.toFixed(2)}
                  </span>
                </div>
              </div>
              <div className="pt-2 border-t border-primary/20 text-xs">
                <span className="text-muted-foreground">Risk/Reward Ratio: </span>
                <span className="font-mono text-primary font-semibold" data-testid="level-rr">
                  1:{levels.riskReward}
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Button
              variant={positionType === "long" ? "default" : "outline"}
              onClick={() => setPositionType("long")}
              className={positionType === "long" ? "toggle-elevate toggle-elevated" : ""}
              data-testid="position-type-long"
            >
              <TrendingUp className="h-4 w-4 mr-2" />
              Long
            </Button>
            <Button
              variant={positionType === "short" ? "default" : "outline"}
              onClick={() => setPositionType("short")}
              className={positionType === "short" ? "toggle-elevate toggle-elevated" : ""}
              data-testid="position-type-short"
            >
              <TrendingDown className="h-4 w-4 mr-2" />
              Short
            </Button>
          </div>

          <div className="text-xs text-muted-foreground bg-black/20 rounded-md p-2">
            {positionType === "long" 
              ? "Long: Profit when the price goes up"
              : "Short: Profit when the price goes down"
            }
          </div>

          <div className="space-y-2">
            <Label htmlFor="shares" className="text-sm font-medium text-foreground">
              Number of Shares
            </Label>
            <Input
              id="shares"
              type="number"
              value={shares}
              onChange={(e) => setShares(e.target.value)}
              min="1"
              className="font-mono"
              data-testid="input-shares"
            />
          </div>

          <div className={`rounded-lg border p-4 ${hasInsufficientBalance ? 'border-rose-500/50 bg-rose-500/10' : 'border-primary/30 bg-primary/5'}`}>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Position Cost</span>
              <span className={`text-lg font-mono font-bold ${hasInsufficientBalance ? 'text-rose-400' : 'text-primary'}`}>
                ${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            {balance !== undefined && (
              <div className="flex items-center justify-between mt-1">
                <span className="text-xs text-muted-foreground">Available Balance</span>
                <span className="text-xs font-mono text-muted-foreground">
                  ${balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            )}
            {hasInsufficientBalance && (
              <p className="text-xs text-rose-400 mt-2">Insufficient balance for this position</p>
            )}
          </div>

          <div className="flex items-start gap-2 rounded-md bg-muted/50 px-3 py-2">
            <AlertCircle className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
            <p className="text-xs text-muted-foreground">
              This is a simulated position. Your balance is deducted when opening and returned with P&L when closing.
            </p>
          </div>

          <details className="group" data-testid="chart-patterns-section">
            <summary className="flex items-center gap-2 text-xs text-primary/70 hover:text-primary transition-colors cursor-pointer list-none">
              <BarChart3 className="h-3 w-3" />
              Chart Pattern Cheat Sheet
            </summary>
            <div className="mt-3 space-y-2">
              <a
                href={chartPatternsImg}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs text-primary/70 hover:text-primary transition-colors"
                data-testid="link-fullsize-patterns"
              >
                <Maximize2 className="h-3 w-3" />
                Open Full Size
              </a>
              <a
                href={chartPatternsImg}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-lg overflow-hidden border border-border hover:border-primary/50 transition-colors cursor-pointer"
              >
                <img 
                  src={chartPatternsImg} 
                  alt="Chart Patterns Cheat Sheet" 
                  className="w-full h-auto"
                  data-testid="img-chart-patterns"
                />
              </a>
            </div>
          </details>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} data-testid="button-cancel-trade">
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={shareCount <= 0 || isPending || hasInsufficientBalance}
            data-testid="button-submit-trade"
          >
            {isPending ? "Opening..." : `Open ${positionType === "long" ? "Long" : "Short"} Position`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
