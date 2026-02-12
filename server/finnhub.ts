import type { Stock } from "@shared/schema";
import WebSocket from "ws";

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

// Mix of big movers, small caps, and penny stocks for different mission packs
// Total: ~50 stocks to cover all mission pack categories
const TOP_STOCKS = [
  // Big Tech / Blue Chip (10 stocks)
  "NVDA", "TSLA", "AAPL", "AMD", "META", "GOOGL", "MSFT", "AMZN", "NFLX", "DIS",
  // Mid caps and growth stocks (10 stocks)
  "COIN", "RIVN", "SHOP", "CRWD", "ROKU", "SNAP", "UBER", "LYFT", "PLTR", "SOFI",
  // Small caps (10 stocks)
  "NIO", "LCID", "BB", "CLOV", "NET", "PYPL", "INTC", "BA", "SPY", "QQQ",
  // Penny stocks / Sub-$5 stocks for LIFT-OFF (20 stocks)
  "SNDL", "MULN", "FFIE", "GOEV", "NKLA", "WKHS", "RIDE", "IDEX", "TELL", "GSAT",
  "ASTS", "DNA", "OPEN", "WISH", "CXAI", "CLSK", "BITF", "HUT", "MARA", "RIOT"
];

interface LivePriceUpdate {
  symbol: string;
  price: number;
  volume: number;
  timestamp: number;
}

type PriceUpdateCallback = (update: LivePriceUpdate) => void;

class FinnhubService {
  private apiKey: string | null = null;
  private cachedStocks: Stock[] = [];
  private lastFetch: number = 0;
  private cacheTimeout = 300000; // 5 minute cache to reduce API load
  private isFetching: boolean = false;
  private lastRefreshHour: number = -1;
  private initialFetchPromise: Promise<void> | null = null;
  
  // WebSocket for live data
  private ws: WebSocket | null = null;
  private wsConnected: boolean = false;
  private subscribedSymbols: Set<string> = new Set();
  private priceCallbacks: Set<PriceUpdateCallback> = new Set();
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private lastPrices: Map<string, { price: number; volume: number; timestamp: number }> = new Map();

  setApiKey(key: string) {
    this.apiKey = key;
    console.log("[Finnhub] API key configured");
    // Pre-fetch stocks on startup so we have data ready
    this.initialFetchPromise = this.prefetchStocks();
    // Start WebSocket connection when API key is set (with delay to avoid rate limits)
    setTimeout(() => this.connectWebSocket(), 30000);
  }
  
