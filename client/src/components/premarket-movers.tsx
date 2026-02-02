import { useState } from "react";
import { TrendingUp, TrendingDown, Sunrise, ChevronDown, ChevronUp, Clock, Pin } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Stock } from "@shared/schema";

interface PreMarketMoversProps {
  stocks: Stock[];
  onSelect: (stock: Stock) => void;
  isLoading?: boolean;
  isPreMarket?: boolean;
  demoMode?: boolean;
  pinnedSymbols?: string[];
  onPinStock?: (symbol: string) => void;
}

// Sample demo data for preview
const DEMO_STOCKS: Stock[] = [
  { id: "demo1", symbol: "NVDA", name: "NVIDIA Corp", price: 195.42, change: 8.75, changePercent: 4.69, volume: 12500000, relativeVolume: 3.2, marketCap: 4800000000000, beta: 1.8, shortFloat: 1.2 },
  { id: "demo2", symbol: "TSLA", name: "Tesla Inc", price: 445.80, change: 15.20, changePercent: 3.53, volume: 18200000, relativeVolume: 2.8, marketCap: 1420000000000, beta: 2.1, shortFloat: 2.5 },
  { id: "demo3", symbol: "AMD", name: "Advanced Micro Devices", price: 248.15, change: 6.35, changePercent: 2.63, volume: 8900000, relativeVolume: 2.1, marketCap: 400000000000, beta: 1.9, shortFloat: 1.8 },
  { id: "demo4", symbol: "PLTR", name: "Palantir Technologies", price: 152.30, change: 3.80, changePercent: 2.56, volume: 15600000, relativeVolume: 1.9, marketCap: 350000000000, beta: 2.4, shortFloat: 3.1 },
  { id: "demo5", symbol: "COIN", name: "Coinbase Global", price: 198.45, change: 4.25, changePercent: 2.19, volume: 7800000, relativeVolume: 2.4, marketCap: 52000000000, beta: 3.2, shortFloat: 4.5 },
  { id: "demo6", symbol: "META", name: "Meta Platforms", price: 698.20, change: -18.50, changePercent: -2.58, volume: 14200000, relativeVolume: 1.7, marketCap: 1780000000000, beta: 1.3, shortFloat: 0.8 },
  { id: "demo7", symbol: "GOOGL", name: "Alphabet Inc", price: 325.40, change: -9.80, changePercent: -2.92, volume: 11500000, relativeVolume: 1.5, marketCap: 4000000000000, beta: 1.1, shortFloat: 0.5 },
  { id: "demo8", symbol: "SHOP", name: "Shopify Inc", price: 118.75, change: -5.65, changePercent: -4.54, volume: 22000000, relativeVolume: 3.8, marketCap: 155000000000, beta: 2.5, shortFloat: 5.2 },
  { id: "demo9", symbol: "SOFI", name: "SoFi Technologies", price: 20.85, change: -1.15, changePercent: -5.22, volume: 28500000, relativeVolume: 2.9, marketCap: 26000000000, beta: 2.8, shortFloat: 8.5 },
  { id: "demo10", symbol: "RIVN", name: "Rivian Automotive", price: 13.20, change: -0.95, changePercent: -6.71, volume: 19800000, relativeVolume: 2.2, marketCap: 16500000000, beta: 3.5, shortFloat: 12.3 },
];

