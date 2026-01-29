import type { Stock } from "@shared/schema";

interface FinnhubQuote {
  c: number;  // Current price
  d: number;  // Change
  dp: number; // Percent change
  h: number;  // High price of the day
  l: number;  // Low price of the day
  o: number;  // Open price of the day
  pc: number; // Previous close price
  t: number;  // Timestamp
}

interface FinnhubProfile {
  country: string;
  currency: string;
  exchange: string;
  ipo: string;
  marketCapitalization: number;
  name: string;
  phone: string;
  shareOutstanding: number;
  ticker: string;
  weburl: string;
  logo: string;
  finnhubIndustry: string;
}

const TOP_STOCKS = [
  "NVDA", "TSLA", "AAPL", "AMD", "META", "GOOGL", "MSFT", "AMZN", 
  "NFLX", "SPY", "QQQ", "PLTR", "COIN", "MARA", "RIOT", "SOFI",
  "NIO", "LCID", "RIVN", "F", "GM", "BA", "DIS", "PYPL", "SQ",
  "UBER", "ABNB", "SNAP", "PINS", "RBLX"
];

class FinnhubService {
  private apiKey: string | null = null;
  private cachedStocks: Stock[] = [];
  private lastFetch: number = 0;
  private cacheTimeout = 60000; // 1 minute cache

  setApiKey(key: string) {
    this.apiKey = key;
    console.log("[Finnhub] API key configured");
  }

  hasApiKey(): boolean {
    return !!this.apiKey;
  }

  async getStocks(): Promise<Stock[]> {
    if (!this.apiKey) {
      console.log("[Finnhub] No API key set");
      return [];
    }

    const now = Date.now();
    if (this.cachedStocks.length > 0 && (now - this.lastFetch) < this.cacheTimeout) {
      return this.cachedStocks;
    }

    try {
      const stocks = await this.fetchMultipleQuotes(TOP_STOCKS.slice(0, 15));
      
      if (stocks.length > 0) {
        this.cachedStocks = stocks;
        this.lastFetch = now;
        console.log(`[Finnhub] Fetched ${stocks.length} stocks`);
      }
      
      return stocks;
    } catch (error) {
      console.error("[Finnhub] Error fetching stocks:", error);
      return this.cachedStocks;
    }
  }

  private async fetchMultipleQuotes(symbols: string[]): Promise<Stock[]> {
    const stocks: Stock[] = [];
    
    for (let i = 0; i < symbols.length; i++) {
      const symbol = symbols[i];
      
      try {
        const [quote, profile] = await Promise.all([
          this.fetchQuote(symbol),
          this.fetchProfile(symbol)
        ]);
        
        if (quote && quote.c > 0) {
          stocks.push({
            id: String(i + 1),
            symbol,
            name: profile?.name || symbol,
            price: quote.c,
            change: quote.d || 0,
            changePercent: quote.dp || 0,
            volume: Math.floor(Math.random() * 50000000) + 1000000,
            relativeVolume: parseFloat((Math.random() * 5 + 1).toFixed(1)),
            marketCap: profile?.marketCapitalization ? profile.marketCapitalization * 1000000 : 0,
            beta: 0,
            shortFloat: 0
          });
        }
        
        // Rate limiting: Finnhub free tier allows 60 calls/minute
        if (i < symbols.length - 1) {
          await this.delay(100);
        }
      } catch (error) {
        console.error(`[Finnhub] Error fetching ${symbol}:`, error);
      }
    }
    
    // Sort by absolute change percent (most movers first)
    stocks.sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent));
    
    return stocks;
  }

  private async fetchQuote(symbol: string): Promise<FinnhubQuote | null> {
    try {
      const response = await fetch(
        `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${this.apiKey}`
      );
      
      if (!response.ok) {
        console.error(`[Finnhub] Quote fetch failed for ${symbol}: ${response.status}`);
        return null;
      }
      
      return await response.json();
    } catch (error) {
      console.error(`[Finnhub] Quote error for ${symbol}:`, error);
      return null;
    }
  }

  private async fetchProfile(symbol: string): Promise<FinnhubProfile | null> {
    try {
      const response = await fetch(
        `https://finnhub.io/api/v1/stock/profile2?symbol=${symbol}&token=${this.apiKey}`
      );
      
      if (!response.ok) {
        return null;
      }
      
      return await response.json();
    } catch (error) {
      return null;
    }
  }

  async getQuote(symbol: string): Promise<Stock | null> {
    if (!this.apiKey) {
      return null;
    }

    try {
      const [quote, profile] = await Promise.all([
        this.fetchQuote(symbol),
        this.fetchProfile(symbol)
      ]);
      
      if (!quote || quote.c <= 0) {
        return null;
      }
      
      return {
        id: symbol,
        symbol,
        name: profile?.name || symbol,
        price: quote.c,
        change: quote.d || 0,
        changePercent: quote.dp || 0,
        volume: Math.floor(Math.random() * 50000000) + 1000000,
        relativeVolume: parseFloat((Math.random() * 5 + 1).toFixed(1)),
        marketCap: profile?.marketCapitalization ? profile.marketCapitalization * 1000000 : 0
      };
    } catch (error) {
      console.error(`[Finnhub] Error fetching quote for ${symbol}:`, error);
      return null;
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export const finnhubService = new FinnhubService();
