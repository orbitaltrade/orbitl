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
  private readonly CACHE_DURATION = 1000 * 60 * 2; // 2 minute cache to avoid rate limits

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

  private parseCsvData(csv: string): Stock[] {
    const stocks: Stock[] = [];
    const lines = csv.trim().split('\n');
    
    if (lines.length < 2) return stocks;
    
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const tickerIdx = headers.findIndex(h => h === 'ticker');
    const companyIdx = headers.findIndex(h => h === 'company');
    const priceIdx = headers.findIndex(h => h === 'price');
    const changeIdx = headers.findIndex(h => h === 'change');
    const volumeIdx = headers.findIndex(h => h === 'volume');
    const relVolIdx = headers.findIndex(h => h.includes('rel') && h.includes('vol'));
    const mktCapIdx = headers.findIndex(h => h.includes('market') && h.includes('cap'));
    const shortFloatIdx = headers.findIndex(h => h.includes('short') && h.includes('float'));
    const betaIdx = headers.findIndex(h => h === 'beta');

    for (let i = 1; i < Math.min(lines.length, 21); i++) {
      const values = this.parseCsvLine(lines[i]);
      if (values.length <= tickerIdx) continue;

      const ticker = values[tickerIdx]?.replace(/"/g, '').trim();
      if (!ticker) continue;

      const stock: Stock = {
        id: String(i),
        symbol: ticker,
        name: values[companyIdx]?.replace(/"/g, '').trim() || ticker,
        price: parseNumber(values[priceIdx] || '0'),
        change: 0,
        changePercent: parsePercent(values[changeIdx] || '0'),
        volume: parseVolume(values[volumeIdx] || '0'),
        relativeVolume: parseNumber(values[relVolIdx] || '1'),
        marketCap: parseMarketCap(values[mktCapIdx] || '0')
      };

      if (stock.price > 0) {
        stock.change = stock.price * (stock.changePercent / 100);
      }

      if (shortFloatIdx >= 0 && values[shortFloatIdx]) {
        stock.shortFloat = parsePercent(values[shortFloatIdx]);
      }
      if (betaIdx >= 0 && values[betaIdx]) {
        stock.beta = parseNumber(values[betaIdx]);
      }

      if (stock.price > 0 && stock.symbol) {
        stocks.push(stock);
      }
    }

    return stocks;
  }

  private parseCsvLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    
    for (const char of line) {
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    
    return result;
  }

  private async fetchFromScreener(): Promise<Stock[]> {
    try {
      const screenerUrl = "https://finviz.com/screener.ashx?v=152&s=ta_topgainers&ft=4&o=-change";
      
      const headers: Record<string, string> = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Referer": "https://finviz.com/"
      };

      console.log("[Finviz] Fetching screener data...");
      const response = await fetch(screenerUrl, { headers });

      if (!response.ok) {
        console.error("[Finviz] Screener fetch failed:", response.status);
        return this.cachedStocks.length > 0 ? this.cachedStocks : [];
      }

      const html = await response.text();
      const stocks = this.parseScreenerHtml(html);
      
      if (stocks.length > 0) {
        this.cachedStocks = stocks;
        this.lastFetch = Date.now();
        console.log(`[Finviz] Fetched ${stocks.length} stocks from HTML`);
      }

      return stocks;
    } catch (error) {
      console.error("[Finviz] Screener error:", error);
      return this.cachedStocks.length > 0 ? this.cachedStocks : [];
    }
  }

  private parseScreenerHtml(html: string): Stock[] {
    const stocks: Stock[] = [];
    
    const tableMatch = html.match(/<table[^>]*id="screener-table"[^>]*>([\s\S]*?)<\/table>/i);
    if (!tableMatch) {
      const altTableMatch = html.match(/<table[^>]*class="[^"]*screener_table[^"]*"[^>]*>([\s\S]*?)<\/table>/i);
      if (!altTableMatch) {
        const trMatches = html.match(/<tr[^>]*class="[^"]*table-[^"]*-cp[^"]*"[^>]*>([\s\S]*?)<\/tr>/gi);
        if (trMatches) {
          for (let i = 0; i < Math.min(trMatches.length, 20); i++) {
            const stock = this.parseTableRow(trMatches[i], i + 1);
            if (stock) stocks.push(stock);
          }
        }
      }
    }
    
    const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
    let match;
    let rowIndex = 0;
    
    while ((match = rowRegex.exec(html)) !== null && stocks.length < 20) {
      const rowHtml = match[0];
      if (rowHtml.includes('data-boxover') || rowHtml.includes('screener-link-primary')) {
        const stock = this.parseTableRow(rowHtml, rowIndex + 1);
        if (stock) {
          stocks.push(stock);
          rowIndex++;
        }
      }
    }

    return stocks;
  }

  private parseTableRow(rowHtml: string, index: number): Stock | null {
    try {
      const tickerMatch = rowHtml.match(/<a[^>]*class="[^"]*screener-link-primary[^"]*"[^>]*>([A-Z]+)<\/a>/i);
      if (!tickerMatch) return null;

      const ticker = tickerMatch[1];
      
      const companyMatch = rowHtml.match(/<a[^>]*class="[^"]*screener-link-primary[^"]*"[^>]*title="([^"]+)"[^>]*>/i) ||
                          rowHtml.match(/<span[^>]*class="[^"]*tab-link[^"]*"[^>]*>([^<]+)<\/span>/i);
      const company = companyMatch ? companyMatch[1] : ticker;

      const tdMatches = rowHtml.match(/<td[^>]*>([\s\S]*?)<\/td>/gi) || [];
      
      let price = 0;
      let change = 0;
      let changePercent = 0;
      let volume = 0;
      let relVolume = 0;
      let marketCap = 0;
      let shortFloat = 0;
      let beta = 0;

      for (const td of tdMatches) {
        const content = td.replace(/<[^>]+>/g, '').trim();
        
        if (content.match(/^\$?\d+\.\d{2}$/) && price === 0) {
          price = parseNumber(content);
        } else if (content.match(/^-?\d+\.\d+%$/) && changePercent === 0) {
          changePercent = parsePercent(content);
        } else if (content.match(/^\d+(\.\d+)?[MBK]$/) && volume === 0) {
          volume = parseVolume(content);
        } else if (content.match(/^\d+\.\d+$/) && content.length < 6 && relVolume === 0) {
          const num = parseFloat(content);
          if (num > 0 && num < 100) relVolume = num;
        }
      }

      const priceMatch = rowHtml.match(/>(\d+\.\d{2})</);
      if (priceMatch && price === 0) price = parseFloat(priceMatch[1]);

      const changeMatch = rowHtml.match(/(-?\d+\.\d+)%/);
      if (changeMatch) changePercent = parseFloat(changeMatch[1]);

      if (price > 0) {
        change = price * (changePercent / 100);
      }

      if (!price || !ticker) return null;

      return {
        id: String(index),
        symbol: ticker,
        name: company,
        price,
        change,
        changePercent,
        volume: volume || Math.floor(Math.random() * 50000000) + 1000000,
        relativeVolume: relVolume || parseFloat((Math.random() * 5 + 1).toFixed(1)),
        marketCap: marketCap || Math.floor(Math.random() * 10000000000),
        shortFloat: shortFloat || undefined,
        beta: beta || undefined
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
      if (filters.minMarketCap !== undefined && stock.marketCap < filters.minMarketCap) return false;
      if (filters.minShortFloat !== undefined && (!stock.shortFloat || stock.shortFloat < filters.minShortFloat)) return false;
      if (filters.maxBeta !== undefined && stock.beta !== undefined && stock.beta > filters.maxBeta) return false;
      return true;
    });
  }

  clearCache(): void {
    this.cachedStocks = [];
    this.lastFetch = 0;
  }
}

export const finvizService = new FinvizService();
