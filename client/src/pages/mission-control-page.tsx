import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, X, TrendingUp, TrendingDown, Radio, Search, AlertTriangle, ExternalLink } from "lucide-react";
import type { Stock, MissionControlSlotWithStock } from "@shared/schema";
import { TechnicalPlayModal } from "@/components/technical-play-modal";

interface PriceUpdate {
  symbol: string;
  price: number;
  volume: number;
}

const MIN_SLOTS = 9;
const SLOTS_PER_ROW = 3;

export default function MissionControlPage() {
  const { user } = useAuth();
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [livePrices, setLivePrices] = useState<Record<string, PriceUpdate>>({});
  const [technicalStock, setTechnicalStock] = useState<Stock | null>(null);
  const [totalSlots, setTotalSlots] = useState(MIN_SLOTS);

  const { data: slots = [], isLoading } = useQuery<MissionControlSlotWithStock[]>({
    queryKey: ["/api/mission-control"],
    enabled: !!user,
    retry: false,
  });

  useEffect(() => {
    if (slots.length > 0) {
      const maxPosition = Math.max(...slots.map(s => s.position));
      const neededSlots = Math.ceil((maxPosition + 1) / SLOTS_PER_ROW) * SLOTS_PER_ROW;
      if (neededSlots > totalSlots) {
        setTotalSlots(neededSlots);
      }
    }
  }, [slots]);

  const addSlotMutation = useMutation({
    mutationFn: async ({ position, stockSymbol }: { position: number; stockSymbol: string }) => {
      await apiRequest("POST", "/api/mission-control", { position, stockSymbol });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/mission-control"] });
      setSelectedSlot(null);
      setSearchQuery("");
      setSearchResults([]);
    },
  });

  const removeSlotMutation = useMutation({
    mutationFn: async (position: number) => {
      await apiRequest("DELETE", `/api/mission-control/${position}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/mission-control"] });
    },
  });

  useEffect(() => {
    const eventSource = new EventSource("/api/data/stream");
    
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "price" && data.symbol) {
          setLivePrices(prev => ({
            ...prev,
            [data.symbol]: { symbol: data.symbol, price: data.price, volume: data.volume }
          }));
        }
      } catch (e) {
        console.error("Failed to parse SSE data:", e);
      }
    };

    return () => eventSource.close();
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const timeout = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(`/api/symbol-search?q=${encodeURIComponent(searchQuery)}`);
        const results = await res.json();
        setSearchResults(results.slice(0, 8));
      } catch (e) {
        console.error("Search failed:", e);
      }
      setIsSearching(false);
    }, 300);

    return () => clearTimeout(timeout);
  }, [searchQuery]);

  const handleAddStock = (symbol: string) => {
    if (selectedSlot !== null) {
      addSlotMutation.mutate({ position: selectedSlot, stockSymbol: symbol });
    }
  };

  const getSlotData = (position: number): MissionControlSlotWithStock | undefined => {
    return slots.find(s => s.position === position);
  };

  const getDisplayPrice = (slot: MissionControlSlotWithStock): number => {
    const live = livePrices[slot.stockSymbol];
    return live?.price || slot.stock.price;
  };

  const getDisplayChange = (slot: MissionControlSlotWithStock): { change: number; changePercent: number } => {
    const live = livePrices[slot.stockSymbol];
    if (live && live.price > 0) {
      const prevClose = slot.stock.price / (1 + slot.stock.changePercent / 100);
      const change = live.price - prevClose;
      const changePercent = (change / prevClose) * 100;
      return { change, changePercent };
    }
    return { change: slot.stock.change, changePercent: slot.stock.changePercent };
  };

  const handleSlotClick = (index: number) => {
    if (!user) {
      window.location.href = "/api/login";
      return;
    }
    setSelectedSlot(selectedSlot === index ? null : index);
  };

  return (
    <div className="p-4 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Radio className="w-6 h-6 text-primary animate-pulse" />
          <h1 className="text-2xl font-bold tracking-wider">MISSION CONTROL</h1>
        </div>
        <div className="flex items-center gap-4">
          {!user && (
            <span className="text-sm text-muted-foreground">
              Sign in to save your layout
            </span>
          )}
          <div className="text-sm text-muted-foreground">
            {slots.length}/{totalSlots} SLOTS ACTIVE
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 flex-1 min-h-0 overflow-y-auto content-start">
        {Array.from({ length: totalSlots }).map((_, index) => {
          const slot = getSlotData(index);
          const isSelected = selectedSlot === index;

          if (slot) {
            const price = getDisplayPrice(slot);
            const { changePercent } = getDisplayChange(slot);
            const isPositive = changePercent >= 0;

            return (
              <Card
                key={index}
                className="relative p-4 flex flex-col cursor-pointer hover-elevate transition-all"
                onClick={() => setTechnicalStock(slot.stock)}
                data-testid={`mission-slot-${index}`}
              >
                <Button
                  size="icon"
                  variant="ghost"
                  className="absolute top-2 right-2 h-6 w-6 opacity-50 hover:opacity-100"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeSlotMutation.mutate(index);
                  }}
                  data-testid={`remove-slot-${index}`}
                >
                  <X className="w-4 h-4" />
                </Button>

                <div className="flex items-center gap-2 mb-2">
                  <span className="font-mono font-bold text-lg text-primary" data-testid={`slot-symbol-${index}`}>
                    {slot.stockSymbol}
                  </span>
                  {isPositive ? (
                    <TrendingUp className="w-4 h-4 text-green-500" />
                  ) : (
                    <TrendingDown className="w-4 h-4 text-red-500" />
                  )}
                </div>

                <div className="text-2xl font-bold mb-1" data-testid={`slot-price-${index}`}>
                  ${price.toFixed(2)}
                </div>

                <div
                  className={`text-lg font-semibold ${isPositive ? "text-green-500" : "text-red-500"}`}
                  data-testid={`slot-change-${index}`}
                >
                  {isPositive ? "+" : ""}{changePercent.toFixed(2)}%
                </div>

                <div className="mt-auto pt-2 text-xs text-muted-foreground truncate">
                  {slot.stock.name}
                </div>
              </Card>
            );
          }

          return (
            <Card
              key={index}
              className={`relative p-4 flex flex-col items-center justify-center border-dashed cursor-pointer transition-all ${
                isSelected ? "border-primary bg-primary/5" : "hover:border-primary/50"
              }`}
              onClick={() => handleSlotClick(index)}
              data-testid={`empty-slot-${index}`}
            >
              {isSelected ? (
                <div className="w-full" onClick={(e) => e.stopPropagation()}>
                  <div className="relative mb-2">
                    <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search symbol..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value.toUpperCase())}
                      className="pl-8 font-mono"
                      autoFocus
                      data-testid={`search-input-${index}`}
                    />
                  </div>
                  
                  {isSearching && (
                    <div className="text-xs text-muted-foreground text-center py-2">
                      Searching...
                    </div>
                  )}

                  {searchResults.length > 0 && (
                    <div className="max-h-32 overflow-y-auto space-y-1">
                      {searchResults.map((result) => (
                        <button
                          key={result.symbol}
                          className="w-full text-left px-2 py-1 rounded hover:bg-primary/10 text-sm"
                          onClick={() => handleAddStock(result.symbol)}
                          data-testid={`search-result-${result.symbol}`}
                        >
                          <span className="font-mono font-bold text-primary">{result.symbol}</span>
                          <span className="text-muted-foreground ml-2 truncate">{result.description}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchQuery && !isSearching && searchResults.length === 0 && (
                    <div className="text-xs text-muted-foreground text-center py-2">
                      No results found
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <Plus className="w-8 h-8 text-muted-foreground mb-2" />
                  <span className="text-sm text-muted-foreground">ADD STOCK</span>
                </>
              )}
            </Card>
          );
        })}

        <Card
          className="p-4 flex flex-col items-center justify-center border-dashed cursor-pointer hover:border-primary/50 transition-all min-h-[120px]"
          onClick={() => setTotalSlots(prev => prev + SLOTS_PER_ROW)}
          data-testid="add-more-slots"
        >
          <Plus className="w-6 h-6 text-primary mb-2" />
          <span className="text-sm text-primary font-medium">ADD MORE</span>
          <span className="text-xs text-muted-foreground">+3 slots</span>
        </Card>
      </div>

      {technicalStock && (
        <TechnicalPlayModal
          stock={technicalStock}
          isOpen={!!technicalStock}
          onClose={() => setTechnicalStock(null)}
        />
      )}
    </div>
  );
}
