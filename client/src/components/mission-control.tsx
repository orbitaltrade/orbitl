import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { X, Plus, Target, TrendingUp, TrendingDown, Zap, AlertTriangle, Clock, Rocket } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Stock } from "@shared/schema";

interface MissionControlProps {
  stocks: Stock[];
  pinnedSymbols: string[];
  onPinStock: (symbol: string) => void;
  onUnpinStock: (symbol: string) => void;
  onSelectStock: (stock: Stock) => void;
}

type SignalType = "BUY" | "HOLD" | "WAIT" | "CAUTION";

function getSignal(stock: Stock): { signal: SignalType; reason: string; color: string } {
  const change = stock.changePercent;
  const relVol = stock.relativeVolume || 1;
  
  if (change > 5 && relVol > 2) {
    return { signal: "BUY", reason: "Strong momentum + high volume", color: "emerald" };
  } else if (change > 3 && relVol > 1.5) {
    return { signal: "BUY", reason: "Positive trend with volume", color: "emerald" };
  } else if (change < -5) {
    return { signal: "CAUTION", reason: "Sharp decline - wait for reversal", color: "rose" };
  } else if (change < -2) {
    return { signal: "WAIT", reason: "Pullback in progress", color: "amber" };
  } else if (Math.abs(change) < 1 && relVol < 1) {
    return { signal: "HOLD", reason: "Low activity - no clear signal", color: "slate" };
  } else if (change > 0 && relVol > 1) {
    return { signal: "HOLD", reason: "Steady uptrend", color: "blue" };
  } else {
    return { signal: "WAIT", reason: "Watching for setup", color: "amber" };
  }
}

