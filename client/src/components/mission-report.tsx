import { FileText, TrendingUp, TrendingDown, Trophy, Target, Wallet, RotateCcw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { SimulatedTrade } from "@shared/schema";

interface Portfolio {
  id: string;
  balance: number;
  initialBalance: number;
}

interface MissionReportProps {
  trades: SimulatedTrade[];
  portfolio: Portfolio | null;
  isVisible: boolean;
  onResetPortfolio?: () => void;
  isResetting?: boolean;
}

export function MissionReport({ trades, portfolio, isVisible, onResetPortfolio, isResetting }: MissionReportProps) {
  if (!isVisible) return null;

  const totalPnl = trades.reduce((sum, t) => sum + t.pnl, 0);
  const winningTrades = trades.filter(t => t.pnl > 0).length;
  const losingTrades = trades.filter(t => t.pnl < 0).length;
  const winRate = trades.length > 0 ? (winningTrades / trades.length) * 100 : 0;

  return (
    <Card className="border-primary/30 bg-gradient-to-br from-card via-card to-primary/5 overflow-hidden">
      <div className="border-b border-border/50 bg-black/20 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            <span className="text-sm font-semibold uppercase tracking-widest text-primary">
              Mission Report
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="border-primary/30 text-primary">
              {trades.length} Trades
            </Badge>
            {onResetPortfolio && (
              <Button
                size="sm"
                variant="ghost"
                onClick={onResetPortfolio}
                disabled={isResetting}
                className="text-muted-foreground hover:text-foreground"
                data-testid="reset-portfolio-btn"
              >
                <RotateCcw className={`h-4 w-4 ${isResetting ? 'animate-spin' : ''}`} />
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {portfolio && (
          <div className="rounded-lg bg-primary/10 border border-primary/30 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Wallet className="h-6 w-6 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">Portfolio Balance</p>
                  <p className="font-mono text-2xl font-bold text-foreground" data-testid="portfolio-balance">
                    ${portfolio.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Starting Balance</p>
                <p className="font-mono text-sm text-muted-foreground">
                  ${portfolio.initialBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-lg bg-black/20 border border-border/30 p-4 text-center">
            <Trophy className={`h-6 w-6 mx-auto mb-2 ${totalPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`} />
            <p className="text-xs text-muted-foreground mb-1">Total P&L</p>
            <p className={`font-mono text-lg font-bold ${totalPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {totalPnl >= 0 ? '+' : ''}${totalPnl.toFixed(2)}
            </p>
          </div>
          
          <div className="rounded-lg bg-black/20 border border-border/30 p-4 text-center">
            <Target className="h-6 w-6 mx-auto mb-2 text-primary" />
            <p className="text-xs text-muted-foreground mb-1">Win Rate</p>
            <p className="font-mono text-lg font-bold text-foreground">{winRate.toFixed(0)}%</p>
          </div>

          <div className="rounded-lg bg-black/20 border border-border/30 p-4 text-center">
            <div className="flex justify-center gap-2 mb-2">
              <TrendingUp className="h-6 w-6 text-emerald-400" />
              <TrendingDown className="h-6 w-6 text-rose-400" />
            </div>
            <p className="text-xs text-muted-foreground mb-1">W / L</p>
            <p className="font-mono text-lg font-bold text-foreground">
              <span className="text-emerald-400">{winningTrades}</span>
              {" / "}
              <span className="text-rose-400">{losingTrades}</span>
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Trade History
          </h4>
          <div className="space-y-2 max-h-[200px] overflow-y-auto">
            {trades.map((trade) => {
              const isProfit = trade.pnl >= 0;

              return (
                <div
                  key={trade.id}
                  className="flex items-center justify-between rounded-md bg-black/20 border border-border/20 p-3"
                  data-testid={`trade-history-${trade.id}`}
                >
                  <div className="flex items-center gap-3">
                    <Badge 
                      variant="outline" 
                      className={`border-0 ${trade.type === 'buy' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}
                    >
                      {trade.type.toUpperCase()}
                    </Badge>
                    <div>
                      <span className="font-semibold text-foreground">{trade.stock.symbol}</span>
                      <span className="text-xs text-muted-foreground ml-2">
                        {trade.shares} shares @ ${trade.entryPrice.toFixed(2)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isProfit ? (
                      <TrendingUp className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <TrendingDown className="h-4 w-4 text-rose-400" />
                    )}
                    <span className={`font-mono font-semibold ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {isProfit ? '+' : ''}${trade.pnl.toFixed(2)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Card>
  );
}
