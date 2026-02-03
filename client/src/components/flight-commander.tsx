import { Terminal, TrendingUp, TrendingDown, Minus, AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { AiInsight } from "@shared/schema";

interface FlightCommanderProps {
  insight: AiInsight | null;
  isLoading?: boolean;
  noMissionsAvailable?: boolean;
  selectedPackName?: string;
  selectedPackDescription?: string;
  isAiScannerMode?: boolean;
  aiScannerReady?: boolean;
}

export function FlightCommander({ insight, isLoading, noMissionsAvailable, selectedPackName, selectedPackDescription, isAiScannerMode, aiScannerReady }: FlightCommanderProps) {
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

  // Helper to get the content text
  const getContentText = () => {
    if (isLoading) return null;
    if (isAiScannerMode && !aiScannerReady) {
      return "Click \"Scan for Opportunities\" to analyze the market.";
    }
    if (noMissionsAvailable) {
      return `No missions for ${selectedPackName || "this pack"}. Stand by for new opportunities.`;
    }
    if (insight) {
      return null; // Will render separately with symbol highlight
    }
    return "Awaiting market data...";
  };

  const contentText = getContentText();

  return (
    <Card className="border-border bg-black overflow-hidden">
      <div className="px-2 sm:px-4 py-2 sm:py-3 space-y-2">
        {/* Mission Brief - Top line with mission description */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <span className="text-sm font-bold uppercase text-primary">Mission Brief</span>
            <Terminal className="h-4 w-4 text-primary" />
            {isLoading ? (
              <div className="h-4 w-48 rounded shimmer" />
            ) : selectedPackDescription ? (
              <span className="text-sm text-white">{selectedPackDescription}</span>
            ) : (
              <span className="text-sm text-muted-foreground">Select a mission above</span>
            )}
          </div>
        </div>

        {/* Mission Detail - Stock pick and explanation */}
        {(insight || isLoading || noMissionsAvailable || (!selectedPackName && !isAiScannerMode)) && (
          <div className="flex items-start justify-between gap-4 border-t border-border/50 pt-2">
            <div className="flex items-center gap-2 flex-1 min-w-0 flex-wrap">
              <span className="text-xs font-bold uppercase text-primary">Mission Detail</span>
              {isLoading ? (
                <div className="h-4 w-64 rounded shimmer" />
              ) : noMissionsAvailable ? (
                <span className="text-sm text-muted-foreground">No stocks match this mission criteria. Try another mission.</span>
              ) : insight ? (
                <>
                  <span className="text-sm text-white">Target:</span>
                  <span className="text-sm font-semibold text-primary">{insight.stockSymbol}</span>
                  <span className="text-sm text-white">— {insight.message}</span>
                </>
              ) : isAiScannerMode && !aiScannerReady ? (
                <span className="text-sm text-muted-foreground">Click "Scan for Opportunities" to analyze the market.</span>
              ) : (
                <span className="text-sm text-muted-foreground">Awaiting market data...</span>
              )}
            </div>
            {insight && (
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <SentimentIcon className={`h-3.5 w-3.5 ${config.color}`} />
                <span className={`text-xs font-medium ${config.color}`}>{config.label}</span>
              </div>
            )}
          </div>
        )}

        {insight?.warning && (
          <div className="flex items-start gap-2 rounded-md bg-slate-800 border border-primary/30 px-3 py-2">
            <AlertTriangle className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
            <p className="font-mono text-xs text-primary/90">{insight.warning}</p>
          </div>
        )}
      </div>
    </Card>
  );
}