function formatPrice(price: number): string {
  return price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatVolume(volume: number): string {
  if (volume >= 1000000) return `${(volume / 1000000).toFixed(1)}M`;
  if (volume >= 1000) return `${(volume / 1000).toFixed(0)}K`;
  return volume.toString();
}

function calculateLevels(stock: Stock) {
  const price = stock.price;
  const volatility = Math.max(Math.abs(stock.changePercent) / 100, 0.02);
  return {
    resistance: (price * (1 + volatility)).toFixed(2),
    support: (price * (1 - volatility)).toFixed(2),
  };
}

function StockPanel({ stock, onUnpin, onSelect }: { stock: Stock; onUnpin: () => void; onSelect: () => void }) {
  const { signal, reason, color } = getSignal(stock);
  const levels = calculateLevels(stock);
  const isPositive = stock.changePercent >= 0;
  
  const signalColors: Record<SignalType, string> = {
    BUY: "bg-emerald-500/20 text-emerald-400 border-emerald-500/50",
    HOLD: "bg-blue-500/20 text-blue-400 border-blue-500/50",
    WAIT: "bg-amber-500/20 text-amber-400 border-amber-500/50",
    CAUTION: "bg-rose-500/20 text-rose-400 border-rose-500/50",
  };
  
  const signalIcons: Record<SignalType, typeof Rocket> = {
    BUY: Rocket,
    HOLD: Clock,
    WAIT: AlertTriangle,
    CAUTION: AlertTriangle,
  };
  
  const SignalIcon = signalIcons[signal];

  return (
    <div 
      className="relative flex-1 min-w-[280px] rounded-lg border-2 border-primary/40 bg-gradient-to-b from-primary/10 to-black/50 p-4 cursor-pointer hover:border-primary/60 transition-all"
      onClick={onSelect}
      data-testid={`mission-panel-${stock.symbol}`}
    >
      <button
        onClick={(e) => { e.stopPropagation(); onUnpin(); }}
        className="absolute top-2 right-2 p-1 rounded-full hover:bg-white/10 transition-colors"
        data-testid={`button-unpin-${stock.symbol}`}
      >
        <X className="h-4 w-4 text-muted-foreground" />
      </button>
      
      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <h3 className="text-2xl font-bold text-primary tracking-wide">{stock.symbol}</h3>
            <p className="text-xs text-muted-foreground truncate">{stock.name}</p>
          </div>
          <div className={`flex items-center gap-1 px-2 py-1 rounded ${isPositive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
            {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            <span className="text-xs font-bold">{isPositive ? '+' : ''}{stock.changePercent.toFixed(2)}%</span>
          </div>
        </div>
        
        <div className="text-center py-2">
          <div className="text-4xl font-bold text-foreground tracking-tight">
            ${formatPrice(stock.price)}
          </div>
          <div className={`text-sm font-medium ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
            {isPositive ? '+' : ''}${stock.change.toFixed(2)} today
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center justify-between p-2 rounded bg-rose-500/10 border border-rose-500/20">
            <span className="text-rose-400">Resistance</span>
            <span className="font-bold text-rose-400">${levels.resistance}</span>
          </div>
          <div className="flex items-center justify-between p-2 rounded bg-emerald-500/10 border border-emerald-500/20">
            <span className="text-emerald-400">Support</span>
            <span className="font-bold text-emerald-400">${levels.support}</span>
          </div>
        </div>
        
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Vol: {formatVolume(stock.volume)}</span>
          <span>•</span>
          <span>RVol: {stock.relativeVolume?.toFixed(1) || 'N/A'}x</span>
        </div>
        
        <div className={`flex items-center justify-between p-3 rounded-lg border ${signalColors[signal]}`}>
          <div className="flex items-center gap-2">
            <SignalIcon className="h-5 w-5" />
            <div>
              <div className="text-lg font-black tracking-wider">{signal}</div>
              <div className="text-xs opacity-80">{reason}</div>
            </div>
          </div>
          <Zap className="h-6 w-6 opacity-50" />
        </div>
      </div>
    </div>
  );
}

function EmptySlot({ onAdd }: { onAdd: () => void }) {
  return (
    <div 
      className="flex-1 min-w-[280px] rounded-lg border-2 border-dashed border-muted/30 bg-muted/5 p-4 flex flex-col items-center justify-center gap-3 cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all min-h-[280px]"
      onClick={onAdd}
      data-testid="button-add-mission-stock"
    >
      <div className="w-12 h-12 rounded-full border-2 border-dashed border-muted/50 flex items-center justify-center">
        <Plus className="h-6 w-6 text-muted-foreground" />
      </div>
      <div className="text-center">
        <p className="text-sm font-medium text-muted-foreground">Add Stock</p>
        <p className="text-xs text-muted-foreground/60">Pin from table or watchlist</p>
      </div>
    </div>
  );
}

export function MissionControl({ stocks, pinnedSymbols, onPinStock, onUnpinStock, onSelectStock }: MissionControlProps) {
  const pinnedStocks = pinnedSymbols
    .map(symbol => stocks.find(s => s.symbol === symbol))
    .filter((s): s is Stock => s !== undefined);
  
  const emptySlots = Math.max(0, 3 - pinnedStocks.length);
  
  if (pinnedStocks.length === 0) {
    return (
      <Card className="p-4 bg-card/50 border-primary/20">
        <div className="flex items-center gap-2 mb-4">
          <Target className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-bold text-primary tracking-wide">MISSION CONTROL</h2>
          <Badge variant="outline" className="ml-2 text-xs border-primary/30 text-primary/70">
            Pin up to 3 stocks
          </Badge>
        </div>
        <div className="flex gap-4 flex-wrap">
          <EmptySlot onAdd={() => {}} />
          <EmptySlot onAdd={() => {}} />
          <EmptySlot onAdd={() => {}} />
        </div>
        <p className="text-xs text-muted-foreground mt-4 text-center">
          Click the pin icon on any stock in the table to add it here for quick monitoring
        </p>
      </Card>
    );
  }

  return (
    <Card className="p-4 bg-card/50 border-primary/20">
      <div className="flex items-center gap-2 mb-4">
        <Target className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-bold text-primary tracking-wide">MISSION CONTROL</h2>
        <Badge variant="outline" className="ml-2 text-xs border-primary/30 text-primary/70">
          {pinnedStocks.length}/3 stocks
        </Badge>
      </div>
      
      <div className="flex gap-4 flex-wrap">
        {pinnedStocks.map(stock => (
          <StockPanel 
            key={stock.symbol}
            stock={stock}
            onUnpin={() => onUnpinStock(stock.symbol)}
            onSelect={() => onSelectStock(stock)}
          />
        ))}
        {Array.from({ length: emptySlots }).map((_, i) => (
          <EmptySlot key={`empty-${i}`} onAdd={() => {}} />
        ))}
      </div>
    </Card>
  );
}
