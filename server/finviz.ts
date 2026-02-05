import type { Stock } from "@shared/schema";

function parseMarketCap(value: string): number {
  if (!value || value === "-") return 0;
  const cleaned = value.replace(/[^0-9.TBMK]/gi, '');
  const num = parseFloat(cleaned);
  if (isNaN(num)) return 0;
  
  const upper = value.toUpperCase();
  if (upper.includes('T')) return num * 1e12;
  if (upper.includes('B')) return num * 1e9;
  if (upper.includes('M')) return num * 1e6;
  if (upper.includes('K')) return num * 1e3;
  return num;
}

function parseNumber(value: string): number {
  if (!value || value === "-") return 0;
  const cleaned = value.replace(/[^0-9.-]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

function parseVolume(value: string): number {
  if (!value || value === "-") return 0;
  const cleaned = value.replace(/[^0-9.TBMK]/gi, '');
  const num = parseFloat(cleaned);
  if (isNaN(num)) return 0;
  
  const upper = value.toUpperCase();
  if (upper.includes('B')) return num * 1e9;
  if (upper.includes('M')) return num * 1e6;
  if (upper.includes('K')) return num * 1e3;
  return num;
}

function parsePercent(value: string): number {
  if (!value || value === "-") return 0;
  const cleaned = value.replace(/[^0-9.-]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

class FinvizService {
  private cachedStocks: Stock[] = [];
  private lastFetch: number = 0;
  private readonly CACHE_DURATION = 1000 * 60 * 1; // 1 minute cache with Elite API
  private readonly apiKey: string | undefined;

  constructor() {
    this.apiKey = process.env.FINVIZ_API_KEY;
    if (this.apiKey) {
      console.log("[Finviz] Elite API key configured - using authenticated requests");
    } else {
      console.log("[Finviz] No API key - using public scraper");
    }
  }

  async fetchTopGainers(): Promise<Stock[]> {
    if (Date.now() - this.lastFetch < this.CACHE_DURATION && this.cachedStocks.length > 0) {
      console.log("[Finviz] Using cached data");
      return this.cachedStocks;
    }

    try {
      const stocks = await this.fetchFromScreener();
      if (stocks.length > 0) {
        this.cachedStocks = stocks;
        this.lastFetch = Date.now();
        return stocks;
      }
      return this.cachedStocks.length > 0 ? this.cachedStocks : [];
    } catch (error) {
      console.error("[Finviz] Fetch error:", error);
      return this.cachedStocks.length > 0 ? this.cachedStocks : [];
    }
  }

  private async fetchFromScreener(): Promise<Stock[]> {
    try {
      // Use export endpoint for Elite users (CSV format, faster)
      // Fall back to HTML scraping for non-Elite
      if (this.apiKey) {
        return await this.fetchFromExport();
      }
      return await this.fetchFromHtml();
    } catch (error) {
      console.error("[Finviz] Screener error:", error);
      return [];
    }
  }

  private async fetchFromExport(): Promise<Stock[]> {
    try {
      // Elite export endpoint - returns CSV with real-time data
      const exportUrl = "https://elite.finviz.com/export.ashx?v=111&s=ta_topgainers&o=-change";
      
      const headers: Record<string, string> = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "text/csv,*/*",
        "Cookie": `screenerUrl=screener.ashx; api_token=${this.apiKey}`
      };

      console.log("[Finviz] Fetching top gainers via Elite export API...");
      const response = await fetch(exportUrl, { 
        headers,
        redirect: 'follow'
      });

      if (!response.ok) {
        console.log(`[Finviz] Elite export failed (${response.status}), falling back to HTML`);
        return await this.fetchFromHtml();
      }

      const csv = await response.text();
      
      // Check if we got actual CSV data or an error page
      if (csv.includes('<!DOCTYPE') || csv.includes('<html')) {
        console.log("[Finviz] Received HTML instead of CSV, falling back to HTML parser");
        return await this.fetchFromHtml();
      }

      const stocks = this.parseCsv(csv);
      if (stocks.length > 0) {
        console.log(`[Finviz] Elite API: parsed ${stocks.length} stocks`);
        return stocks;
      }
      
      return await this.fetchFromHtml();
    } catch (error) {
      console.error("[Finviz] Export error:", error);
      return await this.fetchFromHtml();
    }
  }

  private parseCsv(csv: string): Stock[] {
    const lines = csv.trim().split('\n');
    if (lines.length < 2) return [];

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const stocks: Stock[] = [];

    for (let i = 1; i < lines.length; i++) {
      try {
        const values = lines[i].split(',');
        const row: Record<string, string> = {};
        headers.forEach((h, idx) => {
          row[h] = values[idx]?.replace(/"/g, '').trim() || '';
        });

        const ticker = row['ticker'] || row['symbol'] || '';
        const company = row['company'] || row['name'] || ticker;
        const price = parseNumber(row['price'] || '0');
        const change = parsePercent(row['change'] || '0');
        const volume = parseVolume(row['volume'] || '0');
        const marketCap = parseMarketCap(row['market cap'] || row['marketcap'] || '0');
        const relVol = parseNumber(row['rel vol'] || row['relative volume'] || '0');

        if (ticker && price > 0) {
          stocks.push({
            id: String(i),
            symbol: ticker,
            name: company,
            price,
            change: price * change / 100,
            changePercent: change,
            volume,
            relativeVolume: relVol,
            marketCap
          });
        }
      } catch (e) {
        continue;
      }
    }

    return stocks;
  }

  private async fetchFromHtml(): Promise<Stock[]> {
    try {
      // Use technical view (v=161) which includes relative volume data
      const screenerUrl = "https://finviz.com/screener.ashx?v=161&s=ta_topgainers&o=-change";
      
      const headers: Record<string, string> = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Referer": "https://finviz.com/"
      };

      if (this.apiKey) {
        headers["Cookie"] = `api_token=${this.apiKey}`;
      }

      console.log("[Finviz] Fetching top gainers from screener...");
      const response = await fetch(screenerUrl, { headers });

      if (!response.ok) {
        console.error("[Finviz] Screener fetch failed:", response.status);
        return [];
      }

      const html = await response.text();
      const stocks = this.parseScreenerHtml(html);
      
      if (stocks.length > 0) {
        console.log(`[Finviz] Successfully parsed ${stocks.length} stocks`);
      } else {
        console.log("[Finviz] No stocks parsed from HTML");
      }

      return stocks;
    } catch (error) {
      console.error("[Finviz] HTML fetch error:", error);
      return [];
    }
  }

  private parseScreenerHtml(html: string): Stock[] {
    const stocks: Stock[] = [];
    
    // Remove newlines for easier regex matching
    const cleanHtml = html.replace(/\n/g, ' ').replace(/\s+/g, ' ');
    
    // Find all tickers in the page using tab-link class
    const tickerMatches = cleanHtml.match(/class="[^"]*tab-link[^"]*"[^>]*>([A-Z]{1,5})<\/a>/gi) || [];
    const foundTickers: string[] = [];
    
    for (const match of tickerMatches) {
      const tickerMatch = match.match(/>([A-Z]{1,5})<\/a>/i);
      if (tickerMatch && tickerMatch[1].length <= 5 && !foundTickers.includes(tickerMatch[1])) {
        foundTickers.push(tickerMatch[1]);
      }
    }
    
    // Find all table rows that contain stock data
    const rowRegex = /<tr[^>]*>(.*?)<\/tr>/gi;
    let match;
    let rowIndex = 0;
    
    while ((match = rowRegex.exec(cleanHtml)) !== null && stocks.length < 100) {
      const rowHtml = match[1];
      
      // Check if this row contains stock data (has tab-link class for ticker)
      if (rowHtml.includes('tab-link') && rowHtml.includes('data-boxover')) {
        const stock = this.parseTableRow(rowHtml, rowIndex + 1);
        if (stock && foundTickers.includes(stock.symbol)) {
          stocks.push(stock);
          rowIndex++;
        }
      }
    }
    
    console.log(`[Finviz] Found ${foundTickers.length} tickers, parsed ${stocks.length} complete rows`);
    
    return stocks;
  }

  private parseTableRow(rowHtml: string, index: number): Stock | null {
    try {
      // Extract ticker from tab-link
      const tickerMatch = rowHtml.match(/class="[^"]*tab-link[^"]*"[^>]*>([A-Z]{1,5})<\/a>/i);
      if (!tickerMatch) return null;
      
      const ticker = tickerMatch[1];
      
      // Extract company name from data-boxover
      const companyMatch = rowHtml.match(/data-boxover="[^"]*<b>([^<]+)<\/b>/);
      const company = companyMatch ? companyMatch[1] : ticker;
      
      // Extract all td contents - need to handle nested content properly
      const tdRegex = /<td[^>]*>(.*?)<\/td>/gi;
      const cells: string[] = [];
      let tdMatch;
      
      while ((tdMatch = tdRegex.exec(rowHtml)) !== null) {
        // Get raw td content
        let text = tdMatch[1];
        // Remove everything between data-boxover quotes (tooltip data)
        text = text.replace(/data-boxover="[^"]*"/g, '');
        // Strip HTML tags and get text content
        text = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        cells.push(text);
      }
      
      let price = 0;
      let changePercent = 0;
      let volume = 0;
      let marketCap = 0;
      let relativeVolume = 0;
      
      // Join cells and decode HTML entities
      const fullCellText = cells.join(' ').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
      
      // Extract relative volume - look for pattern like "1.52" or "0.85" standalone numbers
      // In v=161, relative volume appears as a decimal number like "2.45"
      const relVolMatch = fullCellText.match(/\b(\d+\.\d{2})\b/g);
      if (relVolMatch && relVolMatch.length >= 2) {
        // First decimal is usually relative volume in v=161
        relativeVolume = parseFloat(relVolMatch[0]) || 0;
      }
      
      // Get the last part after the last ">" which contains: PRICE CHANGE% VOLUME
      const lastPart = fullCellText.substring(fullCellText.lastIndexOf('>') + 1).trim();
      
      // Pattern: PRICE CHANGE% VOLUME (spaces separating, no pipes in extracted text)
      const dataMatch = lastPart.match(/^\s*(\d+\.?\d*)\s+(-?\d+\.?\d*)%\s+([\d,]+)/);
      if (dataMatch) {
        price = parseFloat(dataMatch[1]);
        changePercent = parseFloat(dataMatch[2]);
        volume = parseVolume(dataMatch[3]);
      }
      
      // Alternative: try to find price and change percent anywhere in cells
      if (price <= 0) {
        // Look for price pattern (number with optional decimals)
        for (const cell of cells) {
          const priceMatch = cell.match(/^(\d+\.?\d*)$/);
          if (priceMatch && parseFloat(priceMatch[1]) > 0.01 && parseFloat(priceMatch[1]) < 10000) {
            price = parseFloat(priceMatch[1]);
            break;
          }
        }
      }
      
      if (changePercent === 0) {
        // Look for change percent pattern
        for (const cell of cells) {
          const changeMatch = cell.match(/(-?\d+\.?\d*)%/);
          if (changeMatch) {
            changePercent = parseFloat(changeMatch[1]);
            break;
          }
        }
      }
      
      // Extract market cap - look for pattern like "11.37M" or "523.48M" 
      const mcapMatch = fullCellText.match(/(\d+\.?\d*)[MB]\s/);
      if (mcapMatch) {
        marketCap = parseMarketCap(mcapMatch[1] + (fullCellText.includes('B') ? 'B' : 'M'));
      }
      
      // Must have at least ticker and price
      if (!ticker || price <= 0) {
        return null;
      }
      
      const change = price * (changePercent / 100);
      
      return {
        id: String(index),
        symbol: ticker,
        name: company,
        price,
        change,
        changePercent,
        volume: volume || 1000000,
        relativeVolume,
        marketCap: marketCap || 0
      };
    } catch (error) {
      console.error("[Finviz] Error parsing row:", error);
      return null;
    }
  }

  async fetchByFilters(filters: {
    maxPrice?: number;
    minVolume?: number;
    minChange?: number;
    minMarketCap?: number;
    minShortFloat?: number;
    maxBeta?: number;
  }): Promise<Stock[]> {
    const allStocks = await this.fetchTopGainers();
    
    return allStocks.filter(stock => {
      if (filters.maxPrice !== undefined && stock.price > filters.maxPrice) return false;
      if (filters.minVolume !== undefined && stock.volume < filters.minVolume) return false;
      if (filters.minChange !== undefined && stock.changePercent < filters.minChange) return false;
      if (filters.minMarketCap !== undefined && (stock.marketCap || 0) < filters.minMarketCap) return false;
      return true;
    });
  }

  // ACCELERATE pack: High relative volume movers (unusual activity)
  async fetchHighVolumeMoves(): Promise<Stock[]> {
    try {
      const url = "https://finviz.com/screener.ashx?v=111&s=ta_unusualvolume&o=-change";
      const stocks = await this.fetchFromUrl(url);
      console.log(`[Finviz] Fetched ${stocks.length} unusual volume stocks`);
      return stocks.filter(s => s.changePercent > 3); // Only positive movers
    } catch (error) {
      console.error("[Finviz] High volume fetch failed:", error);
      return [];
    }
  }

  // ORBIT pack: Large cap stocks with momentum
  async fetchLargeCapMovers(): Promise<Stock[]> {
    try {
      // Large cap ($10B+) with positive change
      const url = "https://finviz.com/screener.ashx?v=111&f=cap_large,ta_change_u&o=-change";
      const stocks = await this.fetchFromUrl(url);
      console.log(`[Finviz] Fetched ${stocks.length} large cap movers`);
      return stocks.filter(s => s.marketCap > 100000000000); // 100B+
    } catch (error) {
      console.error("[Finviz] Large cap fetch failed:", error);
      return [];
    }
  }

  // RE-ENTRY pack: Low volatility, stable stocks
  async fetchLowVolatilityStocks(): Promise<Stock[]> {
    try {
      // Mega cap stocks with small daily moves
      const url = "https://finviz.com/screener.ashx?v=111&f=cap_mega&o=change";
      const stocks = await this.fetchFromUrl(url);
      console.log(`[Finviz] Fetched ${stocks.length} mega cap stocks`);
      // Filter for small daily moves (stable)
      return stocks.filter(s => Math.abs(s.changePercent) < 2);
    } catch (error) {
      console.error("[Finviz] Low volatility fetch failed:", error);
      return [];
    }
  }

  // LANDING pack: Pullback stocks - down with volume (dip buying opportunities)
  async fetchPullbackStocks(): Promise<Stock[]> {
    try {
      // Stocks down with high volume - potential bounce plays
      const url = "https://finviz.com/screener.ashx?v=111&f=sh_avgvol_o500,ta_change_d&o=change";
      const stocks = await this.fetchFromUrl(url);
      console.log(`[Finviz] Fetched ${stocks.length} pullback stocks`);
      // Return stocks that are down (any negative change) - sorted by most down first
      const pullbacks = stocks.filter(s => s.changePercent < 0);
      console.log(`[Finviz] Filtered to ${pullbacks.length} stocks with negative change`);
      return pullbacks;
    } catch (error) {
      console.error("[Finviz] Pullback fetch failed:", error);
      return [];
    }
  }

  private async fetchFromUrl(url: string): Promise<Stock[]> {
    const headers: Record<string, string> = {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      "Accept": "text/html,application/xhtml+xml",
      "Referer": "https://finviz.com/"
    };

    if (this.apiKey) {
      headers["Cookie"] = `api_token=${this.apiKey}`;
    }

    const response = await fetch(url, { headers });
    if (!response.ok) return [];

    const html = await response.text();
    return this.parseScreenerHtml(html);
  }

  clearCache(): void {
    this.cachedStocks = [];
    this.lastFetch = 0;
  }

  // Fetch weekly performance for specific symbols
  async fetchWeeklyPerformance(symbols: string[]): Promise<Map<string, number>> {
    const weeklyData = new Map<string, number>();
    if (symbols.length === 0) return weeklyData;

    try {
      // Use performance view (v=141) with ticker filter
      const tickerList = symbols.slice(0, 20).join(','); // Limit to 20 symbols
      const url = `https://finviz.com/screener.ashx?v=141&t=${tickerList}`;
      
      const headers: Record<string, string> = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "text/html,application/xhtml+xml",
        "Referer": "https://finviz.com/"
      };

      if (this.apiKey) {
        headers["Cookie"] = `api_token=${this.apiKey}`;
      }

      console.log(`[Finviz] Fetching weekly performance for ${symbols.length} symbols`);
      const response = await fetch(url, { headers });
      
      if (!response.ok) {
        console.error("[Finviz] Weekly performance fetch failed:", response.status);
        return weeklyData;
      }

      const html = await response.text();
      
      // Parse weekly performance from the HTML
      // Performance view columns: Ticker, Perf Week, Perf Month, Perf Quart, Perf Half, Perf Year, Perf YTD, ...
      const cleanHtml = html.replace(/\n/g, ' ').replace(/\s+/g, ' ');
      
      // Find rows with stock data
      const rowRegex = /<tr[^>]*>(.*?)<\/tr>/gi;
      let match;
      
      while ((match = rowRegex.exec(cleanHtml)) !== null) {
        const rowHtml = match[1];
        
        // Check if this row contains a ticker with tab-link
        const tickerMatch = rowHtml.match(/class="[^"]*tab-link[^"]*"[^>]*>([A-Z]{1,5})<\/a>/i);
        if (!tickerMatch) continue;
        
        const ticker = tickerMatch[1];
        if (!symbols.includes(ticker)) continue;
        
        // Extract all cell contents
        const tdRegex = /<td[^>]*>(.*?)<\/td>/gi;
        const cells: string[] = [];
        let tdMatch;
        
        while ((tdMatch = tdRegex.exec(rowHtml)) !== null) {
          let text = tdMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
          cells.push(text);
        }
        
        // In performance view, week performance is typically the 2nd or 3rd column after ticker
        // Look for percentage values
        for (const cell of cells) {
          const weekMatch = cell.match(/^(-?\d+\.?\d*)%$/);
          if (weekMatch) {
            const weekPerf = parseFloat(weekMatch[1]);
            if (!isNaN(weekPerf)) {
              weeklyData.set(ticker, weekPerf);
              break; // First percentage is usually weekly
            }
          }
        }
      }
      
      console.log(`[Finviz] Found weekly performance for ${weeklyData.size} symbols`);
      return weeklyData;
    } catch (error) {
      console.error("[Finviz] Weekly performance error:", error);
      return weeklyData;
    }
  }
}

export const finvizService = new FinvizService();
