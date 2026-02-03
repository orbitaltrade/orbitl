import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TrendingUp, TrendingDown, ArrowUpDown, Expand, Target, Activity, Pin, BarChart3, ExternalLink, X, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Stock } from "@shared/schema";

interface GeneratedMoonshot {
  symbol: string;
  reasoning: string;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  potentialUpside: string;
  stock: Stock;
}

interface GenerateMoonshotsResponse {
  moonshots: GeneratedMoonshot[];
  generatedAt: string;
  totalAnalyzed: number;
}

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

type SortField = "symbol" | "price" | "change" | "target" | "jump" | "signal";
type SortDirection = "asc" | "desc";

interface TopMoonshotsProps {
  stocks: Stock[];
  onSelect: (stock: Stock) => void;
  isLoading: boolean;
  pinnedSymbols?: string[];
  onPinStock?: (symbol: string) => void;
  onScanTrigger?: () => void;
  isScanning?: boolean;
  scanResults?: GeneratedMoonshot[] | null;
  scanTimestamp?: string | null;
}

function formatTime(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleTimeString('en-US', { 
    hour: 'numeric', 
    minute: '2-digit',
    hour12: true,
    timeZoneName: 'short'
  }).toUpperCase();
}

function getSignalRank(signal: string): number {
  switch (signal) {
    case "BULLISH": return 3;
    case "CAUTIOUS": return 2;
    case "HOLD": return 1;
    case "BEARISH": return 0;
    default: return 1;
  }
}

