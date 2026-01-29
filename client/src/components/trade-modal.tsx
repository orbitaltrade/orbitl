import { useState } from "react";
import { Rocket, TrendingUp, TrendingDown, AlertCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Stock } from "@shared/schema";

interface TradeModalProps {
  stock: Stock | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (stockId: string, type: "buy" | "sell", shares: number) => void;
  isPending?: boolean;
}

export function TradeModal({ stock, isOpen, onClose, onSubmit, isPending }: TradeModalProps) {
  const [shares, setShares] = useState("100");
  const [tradeType, setTradeType] = useState<"buy" | "sell">("buy");

  if (!stock) return null;

  const shareCount = parseInt(shares) || 0;
  const totalValue = shareCount * stock.price;
  const isPositive = stock.changePercent >= 0;

  const handleSubmit = () => {
    if (shareCount > 0) {
      onSubmit(stock.id, tradeType, shareCount);
      setShares("100");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md border-border bg-card">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/20 border border-primary/30">
              <Rocket className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-xl">Simulate Trade</DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Practice trading with simulated funds
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="flex items-center justify-between rounded-lg border border-border bg-black/20 p-4">
            <div>
              <h4 className="text-lg font-bold text-foreground">${stock.symbol}</h4>
              <p className="text-sm text-muted-foreground">{stock.name}</p>
            </div>
            <div className="text-right">
              <p className="text-lg font-mono font-bold text-foreground">
                ${stock.price.toFixed(2)}
              </p>
              <div className="flex items-center justify-end gap-1">
                {isPositive ? (
                  <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5 text-rose-400" />
                )}
                <span className={`font-mono text-sm ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {isPositive ? '+' : ''}{stock.changePercent.toFixed(2)}%
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Button
              variant={tradeType === "buy" ? "default" : "outline"}
              onClick={() => setTradeType("buy")}
              className={tradeType === "buy" ? "toggle-elevate toggle-elevated" : ""}
              data-testid="trade-type-buy"
            >
              <TrendingUp className="h-4 w-4 mr-2" />
              Buy
            </Button>
            <Button
              variant={tradeType === "sell" ? "default" : "outline"}
              onClick={() => setTradeType("sell")}
              className={tradeType === "sell" ? "toggle-elevate toggle-elevated" : ""}
              data-testid="trade-type-sell"
            >
              <TrendingDown className="h-4 w-4 mr-2" />
              Sell
            </Button>
          </div>

          <div className="space-y-2">
            <Label htmlFor="shares" className="text-sm font-medium text-foreground">
              Number of Shares
            </Label>
            <Input
              id="shares"
              type="number"
              value={shares}
              onChange={(e) => setShares(e.target.value)}
              min="1"
              className="font-mono"
              data-testid="input-shares"
            />
          </div>

          <div className="rounded-lg border border-primary/30 bg-primary/5 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Estimated Value</span>
              <span className="text-lg font-mono font-bold text-primary">
                ${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-md bg-muted/50 px-3 py-2">
            <AlertCircle className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
            <p className="text-xs text-muted-foreground">
              This is a simulated trade for educational purposes only. No real money is involved.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} data-testid="button-cancel-trade">
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={shareCount <= 0 || isPending}
            data-testid="button-submit-trade"
          >
            {isPending ? "Processing..." : `${tradeType === "buy" ? "Buy" : "Sell"} ${shareCount} Shares`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
