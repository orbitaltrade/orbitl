import { useState, useEffect } from "react";
import { FileText, TrendingUp, TrendingDown, Trophy, Target, Wallet, RotateCcw, Clock, Maximize2, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { SimulatedTrade } from "@shared/schema";

interface Portfolio {
  id: string;
  balance: number;
  initialBalance: number;
  bustAt: string | null;
}

interface MissionReportProps {
  trades: SimulatedTrade[];
  portfolio: Portfolio | null;
  isVisible: boolean;
  onResetPortfolio?: () => void;
  isResetting?: boolean;
}

function formatCountdown(ms: number): string {
  if (ms <= 0) return "00:00:00";
  const hours = Math.floor(ms / (1000 * 60 * 60));
  const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((ms % (1000 * 60)) / 1000);
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

function getNextMarketOpen(): Date {
  const now = new Date();
  const etFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  
  const parts = etFormatter.formatToParts(now);
  const getPart = (type: string) => parts.find(p => p.type === type)?.value || '0';
  
  const etYear = parseInt(getPart('year'));
  const etMonth = parseInt(getPart('month')) - 1;
  const etDay = parseInt(getPart('day'));
  const etHour = parseInt(getPart('hour'));
  const etMinute = parseInt(getPart('minute'));
  const etDayOfWeek = new Date(etYear, etMonth, etDay).getDay();
  
  let daysToAdd = 0;
  const marketOpenHour = 9;
  const marketOpenMinute = 30;
  const marketCloseHour = 16;
  
  const isBeforeOpen = etHour < marketOpenHour || (etHour === marketOpenHour && etMinute < marketOpenMinute);
  const isAfterClose = etHour >= marketCloseHour;
  const isWeekend = etDayOfWeek === 0 || etDayOfWeek === 6;
  const isMarketOpen = !isWeekend && !isBeforeOpen && !isAfterClose;
  
  if (isMarketOpen) {
    return now;
  }
  
  if (isWeekend) {
    daysToAdd = etDayOfWeek === 0 ? 1 : 2;
  } else if (isAfterClose) {
    daysToAdd = etDayOfWeek === 5 ? 3 : 1;
  }
  
  const nextOpen = new Date(etYear, etMonth, etDay + daysToAdd, marketOpenHour, marketOpenMinute, 0, 0);
  const etOffset = new Date().toLocaleString('en-US', { timeZone: 'America/New_York' });
  const localOffset = new Date().toLocaleString('en-US');
  const diff = new Date(localOffset).getTime() - new Date(etOffset).getTime();
  
  return new Date(nextOpen.getTime() + diff);
}

export function MissionReport({ trades, portfolio, isVisible, onResetPortfolio, isResetting }: MissionReportProps) {
  const [countdown, setCountdown] = useState<string | null>(null);
  const [canReset, setCanReset] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const [marketCountdown, setMarketCountdown] = useState<string | null>(null);
  const [isMarketOpen, setIsMarketOpen] = useState(false);

  useEffect(() => {
    const updateMarketCountdown = () => {
      const nextOpen = getNextMarketOpen();
      const now = new Date();
      const diff = nextOpen.getTime() - now.getTime();
      
      if (diff <= 0) {
        setIsMarketOpen(true);
        setMarketCountdown(null);
      } else {
        setIsMarketOpen(false);
        setMarketCountdown(formatCountdown(diff));
      }
    };

    updateMarketCountdown();
    const interval = setInterval(updateMarketCountdown, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!portfolio?.bustAt) {
      setCountdown(null);
      setCanReset(true);
      return;
    }

    const bustTime = new Date(portfolio.bustAt).getTime();
    const resetTime = bustTime + 24 * 60 * 60 * 1000;

    const updateCountdown = () => {
      const now = Date.now();
      const remaining = resetTime - now;
      
      if (remaining <= 0) {
        setCountdown(null);
        setCanReset(true);
      } else {
        setCountdown(formatCountdown(remaining));
        setCanReset(false);
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [portfolio?.bustAt]);

  if (!isVisible) return null;

  const totalPnl = trades.reduce((sum, t) => sum + t.pnl, 0);
  const winningTrades = trades.filter(t => t.pnl > 0).length;
  const losingTrades = trades.filter(t => t.pnl < 0).length;
  const winRate = trades.length > 0 ? (winningTrades / trades.length) * 100 : 0;
  const isBust = portfolio && portfolio.balance <= 0;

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
            {onResetPortfolio && canReset && (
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
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setIsExpanded(true)}
              className="text-muted-foreground hover:text-foreground"
              data-testid="expand-mission-report-btn"
            >
              <Maximize2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {isBust && countdown && (
          <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 p-4">
            <div className="flex items-center gap-3">
              <Clock className="h-6 w-6 text-rose-400" />
              <div>
                <p className="text-xs text-rose-400 uppercase tracking-wider font-semibold">Mission Failed - Cooldown Active</p>
                <p className="font-mono text-2xl font-bold text-rose-400" data-testid="reset-countdown">
                  {countdown}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Until you can reset your portfolio
                </p>
              </div>
            </div>
          </div>
        )}

        {portfolio && (
          <div className={`rounded-lg p-4 ${isBust ? 'bg-rose-500/10 border border-rose-500/30' : 'bg-primary/10 border border-primary/30'}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Wallet className={`h-6 w-6 ${isBust ? 'text-rose-400' : 'text-primary'}`} />
                <div>
                  <p className="text-xs text-muted-foreground">Portfolio Balance</p>
                  <p className={`font-mono text-2xl font-bold ${isBust ? 'text-rose-400' : 'text-foreground'}`} data-testid="portfolio-balance">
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

        {!isMarketOpen && marketCountdown && (
          <div className="rounded-lg bg-primary/10 border border-primary/30 p-4">
            <div className="flex items-center gap-3">
              <Clock className="h-6 w-6 text-primary" />
              <div>
                <p className="text-xs text-primary uppercase tracking-wider font-semibold">Next Market Open</p>
                <p className="font-mono text-2xl font-bold text-primary" data-testid="market-countdown">
                  {marketCountdown}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Until 9:30 AM ET
                </p>
              </div>
            </div>
          </div>
        )}

        {isMarketOpen && (
          <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-4">
            <div className="flex items-center gap-3">
              <TrendingUp className="h-6 w-6 text-emerald-400" />
              <div>
                <p className="text-xs text-emerald-400 uppercase tracking-wider font-semibold">Market Status</p>
                <p className="font-mono text-lg font-bold text-emerald-400">
                  Markets Open
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      <Dialog open={isExpanded} onOpenChange={setIsExpanded}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              <span className="text-primary">Mission Report</span>
              <Badge variant="outline" className="border-primary/30 text-primary ml-2">
                {trades.length} Trades
              </Badge>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {isBust && countdown && (
              <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 p-4">
                <div className="flex items-center gap-3">
                  <Clock className="h-6 w-6 text-rose-400" />
                  <div>
                    <p className="text-xs text-rose-400 uppercase tracking-wider font-semibold">Mission Failed - Cooldown Active</p>
                    <p className="font-mono text-2xl font-bold text-rose-400">
                      {countdown}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Until you can reset your portfolio
                    </p>
                  </div>
                </div>
              </div>
            )}

            {portfolio && (
              <div className={`rounded-lg p-6 ${isBust ? 'bg-rose-500/10 border border-rose-500/30' : 'bg-primary/10 border border-primary/30'}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Wallet className={`h-8 w-8 ${isBust ? 'text-rose-400' : 'text-primary'}`} />
                    <div>
                      <p className="text-sm text-muted-foreground">Portfolio Balance</p>
                      <p className={`font-mono text-3xl font-bold ${isBust ? 'text-rose-400' : 'text-foreground'}`}>
                        ${portfolio.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Starting Balance</p>
                    <p className="font-mono text-lg text-muted-foreground">
                      ${portfolio.initialBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-6">
              <div className="rounded-lg bg-black/20 border border-border/30 p-6 text-center">
                <Trophy className={`h-8 w-8 mx-auto mb-3 ${totalPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`} />
                <p className="text-sm text-muted-foreground mb-2">Total P&L</p>
                <p className={`font-mono text-2xl font-bold ${totalPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {totalPnl >= 0 ? '+' : ''}${totalPnl.toFixed(2)}
                </p>
              </div>
              
              <div className="rounded-lg bg-black/20 border border-border/30 p-6 text-center">
                <Target className="h-8 w-8 mx-auto mb-3 text-primary" />
                <p className="text-sm text-muted-foreground mb-2">Win Rate</p>
                <p className="font-mono text-2xl font-bold text-foreground">{winRate.toFixed(0)}%</p>
              </div>

              <div className="rounded-lg bg-black/20 border border-border/30 p-6 text-center">
                <div className="flex justify-center gap-3 mb-3">
                  <TrendingUp className="h-8 w-8 text-emerald-400" />
                  <TrendingDown className="h-8 w-8 text-rose-400" />
                </div>
                <p className="text-sm text-muted-foreground mb-2">W / L</p>
                <p className="font-mono text-2xl font-bold text-foreground">
                  <span className="text-emerald-400">{winningTrades}</span>
                  {" / "}
                  <span className="text-rose-400">{losingTrades}</span>
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Trade History
              </h4>
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {trades.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">No trades yet. Start trading to see your history here.</p>
                ) : (
                  trades.map((trade) => {
                    const isProfit = trade.pnl >= 0;

                    return (
                      <div
                        key={trade.id}
                        className="flex items-center justify-between rounded-md bg-black/20 border border-border/20 p-4"
                      >
                        <div className="flex items-center gap-4">
                          <Badge 
                            variant="outline" 
                            className={`border-0 ${trade.type === 'buy' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}
                          >
                            {trade.type.toUpperCase()}
                          </Badge>
                          <div>
                            <span className="font-semibold text-foreground text-lg">{trade.stock.symbol}</span>
                            <span className="text-sm text-muted-foreground ml-3">
                              {trade.shares} shares @ ${trade.entryPrice.toFixed(2)}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          {isProfit ? (
                            <TrendingUp className="h-5 w-5 text-emerald-400" />
                          ) : (
                            <TrendingDown className="h-5 w-5 text-rose-400" />
                          )}
                          <span className={`font-mono text-lg font-semibold ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {isProfit ? '+' : ''}${trade.pnl.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {onResetPortfolio && canReset && (
              <div className="pt-4 border-t border-border/30">
                <Button
                  variant="outline"
                  onClick={() => {
                    onResetPortfolio();
                    setIsExpanded(false);
                  }}
                  disabled={isResetting}
                  className="w-full"
                  data-testid="modal-reset-portfolio-btn"
                >
                  <RotateCcw className={`h-4 w-4 mr-2 ${isResetting ? 'animate-spin' : ''}`} />
                  Reset Portfolio to $10,000
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
