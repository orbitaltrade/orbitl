import { useState, useEffect, useRef } from "react";
import { Search, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import type { Stock } from "@shared/schema";

interface StockSearchProps {
  onStockFound: (stock: Stock) => void;
  placeholder?: string;
}

interface SearchResult {
  symbol: string;
  description: string;
}

export function StockSearch({ onStockFound, placeholder = "Search any stock (e.g. AAPL, TSLA)" }: StockSearchProps) {
  const [query, setQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [suggestions, setSuggestions] = useState<SearchResult[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const { toast } = useToast();
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    if (query.length >= 1) {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        fetchSuggestions(query);
      }, 200);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchSuggestions = async (q: string) => {
    try {
      const response = await fetch(`/api/symbol-search?q=${encodeURIComponent(q)}`);
      if (response.ok) {
        const data = await response.json();
        setSuggestions(data.slice(0, 8));
        setShowSuggestions(true);
        setSelectedIndex(-1);
      }
    } catch (error) {
      console.error("Failed to fetch suggestions:", error);
    }
  };

  const handleSelectStock = async (symbol: string) => {
    setShowSuggestions(false);
    setQuery(symbol);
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
    if (showSuggestions && suggestions.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex(prev => Math.min(prev + 1, suggestions.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex(prev => Math.max(prev - 1, -1));
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (selectedIndex >= 0) {
          handleSelectStock(suggestions[selectedIndex].symbol);
        } else if (query.trim()) {
          handleSelectStock(query.trim().toUpperCase());
        }
      } else if (e.key === "Escape") {
        setShowSuggestions(false);
      }
    } else if (e.key === "Enter" && query.trim() && !isSearching) {
      handleSelectStock(query.trim().toUpperCase());
    }
  };

  return (
    <div className="flex gap-2" ref={containerRef}>
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10" />
        <Input
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value.toUpperCase())}
          onKeyDown={handleKeyDown}
          onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
          className="pl-9 font-mono uppercase border border-white/50"
          maxLength={10}
          disabled={isSearching}
          data-testid="input-stock-search"
        />
        
        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-black border border-slate-600 rounded z-50 overflow-hidden">
            {suggestions.map((item, index) => (
              <button
                key={item.symbol}
                onClick={() => handleSelectStock(item.symbol)}
                className={`w-full px-3 py-2 text-left flex items-center gap-3 transition-colors ${
                  index === selectedIndex ? 'bg-slate-800' : 'hover:bg-slate-900'
                }`}
                data-testid={`suggestion-${item.symbol}`}
              >
                <span className="font-mono text-sm font-semibold text-primary min-w-[60px]">
                  {item.symbol}
                </span>
                <span className="text-xs text-white/60 truncate">
                  {item.description}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
      <Button
        onClick={() => query.trim() && handleSelectStock(query.trim().toUpperCase())}
        disabled={!query.trim() || isSearching}
        aria-label="Search for stock"
        data-testid="button-search-stock"
        className="bg-yellow-500 hover:bg-yellow-400 text-black"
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