export function TopMoonshots({ 
  stocks, 
  onSelect, 
  isLoading, 
  pinnedSymbols = [], 
  onPinStock,
  onScanTrigger,
  isScanning = false,
  scanResults = null,
  scanTimestamp = null
}: TopMoonshotsProps) {
  const [sortField, setSortField] = useState<SortField>("change");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [displayCount, setDisplayCount] = useState(5);
  const [expandedDisplayCount, setExpandedDisplayCount] = useState(10);
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedChartSymbol, setSelectedChartSymbol] = useState<string | null>(null);
  
  // Use props if provided, otherwise use internal state
  const generatedMoonshots = scanResults;
  const generatedAt = scanTimestamp;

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
    const projA = getPriceProjection(a);
    const projB = getPriceProjection(b);
    
    switch (sortField) {
      case "symbol":
        return multiplier * (b.symbol || "").localeCompare(a.symbol || "");
      case "price":
        return multiplier * ((b.price || 0) - (a.price || 0));
      case "change":
        return multiplier * ((b.changePercent || 0) - (a.changePercent || 0));
      case "target":
        return multiplier * (projB.target - projA.target);
      case "jump":
        const jumpA = projA.target - (a.price || 0);
        const jumpB = projB.target - (b.price || 0);
        return multiplier * (jumpB - jumpA);
      case "signal":
        return multiplier * (getSignalRank(projB.signal) - getSignalRank(projA.signal));
      default:
        return multiplier * ((b.changePercent || 0) - (a.changePercent || 0));
    }
  });

  const topPerformers = sortedStocks.slice(0, displayCount);
  const hasMore = sortedStocks.length > displayCount;

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Target className="h-4 w-4 text-primary" />
          <span className="text-primary">AI SCANNER</span>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="pt-0">
        {/* No results yet - show placeholder */}
        {!generatedMoonshots && !isScanning && (
          <div className="py-8 text-center">
            <Target className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">
              Click "Scan for Opportunities" above to find trades
            </p>
          </div>
        )}

        {/* Loading/Scanning Animation */}
        {isScanning && (
          <div className="py-8 text-center">
            <div className="relative inline-flex items-center justify-center">
              <div className="absolute w-16 h-16 border-2 border-primary/30 rounded-full animate-ping" />
              <div className="absolute w-12 h-12 border-2 border-primary/50 rounded-full animate-pulse" />
              <Target className="h-8 w-8 text-primary animate-bounce" />
            </div>
            <p className="text-sm font-semibold text-primary mt-4 animate-pulse">
              SCANNING MARKET DATA...
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              AI is analyzing stocks for trade opportunities
            </p>
          </div>
        )}

        {/* Generated Moonshots Display - Table Format */}
        {generatedMoonshots && generatedMoonshots.length > 0 && (
          <div className="space-y-2">
            {/* Timestamp */}
            {generatedAt && (
              <div className="flex items-center justify-between text-xs text-muted-foreground pb-2 border-b border-border">
                <span>Generated {formatTime(generatedAt)}</span>
                {onScanTrigger && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onScanTrigger}
                    data-testid="button-rescan-stocks"
                  >
                    <Sparkles className="h-3 w-3 mr-1" />
                    Rescan
                  </Button>
                )}
              </div>
            )}
            
            {/* AI Scan Results - Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted-foreground uppercase tracking-wider border-b border-border">
                    <th className="py-2 px-2">Rank</th>
                    <th className="py-2 px-2">Symbol</th>
                    <th className="py-2 px-2 text-right">Price</th>
                    <th className="py-2 px-2 text-right">Upside</th>
                    <th className="py-2 px-2 text-center">Confidence</th>
                    <th className="py-2 px-2 text-center">Chart</th>
                    <th className="py-2 px-2 text-center">View</th>
                  </tr>
                </thead>
                <tbody>
                  {generatedMoonshots.map((moonshot, index) => {
                    const isPositive = (moonshot.stock.changePercent || 0) >= 0;
                    return (
                      <tr
                        key={`${moonshot.symbol}-${index}`}
                        className="border-b border-border/50 hover:bg-muted/10 transition-colors"
                        data-testid={`ai-scan-result-${moonshot.symbol}`}
                      >
                        <td className="py-3 px-2">
                          <span className={`inline-flex items-center justify-center w-6 h-6 rounded text-xs font-bold ${
                            index === 0 ? "bg-primary/20 text-primary border border-primary" : "text-muted-foreground"
                          }`}>
                            #{index + 1}
                          </span>
                        </td>
                        <td className="py-3 px-2">
                          <div className="flex flex-col">
                            <span className="font-bold text-foreground">{moonshot.symbol}</span>
                            <span className="text-xs text-muted-foreground truncate max-w-[120px]">
                              {moonshot.stock.name}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-right font-mono text-foreground">
                          ${(moonshot.stock.price || 0).toFixed(2)}
                        </td>
                        <td className="py-3 px-2 text-right">
                          <span className="font-bold text-primary">+{moonshot.potentialUpside}</span>
                        </td>
                        <td className="py-3 px-2 text-center">
                          <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                            moonshot.confidence === "HIGH" ? "bg-green-500/20 text-green-400" :
                            moonshot.confidence === "MEDIUM" ? "bg-primary/20 text-primary" :
                            "bg-muted text-muted-foreground"
                          }`}>
                            {moonshot.confidence}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-center">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedChartSymbol(
                                selectedChartSymbol === moonshot.symbol ? null : moonshot.symbol
                              );
                              setIsExpanded(true);
                            }}
                            data-testid={`chart-ai-${moonshot.symbol}`}
                          >
                            <BarChart3 className="h-4 w-4" />
                          </Button>
                        </td>
                        <td className="py-3 px-2 text-center">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => onSelect(moonshot.stock)}
                            data-testid={`view-ai-${moonshot.symbol}`}
                          >
                            <Activity className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Fallback: Show regular list if no AI generation */}
        {!generatedMoonshots && !isScanning && isLoading && (
          <div className="space-y-1 mt-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between py-2 px-2 rounded-md" style={{ opacity: 1 - i * 0.12 }}>
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded shimmer" />
                  <div className="flex flex-col gap-1">
                    <div className="h-4 w-14 rounded shimmer" />
                    <div className="h-3 w-20 rounded shimmer" />
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-4 w-16 rounded shimmer" />
                  <div className="h-5 w-14 rounded shimmer" />
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      {/* Expanded Table Modal */}
      <Dialog open={isExpanded} onOpenChange={(open) => {
        setIsExpanded(open);
        if (!open) setSelectedChartSymbol(null);
      }}>
        <DialogContent className="max-w-4xl max-h-[85vh] overflow-hidden flex flex-col bg-background/95 backdrop-blur-xl border-primary/30">
          <DialogHeader className="border-b border-primary/20 pb-3">
            <DialogTitle className="flex items-center gap-2 text-primary">
              <Target className="h-5 w-5" />
              AI SCANNER | ANALYSIS
            </DialogTitle>
          </DialogHeader>
          
          {/* TradingView Chart Section */}
          {selectedChartSymbol && (
            <div className="rounded-lg border border-primary/30 bg-black overflow-hidden mb-3" data-testid="moonshots-tradingview-widget">
              <div className="p-2 border-b border-primary/20 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-primary" />
                  <span className="text-sm font-semibold text-primary">LIVE CHART: {selectedChartSymbol}</span>
                </div>
                <div className="flex items-center gap-2">
                  <a 
                    href={`https://www.tradingview.com/chart/?symbol=${selectedChartSymbol}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    data-testid="moonshots-tradingview-link"
                  >
                    <Button size="sm" variant="ghost" className="h-7 text-xs">
                      <ExternalLink className="h-3 w-3 mr-1" />
                      Open TradingView
                    </Button>
                  </a>
                  <Button 
                    size="icon" 
                    variant="ghost" 
                    className="h-6 w-6" 
                    onClick={() => setSelectedChartSymbol(null)}
                    data-testid="moonshots-close-chart"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              </div>
              <iframe
                src={`https://s.tradingview.com/widgetembed/?symbol=${selectedChartSymbol}&interval=D&hidesidetoolbar=1&symboledit=0&saveimage=0&toolbarbg=000000&studies=[]&theme=dark&style=1&timezone=America/New_York&withdateranges=0&hidevolume=0&width=100%25&height=280&colorTheme=dark`}
                title={`${selectedChartSymbol} TradingView Chart`}
                className="w-full"
                style={{ height: "280px", border: "none" }}
                data-testid="moonshots-tradingview-iframe"
              />
            </div>
          )}

          <div className="flex-1 overflow-auto max-h-[45vh]">
            <div className="overflow-x-auto pb-2" style={{ scrollbarWidth: 'thin', scrollbarColor: 'hsl(var(--primary) / 0.3) transparent' }}>
            <table className="w-full text-sm min-w-[600px]">
              <thead className="sticky top-0 bg-background border-b border-primary/20">
                <tr className="text-left text-xs text-muted-foreground uppercase tracking-wide">
                  <th className="py-3 px-2 whitespace-nowrap">#</th>
                  <th 
                    className="py-3 px-2 whitespace-nowrap cursor-pointer hover:text-primary transition-colors"
                    onClick={() => handleSort("symbol")}
                  >
                    <div className="flex items-center gap-1">
                      Symbol
                      {sortField === "symbol" && <ArrowUpDown className="h-3 w-3 text-primary" />}
                    </div>
                  </th>
                  <th 
                    className="py-3 px-2 text-right whitespace-nowrap cursor-pointer hover:text-primary transition-colors"
                    onClick={() => handleSort("price")}
                  >
                    <div className="flex items-center justify-end gap-1">
                      Price
                      {sortField === "price" && <ArrowUpDown className="h-3 w-3 text-primary" />}
                    </div>
                  </th>
                  <th 
                    className="py-3 px-2 text-right whitespace-nowrap cursor-pointer hover:text-primary transition-colors"
                    onClick={() => handleSort("change")}
                  >
                    <div className="flex items-center justify-end gap-1">
                      Change
                      {sortField === "change" && <ArrowUpDown className="h-3 w-3 text-primary" />}
                    </div>
                  </th>
                  <th 
                    className="py-3 px-2 text-right whitespace-nowrap cursor-pointer hover:text-primary transition-colors"
                    onClick={() => handleSort("target")}
                  >
                    <div className="flex items-center justify-end gap-1">
                      Price Target
                      {sortField === "target" && <ArrowUpDown className="h-3 w-3 text-primary" />}
                    </div>
                  </th>
                  <th 
                    className="py-3 px-2 text-right whitespace-nowrap cursor-pointer hover:text-primary transition-colors"
                    onClick={() => handleSort("jump")}
                  >
                    <div className="flex items-center justify-end gap-1">
                      Est. Jump
                      {sortField === "jump" && <ArrowUpDown className="h-3 w-3 text-primary" />}
                    </div>
                  </th>
                  <th 
                    className="py-3 px-2 text-center whitespace-nowrap cursor-pointer hover:text-primary transition-colors"
                    onClick={() => handleSort("signal")}
                  >
                    <div className="flex items-center justify-center gap-1">
                      Signal
                      {sortField === "signal" && <ArrowUpDown className="h-3 w-3 text-primary" />}
                    </div>
                  </th>
                  <th className="py-3 px-2 text-center whitespace-nowrap">Chart</th>
                  {onPinStock && (
                    <th className="py-3 px-2 text-center whitespace-nowrap">Pin</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {/* Show stocks up to expandedDisplayCount */}
                {sortedStocks.slice(0, expandedDisplayCount).map((stock, index) => {
                  const projection = getPriceProjection(stock);
                  const isPositive = (stock.changePercent || 0) >= 0;
                  
                  return (
                    <tr 
                      key={`${stock.symbol}-${index}`}
                      onClick={() => {
                        setIsExpanded(false);
                        onSelect(stock);
                      }}
                      className="border-b border-muted/20 hover:bg-muted/10 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-2 text-muted-foreground">{index + 1}</td>
                      <td className="py-3 px-2">
                        <div className="flex flex-col">
                          <span className="font-bold text-primary">{stock.symbol}</span>
                          <span className="text-xs text-muted-foreground truncate max-w-[120px]">{stock.name}</span>
                        </div>
                      </td>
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
                      <td className="py-3 px-2 text-center">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedChartSymbol(
                              selectedChartSymbol === stock.symbol ? null : stock.symbol
                            );
                          }}
                          className={selectedChartSymbol === stock.symbol ? "text-primary" : ""}
                          data-testid={`chart-moonshot-${stock.symbol}`}
                        >
                          <BarChart3 className={`h-4 w-4 ${selectedChartSymbol === stock.symbol ? "fill-primary" : ""}`} />
                        </Button>
                      </td>
                      {onPinStock && (
                        <td className="py-3 px-2 text-center">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              onPinStock(stock.symbol);
                            }}
                            disabled={pinnedSymbols.includes(stock.symbol)}
                            className={pinnedSymbols.includes(stock.symbol) ? "text-primary" : ""}
                            data-testid={`pin-moonshot-${stock.symbol}`}
                          >
                            <Pin className={`h-4 w-4 ${pinnedSymbols.includes(stock.symbol) ? "fill-primary" : ""}`} />
                          </Button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </div>
          
          {/* Show More or View All Stocks link */}
          <div className="py-3 text-center border-t border-muted/20">
            {sortedStocks.length > expandedDisplayCount ? (
              <button
                onClick={() => setExpandedDisplayCount(prev => prev + 10)}
                className="text-sm font-bold text-primary hover:text-primary/80 transition-colors"
                data-testid="button-show-more-expanded"
              >
                SHOW MORE ({sortedStocks.length - expandedDisplayCount} remaining)
              </button>
            ) : (
              <a
                href="https://elite.finviz.com/screener.ashx"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-bold text-primary hover:text-primary/80 transition-colors"
                data-testid="link-view-all-stocks"
              >
                CLICK TO VIEW ALL STOCKS
              </a>
            )}
          </div>
          
          {/* Close button */}
          <button
            onClick={() => {
              setIsExpanded(false);
              setExpandedDisplayCount(10);
            }}
            className="w-full py-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors border-t border-muted/20"
            data-testid="button-minimize-moonshots"
          >
            Close
          </button>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
