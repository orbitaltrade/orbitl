import { useMemo } from "react";
import { TrendingUp, TrendingDown, Zap } from "lucide-react";
import type { Stock } from "@shared/schema";

interface ApexPicksProps {
  stocks: Stock[];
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
}: {
  title: string;
  stock: Stock;
  score: number;
}) {
  const isPositive = stock.changePercent >= 0;

  return (
    <div
      className="relative bg-black border border-primary/30 rounded-lg p-4 overflow-hidden"
      data-testid={`card-apex-${stock.symbol}`}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent pointer-events-none" />
      <div className="relative z-10">
        <div className="flex items-center gap-1.5 mb-3">
          <Zap className="h-3.5 w-3.5 text-primary" />
          <span
            className="text-[10px] font-bold uppercase tracking-widest text-primary"
            data-testid={`text-apex-title-${stock.symbol}`}
          >
            {title}
          </span>
        </div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3
              className="text-xl font-black text-white tracking-wide"
              data-testid={`text-apex-symbol-${stock.symbol}`}
            >
              {stock.symbol}
            </h3>
            <p className="text-[11px] text-gray-500 truncate">{stock.name}</p>
            <div className="flex items-center gap-2 mt-2">
              <span
                className="font-mono text-sm font-semibold text-white"
                data-testid={`text-apex-price-${stock.symbol}`}
              >
                ${stock.price.toFixed(2)}
              </span>
              <div className="flex items-center gap-0.5">
                {isPositive ? (
                  <TrendingUp className="h-3 w-3 text-emerald-400" />
                ) : (
                  <TrendingDown className="h-3 w-3 text-red-500" />
                )}
                <span
                  className={`font-mono text-xs font-semibold ${isPositive ? "text-emerald-400" : "text-red-500"}`}
                  data-testid={`text-apex-change-${stock.symbol}`}
                >
                  {isPositive ? "+" : ""}{stock.changePercent.toFixed(2)}%
                </span>
              </div>
            </div>
            <p className="text-[10px] text-gray-500 mt-1.5">
              Mission:{" "}
              <span
                className="text-gray-400"
                data-testid={`text-apex-mission-${stock.symbol}`}
              >
                {getMissionLabel(stock)}
              </span>
            </p>
          </div>
          <div className="flex flex-col items-center shrink-0">
            <span className="text-[9px] text-gray-500 uppercase tracking-wide mb-0.5">
              Apex
            </span>
            <span
              className={`text-2xl font-black tabular-nums ${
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
      </div>
    </div>
  );
}

export function ApexPicks({ stocks }: ApexPicksProps) {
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

  if (!subTenPick && !plusTenPick) return null;

  return (
    <div className="space-y-1.5">
      <h2
        className="text-sm font-bold text-white uppercase tracking-wide ml-4"
        data-testid="heading-apex-picks"
      >
        Apex Super Picks
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {subTenPick && (
          <ApexCard
            title="Sub-$10 Super Pick"
            stock={subTenPick.stock}
            score={subTenPick.score}
          />
        )}
        {plusTenPick && (
          <ApexCard
            title="Elite $10+ Super Pick"
            stock={plusTenPick.stock}
            score={plusTenPick.score}
          />
        )}
      </div>
    </div>
  );
}
