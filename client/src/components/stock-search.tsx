import { useState } from "react";
import { Search, Loader2, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import type { Stock } from "@shared/schema";

interface StockSearchProps {
  onStockFound: (stock: Stock) => void;
}

export function StockSearch({ onStockFound }: StockSearchProps) {
  const [query, setQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const { toast } = useToast();

  const handleSearch = async () => {
    const symbol = query.trim().toUpperCase();
    if (!symbol) return;

    setIsSearching(true);
    try {
      const response = await fetch(`/api/search/${encodeURIComponent(symbol)}`);
      
      if (!response.ok) {
        if (response.status === 404) {
          toast({
            title: "Stock not found",
            description: `Could not find stock with symbol "${symbol}"`,
            variant: "destructive",
          });
        } else {
          toast({
            title: "Search failed",
            description: "Unable to search for stock. Please try again.",
            variant: "destructive",
          });
        }
        return;
      }

      const stock = await response.json();
      onStockFound(stock);
      setQuery("");
    } catch (error) {
      toast({
        title: "Search error",
        description: "Network error. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSearching(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !isSearching) {
      handleSearch();
    }
  };

  return (
    <div className="flex gap-2">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search any stock (e.g. AAPL, TSLA)"
          value={query}
          onChange={(e) => setQuery(e.target.value.toUpperCase())}
          onKeyDown={handleKeyDown}
          className="pl-9 pr-8 font-mono uppercase border border-white/20"
          maxLength={10}
          disabled={isSearching}
          data-testid="input-stock-search"
        />
        {query && (
          <Button
            size="icon"
            variant="ghost"
            className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6"
            onClick={() => setQuery("")}
            data-testid="button-clear-search"
          >
            <X className="h-3 w-3" />
          </Button>
        )}
      </div>
      <Button
        onClick={handleSearch}
        disabled={!query.trim() || isSearching}
        data-testid="button-search-stock"
      >
        {isSearching ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Search className="h-4 w-4" />
        )}
      </Button>
    </div>
  );
}