export function PreMarketMovers({ stocks, onSelect, isLoading, isPreMarket = false, demoMode = false, pinnedSymbols = [], onPinStock }: PreMarketMoversProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  
  // Use demo stocks if in demo mode
  const dataToUse = demoMode ? DEMO_STOCKS : stocks;
  const showAsPreMarket = demoMode || isPreMarket;
  
  // Sort by absolute change percentage to show biggest movers
  const sortedStocks = [...dataToUse]
    .filter(s => s.changePercent !== 0)
    .sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent));
  
  // Split into gainers and losers
  const gainers = sortedStocks.filter(s => s.changePercent > 0).slice(0, 5);
  const losers = sortedStocks.filter(s => s.changePercent < 0).slice(0, 5);
  
  const displayGainers = isExpanded ? gainers : gainers.slice(0, 3);
  const displayLosers = isExpanded ? losers : losers.slice(0, 3);

  // Show unavailable state when not pre-market (unless in demo mode)
  if (!showAsPreMarket) {
    return (
      <Card className="border-amber-900/30 bg-gradient-to-b from-amber-950/20 to-background">
        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Sunrise className="h-5 w-5 text-amber-400/50" />
              <h3 className="font-semibold text-amber-400/50 uppercase tracking-wide text-sm">
                PRE-MARKET MOVERS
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
              PRE-MARKET MOVERS
            </h3>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {/* Gainers skeleton */}
            <div className="space-y-2">
              <div className="h-3 w-16 rounded shimmer mb-2" />
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center justify-between py-1.5" style={{ opacity: 1 - i * 0.2 }}>
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-12 rounded shimmer" />
                    <div className="h-3 w-16 rounded shimmer" />
                  </div>
                  <div className="h-4 w-12 rounded shimmer" />
                </div>
              ))}
            </div>
            {/* Losers skeleton */}
            <div className="space-y-2">
              <div className="h-3 w-14 rounded shimmer mb-2" />
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center justify-between py-1.5" style={{ opacity: 1 - i * 0.2 }}>
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-12 rounded shimmer" />
                    <div className="h-3 w-16 rounded shimmer" />
                  </div>
                  <div className="h-4 w-12 rounded shimmer" />
                </div>
              ))}
            </div>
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
              PRE-MARKET MOVERS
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
          <button 
            onClick={() => setIsExpanded(true)}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer"
            data-testid="button-expand-premarketmovers-header"
          >
            <Sunrise className="h-5 w-5 text-amber-400" />
            <h3 className="font-semibold text-amber-400 uppercase tracking-wide text-sm">
              PRE-MARKET MOVERS
            </h3>
          </button>
          <Badge variant="outline" className="text-[10px] border-amber-800/50 text-amber-400/80">
            {demoMode ? "DEMO PREVIEW" : "EXTENDED HOURS"}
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
                <div
                  key={stock.symbol}
                  className="w-full flex items-center justify-between p-2 rounded-md bg-green-950/20 border border-green-900/30 hover-elevate transition-all"
                >
                  <button
                    onClick={() => onSelect(stock)}
                    className="flex-1 flex items-center justify-between"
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
                  {onPinStock && (
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPinStock(stock.symbol);
                      }}
                      disabled={pinnedSymbols.includes(stock.symbol)}
                      className={`ml-2 h-7 w-7 ${pinnedSymbols.includes(stock.symbol) ? "text-primary" : ""}`}
                      data-testid={`pin-premarket-${stock.symbol}`}
                    >
                      <Pin className={`h-3.5 w-3.5 ${pinnedSymbols.includes(stock.symbol) ? "fill-primary" : ""}`} />
                    </Button>
                  )}
                </div>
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
                <div
                  key={stock.symbol}
                  className="w-full flex items-center justify-between p-2 rounded-md bg-red-950/20 border border-red-900/30 hover-elevate transition-all"
                >
                  <button
                    onClick={() => onSelect(stock)}
                    className="flex-1 flex items-center justify-between"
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
                  {onPinStock && (
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPinStock(stock.symbol);
                      }}
                      disabled={pinnedSymbols.includes(stock.symbol)}
                      className={`ml-2 h-7 w-7 ${pinnedSymbols.includes(stock.symbol) ? "text-primary" : ""}`}
                      data-testid={`pin-premarket-loser-${stock.symbol}`}
                    >
                      <Pin className={`h-3.5 w-3.5 ${pinnedSymbols.includes(stock.symbol) ? "fill-primary" : ""}`} />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Expand/Collapse or View All link */}
        {(gainers.length > 3 || losers.length > 3) && (
          <>
            {!isExpanded ? (
              <button
                onClick={() => setIsExpanded(true)}
                className="w-full mt-3 flex items-center justify-center gap-1 py-2 text-xs text-amber-400/80 hover:text-amber-400 transition-colors"
                data-testid="button-expand-premarket"
              >
                <ChevronDown className="h-3.5 w-3.5" />
                Show More
              </button>
            ) : (
              <a
                href="https://elite.finviz.com/screener.ashx"
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full mt-3 py-2 text-center text-sm font-bold text-primary hover:text-primary/80 transition-colors"
                data-testid="link-view-all-stocks-premarket"
              >
                CLICK TO VIEW ALL STOCKS
              </a>
            )}
          </>
        )}
      </div>
    </Card>
  );
}
