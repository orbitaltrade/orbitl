import { useEffect } from "react";
import { X, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Stock } from "@shared/schema";

interface ChartModalProps {
  stock: Stock | null;
  isOpen: boolean;
  onClose: () => void;
}

export function ChartModal({ stock, isOpen, onClose }: ChartModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);
  
  if (!isOpen || !stock) return null;
  
  const isPositive = stock.changePercent >= 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-black/90" 
        onClick={onClose}
      />
      <Card className="relative z-10 w-full max-w-4xl border-border bg-black overflow-hidden">
        <div className="flex items-center justify-between border-b border-border p-4">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-foreground">{stock.symbol}</h2>
                <Badge 
                  variant="outline" 
                  className={isPositive ? "border-emerald-500/30 text-emerald-400" : "border-red-600/30 text-red-500"}
                >
                  {isPositive ? "+" : ""}{stock.changePercent.toFixed(2)}%
                </Badge>
                <span className="text-lg font-mono text-foreground">${stock.price.toFixed(2)}</span>
              </div>
              <p className="text-sm text-muted-foreground">{stock.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a 
              href={`https://www.tradingview.com/chart/?symbol=${stock.symbol}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors px-3 py-1.5 border border-border rounded"
              data-testid="link-tradingview-fullscreen"
            >
              <ExternalLink className="h-3 w-3" />
              Open in TradingView
            </a>
            <Button 
              size="icon" 
              variant="ghost" 
              onClick={onClose}
              data-testid="button-close-chart"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        <div className="w-full">
          <iframe
            src={`https://s.tradingview.com/widgetembed/?frameElementId=tradingview_widget&symbol=${stock.symbol}&interval=D&hidesidetoolbar=0&symboledit=0&saveimage=0&toolbarbg=f1f3f6&studies=[]&theme=dark&style=1&timezone=America%2FNew_York&withdateranges=1&showpopupbutton=0&studies_overrides={}&overrides={}&enabled_features=[]&disabled_features=[]&locale=en&utm_source=&utm_medium=widget&utm_campaign=chart`}
            className="w-full h-[500px]"
            frameBorder="0"
            allowTransparency={true}
            scrolling="no"
            data-testid="tradingview-chart-iframe"
          />
        </div>
      </Card>
    </div>
  );
}
