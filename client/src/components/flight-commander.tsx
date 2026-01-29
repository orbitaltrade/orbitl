import { Terminal, TrendingUp, TrendingDown, Minus, AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { AiInsight } from "@shared/schema";

interface FlightCommanderProps {
  insight: AiInsight | null;
  isLoading?: boolean;
  noMissionsAvailable?: boolean;
  selectedPackName?: string;
}

export function FlightCommander({ insight, isLoading, noMissionsAvailable, selectedPackName }: FlightCommanderProps) {
  const sentimentConfig = {
    bullish: {
      icon: TrendingUp,
      color: "text-emerald-400",
      label: "BULLISH"
    },
    bearish: {
      icon: TrendingDown,
      color: "text-rose-400",
      label: "BEARISH"
    },
    neutral: {
      icon: Minus,
      color: "text-slate-400",
      label: "NEUTRAL"
    }
  };

  const config = insight ? sentimentConfig[insight.sentiment] : sentimentConfig.neutral;
  const SentimentIcon = config.icon;

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-card via-card to-primary/5 overflow-hidden">
      <div className="border-b border-border/50 bg-black/20 px-4 py-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-primary" />
            <span className="font-mono text-xs font-semibold uppercase tracking-widest text-primary">
              Flight Commander
            </span>
          </div>
          {insight && (
            <div className="flex items-center gap-1.5">
              <SentimentIcon className={`h-3.5 w-3.5 ${config.color}`} />
              <span className={`font-mono text-xs ${config.color}`}>{config.label}</span>
            </div>
          )}
        </div>
      </div>

      <div className="p-4">
        {isLoading ? (
          <div className="space-y-2">
            <div className="h-4 w-3/4 rounded shimmer" />
            <div className="h-4 w-1/2 rounded shimmer" />
          </div>
        ) : noMissionsAvailable ? (
          <div className="space-y-3">
            <div className="flex items-start gap-2">
              <span className="font-mono text-xs text-muted-foreground">{">"}</span>
              <div className="flex-1">
                <p className="font-mono text-sm leading-relaxed text-foreground">
                  <span className="text-primary">Captain's Update:</span>{" "}
                  <span className="text-slate-400">
                    No available missions for {selectedPackName || "this pack"} at this time. 
                    Market conditions don't currently meet our criteria. Stand by for new opportunities.
                  </span>
                </p>
              </div>
            </div>
          </div>
        ) : insight ? (
          <div className="space-y-3">
            <div className="flex items-start gap-2">
              <span className="font-mono text-xs text-muted-foreground">{">"}</span>
              <div className="flex-1">
                <p className="font-mono text-sm leading-relaxed text-foreground">
                  <span className="text-primary">Captain's Update:</span>{" "}
                  The primary target is{" "}
                  <span className="font-semibold text-amber-400">{insight.stockSymbol}</span>.{" "}
                  {insight.message}
                </p>
              </div>
            </div>

            {insight.warning && (
              <div className="flex items-start gap-2 rounded-md bg-amber-500/10 border border-amber-500/20 px-3 py-2">
                <AlertTriangle className="h-4 w-4 text-amber-400 mt-0.5 flex-shrink-0" />
                <p className="font-mono text-xs text-amber-300/90">{insight.warning}</p>
              </div>
            )}
          </div>
        ) : (
          <p className="font-mono text-sm text-muted-foreground terminal-cursor">
            Awaiting market data...
          </p>
        )}
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
    </Card>
  );
}
