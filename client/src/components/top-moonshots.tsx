import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Rocket, TrendingUp, TrendingDown, ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Stock } from "@shared/schema";

type SortField = "change" | "price";
type SortDirection = "asc" | "desc";

interface TopMoonshotsProps {
  stocks: Stock[];
  onSelect: (stock: Stock) => void;
  isLoading: boolean;
}

export function TopMoonshots({ stocks, onSelect, isLoading }: TopMoonshotsProps) {
  const [sortField, setSortField] = useState<SortField>("change");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [displayCount, setDisplayCount] = useState(10);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "desc" ? "asc" : "desc");
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  const sortedStocks = [...stocks].sort((a, b) => {
    const multiplier = sortDirection === "desc" ? 1 : -1;
    if (sortField === "change") {
      return multiplier * ((b.changePercent || 0) - (a.changePercent || 0));
    } else {
      return multiplier * ((b.price || 0) - (a.price || 0));
    }
  });

  const topPerformers = sortedStocks.slice(0, displayCount);
  const hasMore = sortedStocks.length > displayCount;

  return (
    <Card className="bg-card/50 border-primary/20">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Rocket className="h-4 w-4 text-primary" />
            <span className="text-primary">TOP MOONSHOTS</span>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleSort("price")}
              className={`h-6 px-2 text-[10px] ${sortField === "price" ? "text-primary" : "text-muted-foreground"}`}
              data-testid="sort-moonshots-price"
            >
              Price
              {sortField === "price" && (
                <ArrowUpDown className="h-3 w-3 ml-1" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleSort("change")}
              className={`h-6 px-2 text-[10px] ${sortField === "change" ? "text-primary" : "text-muted-foreground"}`}
              data-testid="sort-moonshots-change"
            >
              Change
              {sortField === "change" && (
                <ArrowUpDown className="h-3 w-3 ml-1" />
              )}
            </Button>
          </div>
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
                <div className="flex items-center gap-3">
                  <span className="text-sm font-mono text-muted-foreground">
                    ${(stock.price || 0).toFixed(2)}
                  </span>
                  <div className="flex items-center gap-1 min-w-[70px] justify-end">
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
                </div>
              </button>
            ))}
            {hasMore && (
              <button
                onClick={() => setDisplayCount(prev => prev + 10)}
                className="w-full py-2 mt-2 text-xs font-medium text-primary hover:text-primary/80 transition-colors border-t border-primary/10"
                data-testid="button-load-more-moonshots"
              >
                LOAD MORE
              </button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
