import { Terminal, TrendingUp, TrendingDown, Minus, AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { AiInsight } from "@shared/schema";

interface FlightCommanderProps {
  insight: AiInsight | null;
  isLoading?: boolean;
  noMissionsAvailable?: boolean;
  selectedPackName?: string;
  isAiScannerMode?: boolean;
  aiScannerReady?: boolean;
}

export function FlightCommander({ insight, isLoading, noMissionsAvailable, selectedPackName, isAiScannerMode, aiScannerReady }: FlightCommanderProps) {
  const sentimentConfig = {
    bullish: {
      icon: TrendingUp,
      color: "text-emerald-400",
      label: "BULLISH"
    },
    bearish: {
      icon: TrendingDown,
      color: "text-red-500",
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
    <Card className="border-border bg-card overflow-hidden">
      <div className="px-4 py-3">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold uppercase text-primary">
              Flight Commander
            </span>
          </div>
          {insight && (
            <div className="flex items-center gap-1.5">
              <SentimentIcon className={`h-3.5 w-3.5 ${config.color}`} />
              <span className={`text-xs font-medium ${config.color}`}>{config.label}</span>
            </div>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2">
              <div className="h-3 w-3 rounded shimmer mt-1" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-full rounded shimmer" />
                <div className="h-4 w-5/6 rounded shimmer" />
                <div className="h-4 w-3/4 rounded shimmer" />
              </div>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <div className="h-6 w-20 rounded shimmer" />
              <div className="h-4 w-32 rounded shimmer" />
            </div>
          </div>
        ) : isAiScannerMode && !aiScannerReady ? (
          <div className="space-y-3">
            <div className="flex items-start gap-2">
              <span className="font-mono text-xs text-muted-foreground">{">"}</span>
              <div className="flex-1">
                <p className="font-mono text-sm leading-relaxed text-foreground">
                  <span className="text-primary">AI Scanner Ready:</span>{" "}
                  <span className="text-slate-400">
                    Click "Scan for Opportunities" to analyze the market and find high-potential trades.
                  </span>
                </p>
              </div>
            </div>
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
                  <span className="font-semibold text-primary">{insight.stockSymbol}</span>.{" "}
                  {insight.message}
                </p>
              </div>
            </div>

            {insight.warning && (
              <div className="flex items-start gap-2 rounded-md bg-white/5 border border-primary/20 px-3 py-2">
                <AlertTriangle className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                <p className="font-mono text-xs text-primary/90">{insight.warning}</p>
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
