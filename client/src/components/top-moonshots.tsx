import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Rocket, TrendingUp, TrendingDown, ArrowUpDown, Expand, Target, Activity, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Stock } from "@shared/schema";

// Simple price projection based on momentum
function getPriceProjection(stock: Stock): { target: number; confidence: string; signal: string } {
  const momentum = stock.changePercent || 0;
  const volatility = Math.abs(momentum);
  
  let multiplier = 1;
  let confidence = "Low";
  let signal = "HOLD";
  
  if (momentum > 5) {
    multiplier = 1 + (momentum * 0.3) / 100;
    confidence = volatility > 10 ? "Medium" : "High";
    signal = "BULLISH";
  } else if (momentum > 2) {
    multiplier = 1 + (momentum * 0.2) / 100;
    confidence = "Medium";
    signal = "BULLISH";
  } else if (momentum < -5) {
    multiplier = 1 + (momentum * 0.2) / 100;
    confidence = "Low";
    signal = "BEARISH";
  } else if (momentum < -2) {
    multiplier = 1 + (momentum * 0.15) / 100;
    confidence = "Medium";
    signal = "CAUTIOUS";
  }
  
  return {
    target: stock.price * multiplier,
    confidence,
    signal
  };
}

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
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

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
    <Card className="bg-card/75 border-primary/20">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between">
          <button 
            onClick={() => setIsMinimized(!isMinimized)}
            className="flex items-center gap-2 text-sm font-semibold hover:opacity-80 transition-opacity"
            data-testid="button-toggle-moonshots"
          >
            <Rocket className="h-4 w-4 text-primary" />
            <span className="text-primary">TOP MOONSHOTS</span>
            {isMinimized ? (
              <ChevronDown className="h-3 w-3 text-primary" />
            ) : (
              <ChevronUp className="h-3 w-3 text-primary" />
            )}
          </button>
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
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsExpanded(true)}
              className="h-6 w-6 text-muted-foreground hover:text-primary"
              aria-label="Expand moonshots table"
              data-testid="button-expand-moonshots"
            >
              <Expand className="h-3 w-3" />
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      
      {!isMinimized && (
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
          <div className="text-center py-6">
            <p className="text-sm font-semibold text-primary">MARKET DATA UNAVAILABLE</p>
            <p className="text-xs text-muted-foreground mt-1">Real-time data will appear when market opens</p>
          </div>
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
        
        {/* Small yellow minimize line - only show when more than 10 loaded */}
        {displayCount > 10 && (
          <button
            onClick={() => setDisplayCount(10)}
            className="w-full mt-3 flex justify-center"
            data-testid="button-collapse-list"
          >
            <div className="w-12 h-1 bg-primary rounded-full hover:bg-primary/80 transition-colors" />
          </button>
        )}
      </CardContent>
      )}

      {/* Expanded Table Modal */}
      <Dialog open={isExpanded} onOpenChange={setIsExpanded}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-primary">
              <Rocket className="h-5 w-5" />
              TOP MOONSHOTS - Full Analysis
            </DialogTitle>
          </DialogHeader>
          
          <div className="flex-1 overflow-auto">
            <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-primary/30 scrollbar-track-transparent">
            <table className="w-full text-sm min-w-[800px]">
              <thead className="sticky top-0 bg-background border-b border-primary/20">
                <tr className="text-left text-xs text-muted-foreground uppercase tracking-wide">
                  <th className="py-3 px-2 whitespace-nowrap">#</th>
                  <th className="py-3 px-2 whitespace-nowrap">Symbol</th>
                  <th className="py-3 px-2 whitespace-nowrap">Name</th>
                  <th className="py-3 px-2 text-right whitespace-nowrap">Price</th>
                  <th className="py-3 px-2 text-right whitespace-nowrap">Change</th>
                  <th className="py-3 px-2 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <Target className="h-3 w-3 text-primary" />
                      Price Target
                    </div>
                  </th>
                  <th className="py-3 px-2 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <TrendingUp className="h-3 w-3 text-primary" />
                      Est. Jump
                    </div>
                  </th>
                  <th className="py-3 px-2 text-center whitespace-nowrap">
                    <div className="flex items-center justify-center gap-1">
                      <Activity className="h-3 w-3 text-primary" />
                      Signal
                    </div>
                  </th>
                  <th className="py-3 px-2 text-right whitespace-nowrap">Volume</th>
                  <th className="py-3 px-2 text-right whitespace-nowrap">Rel Vol</th>
                  <th className="py-3 px-2 text-right whitespace-nowrap">Mkt Cap</th>
                </tr>
              </thead>
              <tbody>
                {/* Show ALL sorted stocks in expanded view */}
                {[...stocks].sort((a, b) => {
                  const multiplier = sortDirection === "desc" ? 1 : -1;
                  if (sortField === "change") {
                    return multiplier * ((b.changePercent || 0) - (a.changePercent || 0));
                  } else {
                    return multiplier * ((b.price || 0) - (a.price || 0));
                  }
                }).map((stock, index) => {
                  const projection = getPriceProjection(stock);
                  const isPositive = (stock.changePercent || 0) >= 0;
                  
                  return (
                    <tr 
                      key={stock.id}
                      onClick={() => {
                        setIsExpanded(false);
                        onSelect(stock);
                      }}
                      className="border-b border-muted/20 hover:bg-muted/10 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-2 text-muted-foreground">{index + 1}</td>
                      <td className="py-3 px-2 font-bold text-primary">{stock.symbol}</td>
                      <td className="py-3 px-2 text-muted-foreground truncate max-w-[150px]">{stock.name}</td>
                      <td className="py-3 px-2 text-right font-mono">${(stock.price || 0).toFixed(2)}</td>
                      <td className={`py-3 px-2 text-right font-medium ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
                        <div className="flex items-center justify-end gap-1">
                          {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                          {isPositive ? '+' : ''}{(stock.changePercent || 0).toFixed(2)}%
                        </div>
                      </td>
                      <td className="py-3 px-2 text-right font-mono text-primary whitespace-nowrap">
                        ${projection.target.toFixed(2)}
                      </td>
                      <td className={`py-3 px-2 text-right font-mono whitespace-nowrap ${
                        projection.target - (stock.price || 0) >= 0 ? 'text-green-500' : 'text-red-500'
                      }`}>
                        {projection.target - (stock.price || 0) >= 0 ? '+' : ''}
                        ${(projection.target - (stock.price || 0)).toFixed(2)}
                      </td>
                      <td className="py-3 px-2 text-center whitespace-nowrap">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                          projection.signal === 'BULLISH' ? 'bg-green-500/20 text-green-500' :
                          projection.signal === 'BEARISH' ? 'bg-red-500/20 text-red-500' :
                          projection.signal === 'CAUTIOUS' ? 'bg-orange-500/20 text-orange-500' :
                          'bg-muted text-muted-foreground'
                        }`}>
                          {projection.signal}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right text-muted-foreground whitespace-nowrap">
                        {((stock.volume || 0) / 1000000).toFixed(1)}M
                      </td>
                      <td className="py-3 px-2 text-right text-muted-foreground whitespace-nowrap">
                        {(stock.relativeVolume || 0).toFixed(1)}x
                      </td>
                      <td className="py-3 px-2 text-right text-muted-foreground whitespace-nowrap">
                        {(stock.marketCap || 0) >= 1e12 ? `$${((stock.marketCap || 0) / 1e12).toFixed(1)}T` :
                         (stock.marketCap || 0) >= 1e9 ? `$${((stock.marketCap || 0) / 1e9).toFixed(1)}B` :
                         (stock.marketCap || 0) >= 1e6 ? `$${((stock.marketCap || 0) / 1e6).toFixed(0)}M` : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </div>
          
          {/* Stock count indicator */}
          {stocks.length > 10 && (
            <div className="py-2 text-center">
              <span className="text-xs text-muted-foreground">
                {stocks.length} stocks loaded
              </span>
            </div>
          )}
          
          {/* Minimize button */}
          <button
            onClick={() => setIsExpanded(false)}
            className="w-full py-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
            data-testid="button-minimize-moonshots"
          >
            Close
          </button>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
