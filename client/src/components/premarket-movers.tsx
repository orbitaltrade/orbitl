import { useState } from "react";
import { TrendingUp, TrendingDown, Sunrise, ChevronDown, ChevronUp, Clock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Stock } from "@shared/schema";

interface PreMarketMoversProps {
  stocks: Stock[];
  onSelect: (stock: Stock) => void;
  isLoading?: boolean;
  isPreMarket?: boolean;
}

export function PreMarketMovers({ stocks, onSelect, isLoading, isPreMarket = false }: PreMarketMoversProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  
  // Sort by absolute change percentage to show biggest movers
  const sortedStocks = [...stocks]
    .filter(s => s.changePercent !== 0)
    .sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent));
  
  // Split into gainers and losers
  const gainers = sortedStocks.filter(s => s.changePercent > 0).slice(0, 5);
  const losers = sortedStocks.filter(s => s.changePercent < 0).slice(0, 5);
  
  const displayGainers = isExpanded ? gainers : gainers.slice(0, 3);
  const displayLosers = isExpanded ? losers : losers.slice(0, 3);

  // Show unavailable state when not pre-market
  if (!isPreMarket) {
    return (
      <Card className="border-amber-900/30 bg-gradient-to-b from-amber-950/20 to-background">
        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Sunrise className="h-5 w-5 text-amber-400/50" />
              <h3 className="font-semibold text-amber-400/50 uppercase tracking-wide text-sm">
                Pre-Market Movers
              </h3>
            </div>
            <Badge variant="outline" className="text-[10px] border-amber-800/30 text-amber-400/50">
              4:00 - 9:30 AM ET
            </Badge>
          </div>
          
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Clock className="h-10 w-10 text-amber-400/30 mb-3" />
            <p className="text-sm font-semibold text-amber-400/70 uppercase tracking-wide mb-1">
              Only Available During Pre-Market
            </p>
            <p className="text-xs text-muted-foreground">
              Check back between 4:00 AM - 9:30 AM ET
            </p>
          </div>
        </div>
      </Card>
    );
  }
  
  if (isLoading) {
    return (
      <Card className="border-amber-900/30 bg-gradient-to-b from-amber-950/20 to-background">
        <div className="p-4">
          <div className="flex items-center gap-2 mb-4">
            <Sunrise className="h-5 w-5 text-amber-400" />
            <h3 className="font-semibold text-amber-400 uppercase tracking-wide text-sm">
              Pre-Market Movers
            </h3>
          </div>
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 rounded shimmer" />
            ))}
          </div>
        </div>
      </Card>
    );
  }
  
  if (stocks.length === 0) {
    return (
      <Card className="border-amber-900/30 bg-gradient-to-b from-amber-950/20 to-background">
        <div className="p-4">
          <div className="flex items-center gap-2 mb-4">
            <Sunrise className="h-5 w-5 text-amber-400" />
            <h3 className="font-semibold text-amber-400 uppercase tracking-wide text-sm">
              Pre-Market Movers
            </h3>
          </div>
          <p className="text-sm text-muted-foreground text-center py-4">
            Pre-market data loading...
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="border-amber-900/30 bg-gradient-to-b from-amber-950/20 to-background">
      <div className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Sunrise className="h-5 w-5 text-amber-400" />
            <h3 className="font-semibold text-amber-400 uppercase tracking-wide text-sm">
              Pre-Market Movers
            </h3>
          </div>
          <Badge variant="outline" className="text-[10px] border-amber-800/50 text-amber-400/80">
            EXTENDED HOURS
          </Badge>
        </div>
        
        {/* Gainers Section */}
        {gainers.length > 0 && (
          <div className="mb-4">
            <div className="flex items-center gap-1.5 mb-2">
              <TrendingUp className="h-3.5 w-3.5 text-green-500" />
              <span className="text-xs font-medium text-green-500 uppercase tracking-wide">Gainers</span>
            </div>
            <div className="space-y-1.5">
              {displayGainers.map((stock, index) => (
                <button
                  key={stock.symbol}
                  onClick={() => onSelect(stock)}
                  className="w-full flex items-center justify-between p-2 rounded-md bg-green-950/20 border border-green-900/30 hover-elevate transition-all"
                  data-testid={`premarket-gainer-${stock.symbol}`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-green-500/60 w-4">
                      #{index + 1}
                    </span>
                    <span className="font-semibold text-sm text-foreground">{stock.symbol}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">${stock.price.toFixed(2)}</span>
                    <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-xs">
                      +{stock.changePercent.toFixed(2)}%
                    </Badge>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
        
        {/* Losers Section */}
        {losers.length > 0 && (
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <TrendingDown className="h-3.5 w-3.5 text-red-500" />
              <span className="text-xs font-medium text-red-500 uppercase tracking-wide">Losers</span>
            </div>
            <div className="space-y-1.5">
              {displayLosers.map((stock, index) => (
                <button
                  key={stock.symbol}
                  onClick={() => onSelect(stock)}
                  className="w-full flex items-center justify-between p-2 rounded-md bg-red-950/20 border border-red-900/30 hover-elevate transition-all"
                  data-testid={`premarket-loser-${stock.symbol}`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-red-500/60 w-4">
                      #{index + 1}
                    </span>
                    <span className="font-semibold text-sm text-foreground">{stock.symbol}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">${stock.price.toFixed(2)}</span>
                    <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-xs">
                      {stock.changePercent.toFixed(2)}%
                    </Badge>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
        
        {/* Expand/Collapse Button */}
        {(gainers.length > 3 || losers.length > 3) && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="w-full mt-3 flex items-center justify-center gap-1 py-2 text-xs text-amber-400/80 hover:text-amber-400 transition-colors"
            data-testid="button-expand-premarket"
          >
            {isExpanded ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                Show Less
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                Show More
              </>
            )}
          </button>
        )}
      </div>
    </Card>
  );
}
