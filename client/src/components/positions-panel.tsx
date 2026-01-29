import { useState, useEffect } from "react";
import { Crosshair, TrendingUp, TrendingDown, X, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Position, Stock } from "@shared/schema";

function formatHoldDuration(openedAt: string | Date): string {
  const opened = new Date(openedAt).getTime();
  const now = Date.now();
  const diff = now - opened;
  
  if (diff < 0) return "0s";
  
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) {
    return `${days}d ${hours % 24}h`;
  } else if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  } else {
    return `${seconds}s`;
  }
}

interface PositionWithCurrentPrice extends Position {
  currentPrice: number;
  pnl: number;
  pnlPercent: number;
}

interface PositionsPanelProps {
  positions: Position[];
  stocks: Stock[];
  onClosePosition: (id: string) => void;
  isClosing?: string;
}

export function PositionsPanel({ positions, stocks, onClosePosition, isClosing }: PositionsPanelProps) {
  const [, setTick] = useState(0);
  
  // Update every second to refresh hold durations
  useEffect(() => {
    const interval = setInterval(() => {
      setTick(t => t + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const positionsWithPnl: PositionWithCurrentPrice[] = positions.map(pos => {
    const currentStock = stocks.find(s => s.id === pos.stockId);
    const currentPrice = currentStock?.price || pos.entryPrice;
    const pnl = pos.type === "long"
      ? (currentPrice - pos.entryPrice) * pos.shares
      : (pos.entryPrice - currentPrice) * pos.shares;
    const pnlPercent = (pnl / (pos.entryPrice * pos.shares)) * 100;

    return {
      ...pos,
      currentPrice,
      pnl,
      pnlPercent
    };
  });

  const totalUnrealizedPnl = positionsWithPnl.reduce((sum, p) => sum + p.pnl, 0);
  const totalValue = positionsWithPnl.reduce((sum, p) => sum + (p.currentPrice * p.shares), 0);

  if (positions.length === 0) {
    return (
      <Card className="border-border/50 bg-card/50">
        <div className="p-6 text-center">
          <Crosshair className="h-10 w-10 mx-auto text-muted-foreground/30 mb-3" />
          <h4 className="text-sm font-medium text-foreground mb-1">No Open Positions</h4>
          <p className="text-xs text-muted-foreground">
            Open a position from the stock table to start tracking.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="border-border/50 bg-card/50 overflow-hidden">
      <div className="border-b border-border/50 bg-black/20 px-4 py-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Crosshair className="h-4 w-4 text-primary" />
            <span className="text-xs font-semibold uppercase tracking-widest text-primary">
              Open Positions
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">{positions.length} position{positions.length !== 1 ? 's' : ''}</span>
            <Badge 
              variant="outline" 
              className={`border-0 ${totalUnrealizedPnl >= 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}
            >
              {totalUnrealizedPnl >= 0 ? '+' : ''}${totalUnrealizedPnl.toFixed(2)}
            </Badge>
          </div>
        </div>
      </div>

      <ScrollArea className="h-[350px]">
        <div className="p-2 space-y-2">
          {positionsWithPnl.map((position) => {
            const isProfit = position.pnl >= 0;
            const isLong = position.type === "long";

            return (
              <div
                key={position.id}
                className="rounded-md p-3 bg-black/20 border border-border/30"
                data-testid={`position-${position.stock.symbol}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Badge 
                      variant="outline" 
                      className={`border-0 text-xs ${isLong ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}
                    >
                      {isLong ? 'LONG' : 'SHORT'}
                    </Badge>
                    <span className="font-semibold text-foreground">{position.stock.symbol}</span>
                    <span className="text-xs text-muted-foreground">{position.stock.name}</span>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onClosePosition(position.id)}
                    disabled={isClosing === position.id}
                    className="h-7 text-xs text-muted-foreground hover:text-rose-400"
                    data-testid={`close-position-${position.stock.symbol}`}
                  >
                    <X className="h-3 w-3 mr-1" />
                    Close
                  </Button>
                </div>

                <div className="grid grid-cols-4 gap-2 text-xs">
                  <div>
                    <p className="text-muted-foreground">Shares</p>
                    <p className="font-mono font-semibold text-foreground">{position.shares}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Entry</p>
                    <p className="font-mono font-semibold text-foreground">${position.entryPrice.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Current</p>
                    <p className="font-mono font-semibold text-foreground">${position.currentPrice.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">P&L</p>
                    <div className="flex items-center gap-1">
                      {isProfit ? (
                        <TrendingUp className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <TrendingDown className="h-3 w-3 text-rose-400" />
                      )}
                      <span className={`font-mono font-semibold ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {isProfit ? '+' : ''}${position.pnl.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <span className="text-muted-foreground">
                      Value: <span className="font-mono text-foreground">${(position.currentPrice * position.shares).toFixed(2)}</span>
                    </span>
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <span className="font-mono text-foreground" data-testid={`hold-time-${position.stock.symbol}`}>
                        {formatHoldDuration(position.openedAt)}
                      </span>
                    </span>
                  </div>
                  <span className={`font-mono ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {isProfit ? '+' : ''}{position.pnlPercent.toFixed(2)}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>

      <div className="border-t border-border/50 bg-black/20 px-4 py-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Total Position Value</span>
          <span className="font-mono font-semibold text-foreground">${totalValue.toFixed(2)}</span>
        </div>
      </div>
    </Card>
  );
}