  private async prefetchStocks(): Promise<void> {
    console.log("[Finnhub] Pre-fetching stocks on startup...");
    this.isFetching = true;
    try {
      const totalBatches = Math.ceil(TOP_STOCKS.length / 10);
      // Fetch 10 stocks at a time to avoid rate limiting
      for (let i = 0; i < TOP_STOCKS.length; i += 10) {
        const batch = TOP_STOCKS.slice(i, i + 10);
        console.log(`[Finnhub] Fetching batch ${Math.floor(i/10) + 1}/${totalBatches}...`);
        const stocks = await this.fetchMultipleQuotes(batch);
        // Merge new stocks into cache immediately so users see them as they load
        stocks.forEach(newStock => {
          const existingIndex = this.cachedStocks.findIndex(s => s.symbol === newStock.symbol);
          if (existingIndex >= 0) {
            this.cachedStocks[existingIndex] = newStock;
          } else {
            this.cachedStocks.push(newStock);
          }
        });
        this.lastFetch = Date.now();
        // Small delay between batches to avoid rate limits
        if (i + 10 < TOP_STOCKS.length) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
      console.log(`[Finnhub] Pre-fetched ${this.cachedStocks.length} stocks successfully`);
    } catch (error) {
      console.error("[Finnhub] Pre-fetch failed:", error);
    } finally {
      this.isFetching = false;
    }
  }
  
  // WebSocket connection for live streaming data
  private connectWebSocket() {
    if (!this.apiKey || this.ws) return;
    
    try {
      this.ws = new WebSocket(`wss://ws.finnhub.io?token=${this.apiKey}`);
      
      this.ws.on('open', () => {
        console.log("[Finnhub] WebSocket connected - live data active");
        this.wsConnected = true;
        // Resubscribe to all symbols
        this.subscribedSymbols.forEach(symbol => {
          this.ws?.send(JSON.stringify({ type: 'subscribe', symbol }));
        });
      });
      
      this.ws.on('message', (data: WebSocket.Data) => {
        try {
          const message = JSON.parse(data.toString());
          if (message.type === 'trade' && message.data) {
            // Process trade updates
            message.data.forEach((trade: { s: string; p: number; v: number; t: number }) => {
              const update: LivePriceUpdate = {
                symbol: trade.s,
                price: trade.p,
                volume: trade.v,
                timestamp: trade.t
              };
              
              // Store last known price
              this.lastPrices.set(trade.s, {
                price: trade.p,
                volume: trade.v,
                timestamp: trade.t
              });
              
              // Update cached stocks with live price
              this.updateCachedStockPrice(trade.s, trade.p);
              
              // Notify all callbacks
              this.priceCallbacks.forEach(cb => cb(update));
            });
          }
        } catch (e) {
          // Ignore parse errors
        }
      });
      
      this.ws.on('close', () => {
        console.log("[Finnhub] WebSocket disconnected");
        this.wsConnected = false;
        this.ws = null;
        // Reconnect after 60 seconds to avoid rate limiting
        this.reconnectTimeout = setTimeout(() => this.connectWebSocket(), 60000);
      });
      
      this.ws.on('error', (error) => {
        console.error("[Finnhub] WebSocket error:", error.message);
      });
    } catch (error) {
      console.error("[Finnhub] Failed to connect WebSocket:", error);
    }
  }
  
  private updateCachedStockPrice(symbol: string, newPrice: number) {
    const stock = this.cachedStocks.find(s => s.symbol === symbol);
    if (stock) {
      const oldPrice = stock.price;
      stock.price = newPrice;
      // Recalculate change based on previous close (approximation)
      const prevClose = oldPrice / (1 + stock.changePercent / 100);
      stock.change = newPrice - prevClose;
      stock.changePercent = ((newPrice - prevClose) / prevClose) * 100;
    }
  }
  
  // Subscribe to live updates for a symbol
  subscribeToSymbol(symbol: string) {
    this.subscribedSymbols.add(symbol);
    if (this.wsConnected && this.ws) {
      this.ws.send(JSON.stringify({ type: 'subscribe', symbol }));
      console.log(`[Finnhub] Subscribed to ${symbol}`);
    }
  }
  
  // Subscribe to multiple symbols
  subscribeToSymbols(symbols: string[]) {
    symbols.forEach(symbol => this.subscribeToSymbol(symbol));
  }
  
  // Register callback for price updates
  onPriceUpdate(callback: PriceUpdateCallback) {
    this.priceCallbacks.add(callback);
    return () => this.priceCallbacks.delete(callback);
  }
  
  // Get live status
  isLive(): boolean {
    return this.wsConnected;
  }
  
  // Get last known price for a symbol
  getLastPrice(symbol: string): { price: number; volume: number; timestamp: number } | null {
    return this.lastPrices.get(symbol) || null;
  }

  hasApiKey(): boolean {
    return !!this.apiKey;
  }

  getNextRefreshTime(): number {
    // Returns timestamp of next refresh
    if (this.lastFetch === 0) {
      return Date.now(); // Refresh immediately if never fetched
    }
    return this.lastFetch + this.cacheTimeout;
  }

  getSecondsUntilRefresh(): number {
    const nextRefresh = this.getNextRefreshTime();
    const remaining = Math.max(0, nextRefresh - Date.now());
    return Math.ceil(remaining / 1000);
  }

  // Check if we should refresh based on market schedule (ET timezone)
  private shouldRefreshForMarketTime(): boolean {
    const now = new Date();
    const etOptions: Intl.DateTimeFormatOptions = { 
      timeZone: 'America/New_York',
      hour: 'numeric',
      hour12: false
    };
    const etHour = parseInt(now.toLocaleString('en-US', etOptions));
    
    // Key refresh times: 9am (pre-market), 10am (after open), 12pm (midday), 2pm (afternoon)
    const refreshHours = [9, 10, 12, 14];
    
    if (refreshHours.includes(etHour) && this.lastRefreshHour !== etHour) {
      this.lastRefreshHour = etHour;
      console.log(`[Finnhub] Market time refresh at ${etHour}:00 ET`);
      return true;
    }
    return false;
  }

  async getStocks(): Promise<Stock[]> {
    if (!this.apiKey) {
      console.log("[Finnhub] No API key set");
      return [];
    }

    // If initial fetch is running, wait max 5 seconds then return whatever we have
    if (this.initialFetchPromise) {
      const timeout = new Promise<void>(resolve => setTimeout(resolve, 5000));
      await Promise.race([this.initialFetchPromise, timeout]);
      // Don't clear the promise - let it complete in background
      if (this.cachedStocks.length > 0) {
        return this.cachedStocks;
      }
    }

    const now = Date.now();
    const cacheExpired = (now - this.lastFetch) >= this.cacheTimeout;
    const marketTimeRefresh = this.shouldRefreshForMarketTime();
    
    // Return cache if still valid and no market time refresh needed
    if (this.cachedStocks.length > 0 && !cacheExpired && !marketTimeRefresh) {
      return this.cachedStocks;
    }

    // Prevent concurrent fetches that cause rate limiting
    if (this.isFetching) {
      console.log("[Finnhub] Fetch already in progress, returning cache");
      return this.cachedStocks;
    }

    this.isFetching = true;
    try {
      const allStocks: Stock[] = [];
      // Fetch 10 stocks at a time to avoid rate limiting
      for (let i = 0; i < TOP_STOCKS.length; i += 10) {
        const batch = TOP_STOCKS.slice(i, i + 10);
        const stocks = await this.fetchMultipleQuotes(batch);
        allStocks.push(...stocks);
        if (i + 10 < TOP_STOCKS.length) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
      
      if (allStocks.length > 0) {
        this.cachedStocks = allStocks;
        this.lastFetch = now;
        console.log(`[Finnhub] Fetched ${allStocks.length} stocks`);
      }
      
      return allStocks.length > 0 ? allStocks : this.cachedStocks;
    } catch (error) {
      console.error("[Finnhub] Error fetching stocks:", error);
      return this.cachedStocks;
    } finally {
      this.isFetching = false;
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
        // Wait 1.5 seconds between stocks to stay well within limits
        if (i < symbols.length - 1) {
          await this.delay(1500);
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

  async getQuoteWithOHLC(symbol: string): Promise<{ stock: Stock; ohlc: FinnhubQuote } | null> {
    if (!this.apiKey) return null;
    try {
      const [quote, profile] = await Promise.all([
        this.fetchQuote(symbol),
        this.fetchProfile(symbol)
      ]);
      if (!quote || quote.c <= 0) return null;
      const stock: Stock = {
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
      return { stock, ohlc: quote };
    } catch (error) {
      console.error(`[Finnhub] Error fetching quote+OHLC for ${symbol}:`, error);
      return null;
    }
  }

  calculateLevelsFromQuote(ohlc: FinnhubQuote, currentPrice: number): {
    pivotPoint: number;
    support1: number;
    support2: number;
    resistance1: number;
    resistance2: number;
    prevDayHigh: number;
    prevDayLow: number;
    dayHigh: number;
    dayLow: number;
    prevClose: number;
    atr: number;
  } {
    const high = ohlc.h;
    const low = ohlc.l;
    const prevClose = ohlc.pc;

    const pp = (high + low + prevClose) / 3;
    const r1 = 2 * pp - low;
    const s1 = 2 * pp - high;
    const r2 = pp + (high - low);
    const s2 = pp - (high - low);

    const atr = high - low;

    return {
      pivotPoint: parseFloat(pp.toFixed(2)),
      support1: parseFloat(s1.toFixed(2)),
      support2: parseFloat(s2.toFixed(2)),
      resistance1: parseFloat(r1.toFixed(2)),
      resistance2: parseFloat(r2.toFixed(2)),
      prevDayHigh: parseFloat(high.toFixed(2)),
      prevDayLow: parseFloat(low.toFixed(2)),
      dayHigh: parseFloat(high.toFixed(2)),
      dayLow: parseFloat(low.toFixed(2)),
      prevClose: parseFloat(prevClose.toFixed(2)),
      atr: parseFloat(atr.toFixed(2)),
    };
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async searchSymbol(query: string): Promise<{ symbol: string; description: string }[]> {
    if (!this.apiKey || !query) {
      return [];
    }

    try {
      const response = await fetch(
        `https://finnhub.io/api/v1/search?q=${encodeURIComponent(query)}&token=${this.apiKey}`
      );

      if (!response.ok) {
        console.error(`[Finnhub] Symbol search failed: ${response.status}`);
        return [];
      }

      const data = await response.json();
      
      if (data.result && Array.isArray(data.result)) {
        return data.result
          .filter((item: any) => item.type === "Common Stock" && !item.symbol.includes("."))
          .map((item: any) => ({
            symbol: item.symbol,
            description: item.description
          }));
      }
      
      return [];
    } catch (error) {
      console.error("[Finnhub] Symbol search error:", error);
      return [];
    }
  }

  private newsCache: Array<{
    symbol: string;
    headline: string;
    source: string;
    url: string;
    datetime: number;
    sentiment: "positive" | "negative" | "neutral";
  }> = [];
  private newsCacheTime = 0;
  private readonly NEWS_CACHE_TTL = 300000; // 5 minutes

  async fetchCompanyNews(symbol: string): Promise<Array<{
    symbol: string;
    headline: string;
    source: string;
    url: string;
    datetime: number;
    sentiment: "positive" | "negative" | "neutral";
  }>> {
    try {
      const today = new Date();
      const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      const from = weekAgo.toISOString().split("T")[0];
      const to = today.toISOString().split("T")[0];
      const url = `https://finnhub.io/api/v1/company-news?symbol=${symbol}&from=${from}&to=${to}&token=${this.apiKey}`;
      const response = await fetch(url);
      if (!response.ok) return [];
      const data = await response.json();
      if (!Array.isArray(data)) return [];

      return data.slice(0, 3).map((item: any) => ({
        symbol,
        headline: item.headline || "",
        source: item.source || "Finnhub",
        url: item.url || "",
        datetime: item.datetime || Math.floor(Date.now() / 1000),
        sentiment: this.analyzeSentiment(item.headline || "")
      })).filter((item: any) => item.headline.length > 10);
    } catch {
      return [];
    }
  }

  async fetchMarketNews(): Promise<Array<{
    symbol: string;
    headline: string;
    source: string;
    url: string;
    datetime: number;
    sentiment: "positive" | "negative" | "neutral";
  }>> {
    if (!this.apiKey) {
      console.log("[Finnhub] No API key for news");
      return [];
    }

    const now = Date.now();
    if (this.newsCache.length > 0 && now - this.newsCacheTime < this.NEWS_CACHE_TTL) {
      return this.newsCache;
    }

    try {
      const trendingSymbols = ["NVDA", "TSLA", "AAPL", "AMD", "META", "MSFT", "AMZN", "MSTR", "COIN", "PLTR"];
      const companyNewsPromises = trendingSymbols.slice(0, 6).map(sym =>
        this.fetchCompanyNews(sym).catch(() => [])
      );

      const results = await Promise.allSettled(companyNewsPromises);
      const allCompanyNews = results
        .filter((r): r is PromiseFulfilledResult<any[]> => r.status === "fulfilled")
        .flatMap(r => r.value);

      const seenHeadlines = new Set<string>();
      const uniqueNews = allCompanyNews
        .sort((a, b) => b.datetime - a.datetime)
        .filter(item => {
          const key = item.headline.toLowerCase().substring(0, 50);
          if (seenHeadlines.has(key)) return false;
          seenHeadlines.add(key);
          return true;
        })
        .slice(0, 20);

      console.log(`[Finnhub] Fetched ${uniqueNews.length} company news items from ${trendingSymbols.slice(0, 6).join(", ")}`);

      if (uniqueNews.length > 0) {
        this.newsCache = uniqueNews;
        this.newsCacheTime = now;
      }
      return uniqueNews.length > 0 ? uniqueNews : this.newsCache;
    } catch (error) {
      console.error("[Finnhub] News fetch error:", error);
      return this.newsCache;
    }
  }

  private extractSymbols(text: string): string[] {
    const knownSymbols = ["NVDA", "TSLA", "AAPL", "AMD", "META", "GOOGL", "MSFT", "AMZN", "NFLX", "DIS", 
      "COIN", "GME", "AMC", "SPCE", "BB", "PLTR", "NIO", "LCID", "RIVN", "SOFI", "AST", "RIOT", "MARA"];
    
    const found: string[] = [];
    const upperText = text.toUpperCase();
    
    for (const sym of knownSymbols) {
      const regex = new RegExp(`\\b${sym}\\b`);
      if (regex.test(upperText)) {
        found.push(sym);
      }
    }
    
    const tickerMatch = text.match(/\b([A-Z]{2,5})\b/g);
    if (tickerMatch) {
      for (const match of tickerMatch) {
        if (!found.includes(match) && match.length >= 2 && match.length <= 5) {
          found.push(match);
        }
      }
    }
    
    return found.slice(0, 3);
  }

  async fetchCandles(symbol: string, resolution: string = 'D', days: number = 30): Promise<{
    o: number[]; h: number[]; l: number[]; c: number[]; v: number[]; t: number[];
  } | null> {
    if (!this.apiKey) return null;
    try {
      const to = Math.floor(Date.now() / 1000);
      const from = to - days * 24 * 60 * 60;
      const url = `https://finnhub.io/api/v1/stock/candle?symbol=${symbol}&resolution=${resolution}&from=${from}&to=${to}&token=${this.apiKey}`;
      const response = await fetch(url);
      if (!response.ok) return null;
      const data = await response.json();
      if (data.s === 'no_data' || !data.c || data.c.length === 0) return null;
      return { o: data.o, h: data.h, l: data.l, c: data.c, v: data.v, t: data.t };
    } catch (error) {
      console.error(`[Finnhub] Candle fetch error for ${symbol}:`, error);
      return null;
    }
  }

  calculateTechnicalLevels(candles: { o: number[]; h: number[]; l: number[]; c: number[]; v: number[]; t: number[] }, currentPrice: number): {
    pivotPoint: number;
    support1: number;
    support2: number;
    resistance1: number;
    resistance2: number;
    prevDayHigh: number;
    prevDayLow: number;
    sma20: number;
    vwap: number;
    atr: number;
  } {
    const len = candles.c.length;
    const prevIdx = len >= 2 ? len - 2 : len - 1;
    const prevHigh = candles.h[prevIdx];
    const prevLow = candles.l[prevIdx];
    const prevClose = candles.c[prevIdx];

    const pp = (prevHigh + prevLow + prevClose) / 3;
    const r1 = 2 * pp - prevLow;
    const s1 = 2 * pp - prevHigh;
    const r2 = pp + (prevHigh - prevLow);
    const s2 = pp - (prevHigh - prevLow);

    const sma20Period = Math.min(20, len);
    const sma20 = candles.c.slice(len - sma20Period).reduce((a, b) => a + b, 0) / sma20Period;

    let vwapNum = 0;
    let vwapDen = 0;
    const vwapPeriod = Math.min(5, len);
    for (let i = len - vwapPeriod; i < len; i++) {
      const typical = (candles.h[i] + candles.l[i] + candles.c[i]) / 3;
      vwapNum += typical * candles.v[i];
      vwapDen += candles.v[i];
    }
    const vwap = vwapDen > 0 ? vwapNum / vwapDen : currentPrice;

    const atrPeriod = Math.min(14, len - 1);
    let atrSum = 0;
    for (let i = len - atrPeriod; i < len; i++) {
      const tr = Math.max(
        candles.h[i] - candles.l[i],
        Math.abs(candles.h[i] - candles.c[Math.max(0, i - 1)]),
        Math.abs(candles.l[i] - candles.c[Math.max(0, i - 1)])
      );
      atrSum += tr;
    }
    const atr = atrSum / atrPeriod;

    return {
      pivotPoint: parseFloat(pp.toFixed(2)),
      support1: parseFloat(s1.toFixed(2)),
      support2: parseFloat(s2.toFixed(2)),
      resistance1: parseFloat(r1.toFixed(2)),
      resistance2: parseFloat(r2.toFixed(2)),
      prevDayHigh: parseFloat(prevHigh.toFixed(2)),
      prevDayLow: parseFloat(prevLow.toFixed(2)),
      sma20: parseFloat(sma20.toFixed(2)),
      vwap: parseFloat(vwap.toFixed(2)),
      atr: parseFloat(atr.toFixed(2)),
    };
  }

  private analyzeSentiment(headline: string): "positive" | "negative" | "neutral" {
    const lower = headline.toLowerCase();
    const positiveWords = ["surge", "soar", "jump", "rally", "gain", "rise", "beat", "upgrade", "bullish", "record", "high", "growth", "profit", "win"];
    const negativeWords = ["crash", "plunge", "fall", "drop", "decline", "loss", "miss", "downgrade", "bearish", "low", "cut", "layoff", "warning"];
    
    let score = 0;
    for (const word of positiveWords) {
      if (lower.includes(word)) score++;
    }
    for (const word of negativeWords) {
      if (lower.includes(word)) score--;
    }
    
    if (score > 0) return "positive";
    if (score < 0) return "negative";
    return "neutral";
  }
}

export const finnhubService = new FinnhubService();
