import { useState, useMemo, useCallback } from "react";
import { Zap, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import type { Stock, MarketPhase } from "@shared/schema";

interface ApexPicksProps {
  onSelect?: (stock: Stock) => void;
  marketPhase?: MarketPhase;
}

function calculateApexScore(stock: Stock): number {
  const changeComponent = Math.min(Math.abs(stock.changePercent), 100) * 0.3;
  const volumeComponent = Math.min(stock.relativeVolume || 0, 10) * 3;
  const fundamentalRank = deriveFundamentalRank(stock);
  const fundamentalComponent = fundamentalRank * 4;
  return Math.min(Math.round(changeComponent + volumeComponent + fundamentalComponent), 100);
}

function deriveFundamentalRank(stock: Stock): number {
  let rank = 5;
  if (stock.relativeVolume >= 5) rank += 2;
  else if (stock.relativeVolume >= 2) rank += 1;
  if (stock.changePercent >= 20) rank += 2;
  else if (stock.changePercent >= 5) rank += 1;
  if (stock.volume >= 1000000) rank += 1;
  return Math.min(rank, 10);
}

function getMissionLabel(stock: Stock): string {
  if (stock.price < 5) return "Atmospheric Re-entry";
  if (stock.price < 10) return "Low Orbit Launch";
  if (stock.price < 50) return "Lunar Landing";
  return "Deep Space";
}

function ApexCard({
  title,
  stock,
  score,
  onClick,
}: {
  title: string;
  stock: Stock;
  score: number;
  onClick?: () => void;
}) {
  const isPositive = stock.changePercent >= 0;

  return (
    <div
      className="relative bg-black border border-primary/30 rounded-lg px-3 py-2.5 cursor-pointer hover:border-primary/60 transition-colors"
      data-testid={`card-apex-${stock.symbol}`}
      onClick={onClick}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent pointer-events-none rounded-lg" />
      <div className="relative z-10">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Zap className="h-3 w-3 text-primary shrink-0" />
            <span
              className="text-[9px] font-bold uppercase tracking-widest text-primary truncate"
              data-testid={`text-apex-title-${stock.symbol}`}
            >
              {title}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <span className="text-[8px] text-gray-500 uppercase">Apex</span>
            <span
              className={`text-lg font-black tabular-nums leading-none ${
                score >= 70
                  ? "text-primary"
                  : score >= 40
                    ? "text-amber-400"
                    : "text-gray-400"
              }`}
              data-testid={`text-apex-score-${stock.symbol}`}
            >
              {score}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 mt-1.5">
          <span
            className="text-base font-black text-white tracking-wide"
            data-testid={`text-apex-symbol-${stock.symbol}`}
          >
            {stock.symbol}
          </span>
          <span
            className="font-mono text-xs font-semibold text-white"
            data-testid={`text-apex-price-${stock.symbol}`}
          >
            ${stock.price.toFixed(2)}
          </span>
          <div className="flex items-center gap-0.5">
            <span
              className={`font-mono text-[11px] font-semibold ${isPositive ? "text-emerald-400" : "text-red-500"}`}
              data-testid={`text-apex-change-${stock.symbol}`}
            >
              {isPositive ? "+" : ""}{stock.changePercent.toFixed(2)}%
            </span>
          </div>
          <span
            className="text-[9px] text-gray-500 ml-auto hidden sm:inline"
            data-testid={`text-apex-mission-${stock.symbol}`}
          >
            {getMissionLabel(stock)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function ApexPicks({ onSelect, marketPhase }: ApexPicksProps) {
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);

  const { data: stocks = [], isFetching, refetch } = useQuery<Stock[]>({
    queryKey: ["/api/stocks", "apex-picks"],
    queryFn: async () => {
      const res = await fetch("/api/stocks");
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      setLastRefreshed(new Date());
      return data;
    },
    refetchInterval: 60000,
    staleTime: 30000,
  });

  const handleRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["/api/stocks", "apex-picks"] });
    refetch();
  }, [refetch]);

  const { subTenPick, plusTenPick } = useMemo(() => {
    if (!stocks || stocks.length === 0) return { subTenPick: null, plusTenPick: null };

    const scored = stocks
      .map((s) => ({ stock: s, score: calculateApexScore(s) }));

    const subTen = scored
      .filter((s) => s.stock.price < 10)
      .sort((a, b) => b.score - a.score);

    const plusTen = scored
      .filter((s) => s.stock.price >= 10)
      .sort((a, b) => b.score - a.score);

    return {
      subTenPick: subTen[0] || null,
      plusTenPick: plusTen[0] || null,
    };
  }, [stocks]);

  const isPreMarket = marketPhase === "fueling";
  const isClosed = marketPhase === "closed";

  if (isClosed) {
    return (
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 ml-4">
          <h2 className="text-sm font-bold text-white uppercase tracking-wide" data-testid="heading-apex-picks">
            Apex Super Picks
          </h2>
        </div>
        <div className="bg-black border border-border rounded-lg px-4 py-3">
          <p className="text-xs text-gray-500" data-testid="text-apex-waiting">
            Market is closed. Super Picks will appear during pre-market and trading hours.
          </p>
        </div>
      </div>
    );
  }

  if (!subTenPick && !plusTenPick) return null;

  const timeAgo = lastRefreshed
    ? formatTimeAgo(lastRefreshed)
    : null;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2 ml-4 flex-wrap">
        <h2
          className="text-sm font-bold text-white uppercase tracking-wide"
          data-testid="heading-apex-picks"
        >
          Apex Super Picks
        </h2>
        {isPreMarket && (
          <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-primary/15 text-primary" data-testid="text-apex-premarket">
            Pre-Market
          </span>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={handleRefresh}
          disabled={isFetching}
          className="text-gray-500"
          data-testid="button-refresh-apex"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
        </Button>
        {timeAgo && (
          <span className="text-[10px] text-gray-600 ml-auto mr-1" data-testid="text-apex-last-updated">
            Updated {timeAgo}
          </span>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {subTenPick && (
          <ApexCard
            title="Sub-$10 Super Pick"
            stock={subTenPick.stock}
            score={subTenPick.score}
            onClick={() => onSelect?.(subTenPick.stock)}
          />
        )}
        {plusTenPick && (
          <ApexCard
            title="Elite $10+ Super Pick"
            stock={plusTenPick.stock}
            score={plusTenPick.score}
            onClick={() => onSelect?.(plusTenPick.stock)}
          />
        )}
      </div>
    </div>
  );
}

function formatTimeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 10) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  return `${Math.floor(minutes / 60)}h ago`;
}
