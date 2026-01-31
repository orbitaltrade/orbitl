import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Rocket, TrendingUp, TrendingDown } from "lucide-react";
import type { Stock } from "@shared/schema";

interface TopMoonshotsProps {
  stocks: Stock[];
  onSelect: (stock: Stock) => void;
  isLoading: boolean;
}

export function TopMoonshots({ stocks, onSelect, isLoading }: TopMoonshotsProps) {
  const topPerformers = [...stocks]
    .sort((a, b) => (b.changePercent || 0) - (a.changePercent || 0))
    .slice(0, 10);

  return (
    <Card className="bg-card/50 border-amber-500/20">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Rocket className="h-4 w-4 text-amber-500" />
          <span className="text-amber-500">TOP MOONSHOTS</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between py-2 animate-pulse">
                <div className="h-4 w-16 bg-muted rounded"></div>
                <div className="h-4 w-12 bg-muted rounded"></div>
              </div>
            ))}
          </div>
        ) : topPerformers.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-4">
            No stock data available
          </p>
        ) : (
          <div className="space-y-1">
            {topPerformers.map((stock, index) => (
              <button
                key={stock.id}
                onClick={() => onSelect(stock)}
                className="w-full flex items-center justify-between py-2 px-2 rounded-md hover-elevate transition-colors text-left"
                data-testid={`moonshot-item-${stock.symbol}`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground w-4">{index + 1}</span>
                  <span className="font-medium text-sm">{stock.symbol}</span>
                </div>
                <div className="flex items-center gap-1">
                  {(stock.changePercent || 0) >= 0 ? (
                    <TrendingUp className="h-3 w-3 text-green-500" />
                  ) : (
                    <TrendingDown className="h-3 w-3 text-red-500" />
                  )}
                  <span
                    className={`text-sm font-medium ${
                      (stock.changePercent || 0) >= 0 ? "text-green-500" : "text-red-500"
                    }`}
                  >
                    {(stock.changePercent || 0) >= 0 ? "+" : ""}
                    {(stock.changePercent || 0).toFixed(2)}%
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
