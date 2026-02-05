import { randomUUID } from "crypto";
import { db } from "./db";
import { watchlist as watchlistTable, trades as tradesTable, portfolio as portfolioTable, positions as positionsTable, priceAlerts as priceAlertsTable, missionControlSlots as missionControlSlotsTable } from "@shared/schema";
import { eq, desc, and } from "drizzle-orm";
import type { 
  Stock, 
  MissionPack, 
  WatchlistItem, 
  SimulatedTrade,
  Position,
  AiInsight,
  MarketStatus,
  MarketPhase,
  PriceAlert,
  MissionControlSlot,
  MissionControlSlotWithStock
} from "@shared/schema";
import { finnhubService } from "./finnhub";
import { finvizService } from "./finviz";

export interface Portfolio {
  id: string;
  balance: number;
  initialBalance: number;
  bustAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PriceAlertWithStock extends PriceAlert {
  stock: Stock;
}

export interface IStorage {
  getMarketStatus(): Promise<MarketStatus>;
  getMissionPacks(): Promise<MissionPack[]>;
  getStocks(packId: string | null): Promise<Stock[]>;
  getStock(id: string): Promise<Stock | undefined>;
  
  getWatchlist(): Promise<WatchlistItem[]>;
  addToWatchlist(stockId: string): Promise<WatchlistItem>;
  removeFromWatchlist(id: string): Promise<void>;
  clearWatchlist(userId: string): Promise<void>;
  
  getPositions(): Promise<Position[]>;
  openPosition(stockId: string, type: "long" | "short", shares: number): Promise<Position>;
  closePosition(id: string): Promise<SimulatedTrade>;
  
  getTrades(): Promise<SimulatedTrade[]>;
  
  getPortfolio(): Promise<Portfolio>;
  resetPortfolio(initialBalance?: number): Promise<Portfolio>;
  
  getInsight(stockId: string): Promise<AiInsight>;
  getInsightBySymbol(symbol: string): Promise<AiInsight>;
  
  // Price alerts
  getPriceAlerts(userId: string): Promise<PriceAlertWithStock[]>;
  createPriceAlert(stockId: string, targetPrice: number, direction: "above" | "below", userId: string): Promise<PriceAlert>;
  deletePriceAlert(id: string, userId: string): Promise<void>;
  checkAndTriggerAlerts(): Promise<PriceAlert[]>;
  
  // Mission Control slots
  getMissionControlSlots(userId: string): Promise<MissionControlSlotWithStock[]>;
  setMissionControlSlot(userId: string, position: number, stockSymbol: string): Promise<MissionControlSlot>;
  removeMissionControlSlot(userId: string, position: number): Promise<void>;
  clearMissionControl(userId: string): Promise<void>;
}

// Demo mode: allows cycling through phases for testing
let demoPhaseOverride: MarketPhase | null = null;

export function setDemoPhase(phase: MarketPhase | null): void {
  demoPhaseOverride = phase;
}

export function cycleDemoPhase(): MarketPhase {
  const phases: MarketPhase[] = ["closed", "fueling", "liftoff", "orbit", "reentry"];
  const currentIndex = demoPhaseOverride ? phases.indexOf(demoPhaseOverride) : -1;
  const nextIndex = (currentIndex + 1) % phases.length;
  demoPhaseOverride = phases[nextIndex];
  return demoPhaseOverride;
}

function getMarketPhase(): MarketPhase {
  // If demo override is set, use it
  if (demoPhaseOverride !== null) {
    return demoPhaseOverride;
  }
  
  const now = new Date();
  
  // Use formatToParts for reliable parsing across locales
  const etFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    weekday: 'short',
    hour: 'numeric',
    minute: 'numeric',
    hour12: false
  });
  
  const parts = etFormatter.formatToParts(now);
  const getPart = (type: string) => parts.find(p => p.type === type)?.value || '';
  
  const etDay = getPart('weekday');
  const hours = parseInt(getPart('hour'), 10);
  const minutes = parseInt(getPart('minute'), 10);
  
  // Check if weekend (market closed)
  if (etDay === 'Sat' || etDay === 'Sun') {
    return "closed";
  }
  
  const totalMinutes = hours * 60 + minutes;

  const preMarketStart = 4 * 60;
  const marketOpen = 9 * 60 + 30;
  const midDay = 10 * 60 + 30;
  const reentryStart = 15 * 60 + 30; // 3:30 PM - 30 min before close
  const marketClose = 16 * 60;

  if (totalMinutes >= preMarketStart && totalMinutes < marketOpen) {
    return "fueling";
  } else if (totalMinutes >= marketOpen && totalMinutes < midDay) {
    return "liftoff";
  } else if (totalMinutes >= midDay && totalMinutes < reentryStart) {
    return "orbit";
  } else if (totalMinutes >= reentryStart && totalMinutes < marketClose) {
    return "reentry";
  } else {
    return "closed";
  }
}

function getPhaseDetails(phase: MarketPhase): Omit<MarketStatus, "phase"> {
  switch (phase) {
    case "fueling":
      return {
        statusText: "Scanning for Gaps",
        description: "Pre-market analysis in progress. Build your watchlist before the bell.",
        timeRemaining: getTimeUntilMarketOpen(),
        actionsEnabled: { watchlist: true, trade: false }
      };
    case "liftoff":
      return {
        statusText: "Volatility Live",
        description: "Market is open! Catch the momentum with breakout plays.",
        timeRemaining: getTimeUntilMarketClose(),
        actionsEnabled: { watchlist: true, trade: true }
      };
    case "orbit":
      return {
        statusText: "Stabilization",
        description: "Mid-day trading. Look for trend followers and VWAP holds.",
        timeRemaining: getTimeUntilMarketClose(),
        actionsEnabled: { watchlist: true, trade: true }
      };
    case "reentry":
      return {
        statusText: "Re-Entry",
        description: "Final 30 minutes! Lock in gains or prepare for power hour plays.",
        timeRemaining: getTimeUntilMarketClose(),
        actionsEnabled: { watchlist: true, trade: true }
      };
    case "closed":
      return {
        statusText: "Mission Standby",
        description: "Review your mission report. Markets reopen at 9:30 AM ET.",
        timeRemaining: getTimeUntilMarketOpen(),
        actionsEnabled: { watchlist: false, trade: false }
      };
  }
}

function getTimeUntilMarketClose(): string {
  const now = new Date();
  const etFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  
  const parts = etFormatter.formatToParts(now);
  const getPart = (type: string) => parts.find(p => p.type === type)?.value || '0';
  
  const etYear = parseInt(getPart('year'));
  const etMonth = parseInt(getPart('month')) - 1;
  const etDay = parseInt(getPart('day'));
  const etHour = parseInt(getPart('hour'));
  const etMinute = parseInt(getPart('minute'));
  const etSecond = parseInt(getPart('second'));
  
  const marketCloseHour = 16;
  const marketCloseMinute = 0;
  
  const nowET = new Date(etYear, etMonth, etDay, etHour, etMinute, etSecond);
  const closeET = new Date(etYear, etMonth, etDay, marketCloseHour, marketCloseMinute, 0);
  
  let diff = closeET.getTime() - nowET.getTime();
  
  if (diff <= 0) {
    return "00:00:00";
  }
  
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);
  
  return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}

function getTimeUntilMarketOpen(): string {
  const now = new Date();
  const etFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  
  const parts = etFormatter.formatToParts(now);
  const getPart = (type: string) => parts.find(p => p.type === type)?.value || '0';
  
  const etYear = parseInt(getPart('year'));
  const etMonth = parseInt(getPart('month')) - 1;
  const etDay = parseInt(getPart('day'));
  const etHour = parseInt(getPart('hour'));
  const etMinute = parseInt(getPart('minute'));
  const etSecond = parseInt(getPart('second'));
  const etDayOfWeek = new Date(etYear, etMonth, etDay).getDay();
  
  const marketOpenHour = 9;
  const marketOpenMinute = 30;
  
  let daysToAdd = 0;
  
  if (etDayOfWeek === 0) {
    daysToAdd = 1;
  } else if (etDayOfWeek === 6) {
    daysToAdd = 2;
  } else if (etHour >= 16 || (etHour === 15 && etMinute >= 30)) {
    if (etDayOfWeek === 5) {
      daysToAdd = 3;
    } else {
      daysToAdd = 1;
    }
  }
  
  const nowET = new Date(etYear, etMonth, etDay, etHour, etMinute, etSecond);
  const openET = new Date(etYear, etMonth, etDay + daysToAdd, marketOpenHour, marketOpenMinute, 0);
  
  let diff = openET.getTime() - nowET.getTime();
  
  if (diff <= 0) {
    return "00:00:00";
  }
  
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);
  
  return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}

function getTimeUntil(targetHour: number, targetMinute: number, nextDay = false): string {
  const now = new Date();
  const target = new Date(now);
  target.setHours(targetHour, targetMinute, 0, 0);
  
  if (nextDay || target <= now) {
    target.setDate(target.getDate() + 1);
  }
  
  const diff = target.getTime() - now.getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);
  
  return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}

const MOCK_STOCKS: Stock[] = [
  { id: "1", symbol: "TIRX", name: "Tiran Therapeutics", price: 4.87, change: 12.45, changePercent: 342.5, volume: 45000000, relativeVolume: 8.5, marketCap: 125000000, shortFloat: 35, news: "Merger announcement" },
  { id: "2", symbol: "FEED", name: "AgriTech Foods Inc", price: 2.34, change: 1.89, changePercent: 423.8, volume: 78000000, relativeVolume: 12.3, marketCap: 89000000, shortFloat: 28, news: "FDA approval" },
  { id: "3", symbol: "NVDA", name: "NVIDIA Corporation", price: 875.32, change: 45.67, changePercent: 5.5, volume: 52000000, relativeVolume: 2.8, marketCap: 2150000000000, beta: 1.7 },
  { id: "4", symbol: "TSLA", name: "Tesla Inc", price: 245.89, change: 12.34, changePercent: 5.3, volume: 89000000, relativeVolume: 3.1, marketCap: 780000000000, beta: 2.0 },
  { id: "5", symbol: "AAPL", name: "Apple Inc", price: 189.45, change: 2.34, changePercent: 1.25, volume: 67000000, relativeVolume: 1.5, marketCap: 2950000000000, beta: 1.2 },
  { id: "6", symbol: "SPCE", name: "Virgin Galactic Holdings", price: 1.87, change: 0.45, changePercent: 31.7, volume: 35000000, relativeVolume: 5.2, marketCap: 450000000, shortFloat: 42 },
  { id: "7", symbol: "GME", name: "GameStop Corp", price: 23.45, change: 4.56, changePercent: 24.1, volume: 28000000, relativeVolume: 6.8, marketCap: 7200000000, shortFloat: 25 },
  { id: "8", symbol: "AMC", name: "AMC Entertainment", price: 5.67, change: 0.89, changePercent: 18.6, volume: 42000000, relativeVolume: 4.5, marketCap: 2800000000, shortFloat: 22 },
  { id: "9", symbol: "PG", name: "Procter & Gamble", price: 162.34, change: 1.23, changePercent: 0.76, volume: 8000000, relativeVolume: 0.9, marketCap: 385000000000, beta: 0.4 },
  { id: "10", symbol: "JNJ", name: "Johnson & Johnson", price: 156.78, change: 0.89, changePercent: 0.57, volume: 6500000, relativeVolume: 0.8, marketCap: 378000000000, beta: 0.5 },
  { id: "11", symbol: "AMD", name: "Advanced Micro Devices", price: 178.92, change: 8.45, changePercent: 4.95, volume: 48000000, relativeVolume: 2.1, marketCap: 289000000000, beta: 1.8 },
  { id: "12", symbol: "META", name: "Meta Platforms", price: 512.34, change: 15.67, changePercent: 3.15, volume: 32000000, relativeVolume: 1.8, marketCap: 1350000000000, beta: 1.3 },
  { id: "13", symbol: "GOOGL", name: "Alphabet Inc", price: 175.89, change: 4.23, changePercent: 2.47, volume: 28000000, relativeVolume: 1.5, marketCap: 2180000000000, beta: 1.1 },
  { id: "14", symbol: "MSFT", name: "Microsoft Corp", price: 425.67, change: 8.90, changePercent: 2.14, volume: 25000000, relativeVolume: 1.3, marketCap: 3150000000000, beta: 0.9 },
  { id: "15", symbol: "AMZN", name: "Amazon.com Inc", price: 198.45, change: 5.67, changePercent: 2.94, volume: 45000000, relativeVolume: 1.6, marketCap: 2050000000000, beta: 1.2 },
  { id: "16", symbol: "PLTR", name: "Palantir Technologies", price: 24.56, change: 2.34, changePercent: 10.53, volume: 65000000, relativeVolume: 3.2, marketCap: 54000000000, beta: 2.1 },
  { id: "17", symbol: "SOFI", name: "SoFi Technologies", price: 8.92, change: 0.78, changePercent: 9.58, volume: 38000000, relativeVolume: 2.8, marketCap: 9200000000, shortFloat: 12 },
  { id: "18", symbol: "NIO", name: "NIO Inc", price: 5.23, change: 0.45, changePercent: 9.41, volume: 52000000, relativeVolume: 2.4, marketCap: 10500000000, beta: 1.9 },
  { id: "19", symbol: "COIN", name: "Coinbase Global", price: 245.78, change: 18.90, changePercent: 8.33, volume: 12000000, relativeVolume: 2.5, marketCap: 62000000000, beta: 3.2 },
  { id: "20", symbol: "RIVN", name: "Rivian Automotive", price: 12.45, change: 0.89, changePercent: 7.69, volume: 28000000, relativeVolume: 1.9, marketCap: 12500000000, beta: 2.4 },
];

const MISSION_PACKS: MissionPack[] = [
  {
    id: "preflight",
    name: "PRE-FLIGHT",
    subtitle: "Pre-Market Movers",
    description: "Biggest pre-market gainers and losers before the opening bell.",
    algorithm: "Top movers by percentage change in pre-market session",
    icon: "sunrise",
    color: "amber",
    level: 0
  },
  {
    id: "lotto",
    name: "LIFT-OFF",
    subtitle: "Under $5",
    description: "High-risk plays for traders with small accounts looking for massive percentage gains.",
    algorithm: "Stocks under $5 with volume over 500K and up more than 3%",
    icon: "rocket",
    color: "amber",
    level: 1
  },
  {
    id: "bluechip",
    name: "ACCELERATE",
    subtitle: "High Float Rotation",
    description: "Potential squeeze candidates with high short interest and increasing price.",
    algorithm: "Short interest over 20% with rising price action",
    icon: "zap",
    color: "emerald",
    level: 2
  },
  {
    id: "squeeze",
    name: "ORBIT",
    subtitle: "Big Tech",
    description: "Safer trades on NVDA, TSLA, or AAPL when they are moving fast.",
    algorithm: "Large caps over $200B with 2x normal volume",
    icon: "orbit",
    color: "blue",
    level: 3
  },
  {
    id: "safe",
    name: "RE-ENTRY",
    subtitle: "Slow & Steady",
    description: "Low volatility stocks with steady uptrends for risk-averse beginners.",
    algorithm: "Low volatility stocks in steady uptrends",
    icon: "parachute",
    color: "rose",
    level: 4
  },
  {
    id: "landing",
    name: "LANDING",
    subtitle: "Dip Buyers",
    description: "Stocks pulling back after a recent run - potential bounce plays.",
    algorithm: "Down 5-15% from recent highs with strong volume",
    icon: "arrow-down-circle",
    color: "cyan",
    level: 2
  }
];

const AI_INSIGHTS: Record<string, AiInsight> = {
  "1": {
    stockSymbol: "TIRX",
    stockName: "Tiran Therapeutics",
    message: "It is up 342% on news of a merger announcement with a major pharmaceutical company. Low float causing explosive moves.",
    sentiment: "bullish",
    warning: "Volume is fading, this may be nearing its peak. Consider taking profits."
  },
  "2": {
    stockSymbol: "FEED",
    stockName: "AgriTech Foods Inc",
    message: "FDA fast-track approval announced this morning. This is a classic gap-and-go setup with massive relative volume.",
    sentiment: "bullish",
    warning: "Extended from VWAP. Wait for a pullback entry or manage risk tightly."
  },
  "3": {
    stockSymbol: "NVDA",
    stockName: "NVIDIA Corporation",
    message: "Breaking out on AI chip demand news. Institutional buying pressure is strong with relative volume at 2.8x.",
    sentiment: "bullish"
  },
  "4": {
    stockSymbol: "TSLA",
    stockName: "Tesla Inc",
    message: "Strong momentum following production numbers beat. Watch the $250 resistance level for potential breakout.",
    sentiment: "bullish"
  },
  "7": {
    stockSymbol: "GME",
    stockName: "GameStop Corp",
    message: "High short interest with renewed retail interest. Classic squeeze setup forming with increasing volume.",
    sentiment: "bullish",
    warning: "Extremely volatile. Position size accordingly."
  }
};

const DEFAULT_BALANCE = 10000;

export class MemStorage implements IStorage {
  private watchlist: Map<string, WatchlistItem> = new Map();

  async getMarketStatus(): Promise<MarketStatus> {
    const phase = getMarketPhase();
    return {
      phase,
      ...getPhaseDetails(phase)
    };
  }

  async getMissionPacks(): Promise<MissionPack[]> {
    return MISSION_PACKS;
  }

  async getStocks(packId: string | null): Promise<Stock[]> {
    // Use Finviz as primary data source - faster and more reliable
    const finvizStocks = await finvizService.fetchTopGainers();
    
    // Subscribe Finviz stocks to Finnhub WebSocket for live price updates
    if (finvizStocks.length > 0) {
      const symbols = finvizStocks.slice(0, 20).map((s: Stock) => s.symbol);
      finnhubService.subscribeToSymbols(symbols);
    }
    
    // Fallback to Finnhub only if Finviz returns nothing
    const liveStocks = finvizStocks.length > 0 ? finvizStocks : await finnhubService.getStocks();
    
    // For preflight (PRE-FLIGHT), show biggest pre-market movers by absolute % change
    if (packId === "preflight") {
      try {
        console.log("[Storage] Fetching PRE-FLIGHT stocks from FinViz...");
        const finvizStocks = await finvizService.fetchByFilters({
          minVolume: 500000,
          minChange: 0  // Get all movers, we'll sort by absolute change
        });
        
        if (finvizStocks.length > 0) {
          console.log(`[Storage] Found ${finvizStocks.length} pre-market movers from FinViz`);
          
          // Subscribe discovered stocks to Finnhub WebSocket for real-time updates
          const symbols = finvizStocks.map((s: Stock) => s.symbol);
          finnhubService.subscribeToSymbols(symbols);
          
          // Sort by absolute change percentage (biggest movers first)
          const sortedStocks = finvizStocks.sort((a: Stock, b: Stock) => 
            Math.abs(b.changePercent) - Math.abs(a.changePercent)
          );
          
          return sortedStocks.slice(0, 15);
        }
      } catch (error) {
        console.log("[Storage] FinViz pre-market movers fetch failed, using fallback");
      }
      
      // Fallback: use live stocks sorted by absolute change
      return liveStocks
        .filter((s: Stock) => Math.abs(s.changePercent) >= 2)
        .sort((a: Stock, b: Stock) => Math.abs(b.changePercent) - Math.abs(a.changePercent))
        .slice(0, 15);
    }

    // For lotto (LIFT-OFF), use FinViz to get REAL top penny stock movers
    if (packId === "lotto") {
      try {
        // Use FinViz to fetch actual top gainers across ALL stocks
        console.log("[Storage] Fetching LIFT-OFF stocks from FinViz...");
        const finvizStocks = await finvizService.fetchByFilters({
          maxPrice: 5,
          minVolume: 100000,  // Lower volume requirement for penny stocks
          minChange: 10       // Only show stocks with 10%+ gains
        });
        
        if (finvizStocks.length > 0) {
          console.log(`[Storage] Found ${finvizStocks.length} penny stock movers from FinViz`);
          
          // Subscribe discovered stocks to Finnhub WebSocket for real-time updates
          const symbols = finvizStocks.map((s: Stock) => s.symbol);
          finnhubService.subscribeToSymbols(symbols);
          
          // Enhance with real-time Finnhub prices if available
          const enhancedStocks = finvizStocks.map((stock: Stock) => {
            const livePrice = finnhubService.getLastPrice(stock.symbol);
            if (livePrice && livePrice.price > 0) {
              // Calculate change based on live price
              const prevClose = stock.price / (1 + stock.changePercent / 100);
              const newChange = livePrice.price - prevClose;
              const newChangePercent = (newChange / prevClose) * 100;
              return {
                ...stock,
                price: livePrice.price,
                change: newChange,
                changePercent: newChangePercent,
                volume: livePrice.volume > 0 ? livePrice.volume : stock.volume
              };
            }
            return stock;
          });
          
          return enhancedStocks.sort((a: Stock, b: Stock) => b.changePercent - a.changePercent).slice(0, 15);
        }
        
        // Fallback: if FinViz fails, try top gainers without price filter
        const allGainers = await finvizService.fetchTopGainers();
        const pennyGainers = allGainers.filter((s: Stock) => s.price < 5 && s.price > 0.5);
        if (pennyGainers.length > 0) {
          // Subscribe these too
          finnhubService.subscribeToSymbols(pennyGainers.map((s: Stock) => s.symbol));
          return pennyGainers.sort((a: Stock, b: Stock) => b.changePercent - a.changePercent).slice(0, 15);
        }
      } catch (error) {
        console.error("[Storage] FinViz fetch failed:", error);
      }
      
      // Ultimate fallback: use Finnhub data
      const lottoStocks = liveStocks.filter((s: Stock) => 
        s.price < 5 && s.price > 0.5 && s.changePercent >= 3 && s.volume > 500000
      );
      return lottoStocks.sort((a: Stock, b: Stock) => b.changePercent - a.changePercent).slice(0, 10);
    }
    
    if (!packId) return liveStocks;

    // Helper to enhance FinViz stocks with real-time Finnhub data
    const enhanceWithFinnhub = (stocks: Stock[]): Stock[] => {
      // Subscribe discovered stocks to Finnhub WebSocket
      const symbols = stocks.map((s: Stock) => s.symbol);
      finnhubService.subscribeToSymbols(symbols);
      
      return stocks.map((stock: Stock) => {
        const livePrice = finnhubService.getLastPrice(stock.symbol);
        if (livePrice && livePrice.price > 0) {
          const prevClose = stock.price / (1 + stock.changePercent / 100);
          const newChange = livePrice.price - prevClose;
          const newChangePercent = (newChange / prevClose) * 100;
          return {
            ...stock,
            price: livePrice.price,
            change: newChange,
            changePercent: newChangePercent,
            volume: livePrice.volume > 0 ? livePrice.volume : stock.volume
          };
        }
        return stock;
      });
    };

    switch (packId) {
      case "bluechip": {
        // ACCELERATE: High volume movers - unusual activity
        try {
          console.log("[Storage] Fetching ACCELERATE stocks from FinViz...");
          const finvizStocks = await finvizService.fetchHighVolumeMoves();
          if (finvizStocks.length > 0) {
            console.log(`[Storage] Found ${finvizStocks.length} high volume movers from FinViz`);
            const enhanced = enhanceWithFinnhub(finvizStocks);
            return enhanced.sort((a: Stock, b: Stock) => b.changePercent - a.changePercent).slice(0, 15);
          }
        } catch (error) {
          console.error("[Storage] FinViz ACCELERATE fetch failed:", error);
        }
        // Fallback to Finnhub
        const accelerateStocks = liveStocks.filter((s: Stock) => 
          s.relativeVolume > 2 && s.changePercent > 3
        );
        return accelerateStocks.sort((a: Stock, b: Stock) => 
          (b.relativeVolume * b.changePercent) - (a.relativeVolume * a.changePercent)
        ).slice(0, 10);
      }
      case "squeeze": {
        // ORBIT: Big Tech - Large cap stocks with momentum
        try {
          console.log("[Storage] Fetching ORBIT stocks from FinViz...");
          const finvizStocks = await finvizService.fetchLargeCapMovers();
          if (finvizStocks.length > 0) {
            console.log(`[Storage] Found ${finvizStocks.length} large cap movers from FinViz`);
            const enhanced = enhanceWithFinnhub(finvizStocks);
            return enhanced.sort((a: Stock, b: Stock) => b.changePercent - a.changePercent).slice(0, 15);
          }
        } catch (error) {
          console.error("[Storage] FinViz ORBIT fetch failed:", error);
        }
        // Fallback to Finnhub
        let bigTech = liveStocks.filter((s: Stock) => s.marketCap > 200000000000 && s.relativeVolume > 1.5);
        if (bigTech.length === 0) {
          bigTech = liveStocks.filter((s: Stock) => s.marketCap > 100000000000);
        }
        return bigTech.sort((a: Stock, b: Stock) => b.relativeVolume - a.relativeVolume).slice(0, 10);
      }
      case "safe": {
        // RE-ENTRY: Low volatility, stable mega-cap stocks
        try {
          console.log("[Storage] Fetching RE-ENTRY stocks from FinViz...");
          const finvizStocks = await finvizService.fetchLowVolatilityStocks();
          if (finvizStocks.length > 0) {
            console.log(`[Storage] Found ${finvizStocks.length} stable stocks from FinViz`);
            const enhanced = enhanceWithFinnhub(finvizStocks);
            return enhanced.sort((a: Stock, b: Stock) => 
              Math.abs(a.changePercent) - Math.abs(b.changePercent)
            ).slice(0, 15);
          }
        } catch (error) {
          console.error("[Storage] FinViz RE-ENTRY fetch failed:", error);
        }
        // Fallback to Finnhub
        const safeStocks = liveStocks.filter((s: Stock) => 
          s.marketCap > 100000000000 && Math.abs(s.changePercent) < 2
        );
        return safeStocks.sort((a: Stock, b: Stock) => 
          Math.abs(a.changePercent) - Math.abs(b.changePercent)
        ).slice(0, 10);
      }
      case "landing": {
        // LANDING: Dip buyers - stocks pulling back with volume (potential bounce plays)
        try {
          console.log("[Storage] Fetching LANDING stocks from FinViz...");
          const finvizStocks = await finvizService.fetchPullbackStocks();
          if (finvizStocks.length > 0) {
            console.log(`[Storage] Found ${finvizStocks.length} pullback stocks from FinViz`);
            const enhanced = enhanceWithFinnhub(finvizStocks);
            // Sort by change (most negative first - biggest dips)
            return enhanced.sort((a: Stock, b: Stock) => a.changePercent - b.changePercent).slice(0, 15);
          }
        } catch (error) {
          console.error("[Storage] FinViz LANDING fetch failed:", error);
        }
        // Fallback to Finnhub - stocks down 5-15% with high volume
        const pullbackStocks = liveStocks.filter((s: Stock) => 
          s.changePercent <= -5 && s.changePercent >= -15 && s.relativeVolume > 1.5
        );
        return pullbackStocks.sort((a: Stock, b: Stock) => a.changePercent - b.changePercent).slice(0, 10);
      }
      default:
        return liveStocks;
    }
  }

  async getStock(id: string): Promise<Stock | undefined> {
    // Try Finviz first
    const finvizStocks = await finvizService.fetchTopGainers();
    const finvizMatch = finvizStocks.find(s => s.id === id) || finvizStocks.find(s => s.symbol === id);
    if (finvizMatch) return finvizMatch;
    
    // Fallback to Finnhub for individual stock lookup
    const liveStocks = await finnhubService.getStocks();
    const liveMatch = liveStocks.find(s => s.id === id) || liveStocks.find(s => s.symbol === id);
    if (liveMatch) return liveMatch;
    
    // Try direct quote from Finnhub
    const quote = await finnhubService.getQuote(id);
    return quote || undefined;
  }

  private async getStockList(): Promise<Stock[]> {
    // Use Finviz as primary source
    const finvizStocks = await finvizService.fetchTopGainers();
    if (finvizStocks.length > 0) return finvizStocks;
    return await finnhubService.getStocks();
  }

  async getWatchlist(): Promise<WatchlistItem[]> {
    const rows = await db.select().from(watchlistTable);
    const stocks = await this.getStockList();
    const items: WatchlistItem[] = [];
    for (const row of rows) {
      let stock = stocks.find(s => s.id === row.stockId || s.symbol === row.stockId);
      
      // If stock not in main list, try to fetch it individually (for searched stocks)
      if (!stock) {
        try {
          const fetchedStock = await finnhubService.getQuote(row.stockId);
          if (fetchedStock) {
            stock = fetchedStock;
          }
        } catch (e) {
          // Stock not found, skip this item
          continue;
        }
      }
      
      if (stock) {
        items.push({
          id: row.id,
          stockId: row.stockId,
          stock,
          addedAt: row.addedAt
        });
      }
    }
    return items;
  }

  async addToWatchlist(stockId: string): Promise<WatchlistItem> {
    const stocks = await this.getStockList();
    let stock = stocks.find(s => s.id === stockId || s.symbol === stockId);
    
    // If stock not in main list, try to fetch it individually (for searched stocks)
    if (!stock) {
      const fetchedStock = await finnhubService.getQuote(stockId);
      if (fetchedStock) {
        stock = fetchedStock;
      }
    }
    
    if (!stock) throw new Error("Stock not found");

    // Store by symbol (stable) rather than numeric ID (unstable)
    const symbolToStore = stock.symbol;

    const existing = await db.select().from(watchlistTable).where(eq(watchlistTable.stockId, symbolToStore));
    if (existing.length > 0) {
      return {
        id: existing[0].id,
        stockId: symbolToStore,
        stock,
        addedAt: existing[0].addedAt
      };
    }

    const id = randomUUID();
    const [inserted] = await db.insert(watchlistTable).values({
      id,
      stockId: symbolToStore
    }).returning();

    return {
      id: inserted.id,
      stockId: inserted.stockId,
      stock,
      addedAt: inserted.addedAt
    };
  }

  async removeFromWatchlist(id: string): Promise<void> {
    await db.delete(watchlistTable).where(eq(watchlistTable.id, id));
  }

  async clearWatchlist(_userId: string): Promise<void> {
    // Clear all watchlist items (single-user app - userId not stored in table)
    await db.delete(watchlistTable);
  }

  async getPositions(): Promise<Position[]> {
    const rows = await db.select().from(positionsTable).orderBy(desc(positionsTable.openedAt));
    const stocks = await this.getStockList();
    return rows.map(row => {
      const stock = stocks.find(s => s.id === row.stockId || s.symbol === row.stockSymbol);
      return {
        id: row.id,
        stockId: row.stockId,
        stock: stock || { id: row.stockId, symbol: row.stockSymbol, name: row.stockName, price: row.entryPrice, change: 0, changePercent: 0, volume: 0, relativeVolume: 0, marketCap: 0 },
        type: row.type as "long" | "short",
        shares: row.shares,
        entryPrice: row.entryPrice,
        openedAt: row.openedAt
      };
    });
  }

  async openPosition(stockId: string, type: "long" | "short", shares: number): Promise<Position> {
    const stocks = await this.getStockList();
    const stock = stocks.find(s => s.id === stockId || s.symbol === stockId);
    if (!stock) throw new Error("Stock not found");

    const portfolio = await this.getPortfolio();
    const positionCost = stock.price * shares;
    
    if (portfolio.balance < positionCost) {
      throw new Error("Insufficient balance");
    }

    const id = randomUUID();
    const openedAt = new Date();

    await db.insert(positionsTable).values({
      id,
      stockId,
      stockSymbol: stock.symbol,
      stockName: stock.name,
      type,
      shares,
      entryPrice: stock.price,
      openedAt
    });

    const newBalance = portfolio.balance - positionCost;
    await db.update(portfolioTable).set({ 
      balance: newBalance,
      updatedAt: new Date()
    }).where(eq(portfolioTable.id, portfolio.id));

    return {
      id,
      stockId,
      stock,
      type,
      shares,
      entryPrice: stock.price,
      openedAt
    };
  }

  async closePosition(id: string): Promise<SimulatedTrade> {
    const [position] = await db.select().from(positionsTable).where(eq(positionsTable.id, id));
    if (!position) throw new Error("Position not found");

    const stocks = await this.getStockList();
    const stock = stocks.find(s => s.id === position.stockId || s.symbol === position.stockSymbol);
    const currentPrice = stock ? stock.price : position.entryPrice;
    
    const pnl = position.type === "long"
      ? (currentPrice - position.entryPrice) * position.shares
      : (position.entryPrice - currentPrice) * position.shares;
    const pnlPercent = (pnl / (position.entryPrice * position.shares)) * 100;

    await db.delete(positionsTable).where(eq(positionsTable.id, id));

    const tradeId = randomUUID();
    const timestamp = new Date();

    await db.insert(tradesTable).values({
      id: tradeId,
      stockId: position.stockId,
      stockSymbol: position.stockSymbol,
      stockName: position.stockName,
      type: position.type === "long" ? "sell" : "buy",
      shares: position.shares,
      entryPrice: position.entryPrice,
      currentPrice,
      pnl,
      pnlPercent,
      timestamp
    });

    const portfolio = await this.getPortfolio();
    const proceeds = currentPrice * position.shares;
    const newBalance = portfolio.balance + proceeds;
    
    const updateData: { balance: number; updatedAt: Date; bustAt?: Date } = { 
      balance: newBalance,
      updatedAt: new Date()
    };
    
    if (newBalance <= 0) {
      updateData.bustAt = new Date();
    }
    
    await db.update(portfolioTable).set(updateData).where(eq(portfolioTable.id, portfolio.id));

    return {
      id: tradeId,
      stockId: position.stockId,
      stock: stock || { id: position.stockId, symbol: position.stockSymbol, name: position.stockName, price: currentPrice, change: 0, changePercent: 0, volume: 0, relativeVolume: 0, marketCap: 0 },
      type: position.type === "long" ? "sell" : "buy",
      shares: position.shares,
      entryPrice: position.entryPrice,
      currentPrice,
      pnl,
      pnlPercent,
      timestamp
    };
  }

  async getTrades(): Promise<SimulatedTrade[]> {
    const rows = await db.select().from(tradesTable).orderBy(desc(tradesTable.timestamp));
    const stocks = await this.getStockList();
    return rows.map(row => {
      const stock = stocks.find(s => s.id === row.stockId || s.symbol === row.stockSymbol);
      return {
        id: row.id,
        stockId: row.stockId,
        stock: stock || { id: row.stockId, symbol: row.stockSymbol, name: row.stockName, price: row.currentPrice, change: 0, changePercent: 0, volume: 0, relativeVolume: 0, marketCap: 0 },
        type: row.type as "buy" | "sell",
        shares: row.shares,
        entryPrice: row.entryPrice,
        currentPrice: row.currentPrice,
        pnl: row.pnl,
        pnlPercent: row.pnlPercent,
        timestamp: row.timestamp
      };
    });
  }

  async createTrade(stockId: string, type: "buy" | "sell", shares: number): Promise<SimulatedTrade> {
    const stocks = await this.getStockList();
    const stock = stocks.find(s => s.id === stockId || s.symbol === stockId);
    if (!stock) throw new Error("Stock not found");

    const portfolio = await this.getPortfolio();
    const tradeCost = stock.price * shares;
    
    if (type === "buy" && portfolio.balance < tradeCost) {
      throw new Error("Insufficient balance");
    }

    const priceChange = (Math.random() - 0.5) * 2;
    const currentPrice = stock.price * (1 + priceChange / 100);
    const pnl = type === "buy" 
      ? (currentPrice - stock.price) * shares
      : (stock.price - currentPrice) * shares;

    const id = randomUUID();
    const timestamp = new Date();

    await db.insert(tradesTable).values({
      id,
      stockId,
      stockSymbol: stock.symbol,
      stockName: stock.name,
      type,
      shares,
      entryPrice: stock.price,
      currentPrice,
      pnl,
      pnlPercent: (pnl / (stock.price * shares)) * 100,
      timestamp
    });

    let newBalance: number;
    if (type === "buy") {
      newBalance = portfolio.balance - tradeCost + pnl;
    } else {
      newBalance = portfolio.balance + (currentPrice * shares);
    }
    
    await db.update(portfolioTable).set({ 
      balance: newBalance,
      updatedAt: new Date()
    }).where(eq(portfolioTable.id, portfolio.id));

    return {
      id,
      stockId,
      stock,
      type,
      shares,
      entryPrice: stock.price,
      currentPrice,
      pnl,
      pnlPercent: (pnl / (stock.price * shares)) * 100,
      timestamp
    };
  }

  async getPortfolio(): Promise<Portfolio> {
    const rows = await db.select().from(portfolioTable);
    if (rows.length === 0) {
      const id = randomUUID();
      const now = new Date();
      await db.insert(portfolioTable).values({
        id,
        balance: DEFAULT_BALANCE,
        initialBalance: DEFAULT_BALANCE,
        bustAt: null,
        createdAt: now,
        updatedAt: now
      });
      return {
        id,
        balance: DEFAULT_BALANCE,
        initialBalance: DEFAULT_BALANCE,
        bustAt: null,
        createdAt: now,
        updatedAt: now
      };
    }
    return {
      ...rows[0],
      bustAt: rows[0].bustAt || null
    };
  }

  async resetPortfolio(initialBalance: number = DEFAULT_BALANCE): Promise<Portfolio> {
    const currentPortfolio = await this.getPortfolio();
    
    if (currentPortfolio.bustAt) {
      const bustTime = new Date(currentPortfolio.bustAt).getTime();
      const now = Date.now();
      const hoursPassed = (now - bustTime) / (1000 * 60 * 60);
      
      if (hoursPassed < 24) {
        throw new Error("Reset cooldown active");
      }
    }
    
    await db.delete(positionsTable);
    await db.delete(tradesTable);
    await db.delete(portfolioTable);
    
    const id = randomUUID();
    const now = new Date();
    await db.insert(portfolioTable).values({
      id,
      balance: initialBalance,
      initialBalance: initialBalance,
      bustAt: null,
      createdAt: now,
      updatedAt: now
    });
    
    return {
      id,
      balance: initialBalance,
      initialBalance: initialBalance,
      bustAt: null,
      createdAt: now,
      updatedAt: now
    };
  }

  async getInsight(stockId: string): Promise<AiInsight> {
    // First find the actual stock to get the correct symbol
    const stock = await this.getStock(stockId);
    if (!stock) {
      return {
        stockSymbol: "N/A",
        stockName: "Unknown",
        message: "No data available for this stock.",
        sentiment: "neutral"
      };
    }

    return this.generateInsightForStock(stock);
  }

  async getInsightBySymbol(symbol: string): Promise<AiInsight> {
    // Try to get quote directly from Finnhub for any symbol
    const stock = await finnhubService.getQuote(symbol.toUpperCase());
    if (!stock) {
      return {
        stockSymbol: symbol.toUpperCase(),
        stockName: "Unknown",
        message: "No data available for this stock.",
        sentiment: "neutral"
      };
    }

    return this.generateInsightForStock(stock);
  }

  private generateInsightForStock(stock: Stock): AiInsight {
    // Generate dynamic insight based on stock's current data
    const sentiment = stock.changePercent > 3 ? "bullish" : stock.changePercent < -3 ? "bearish" : "neutral";
    const volumeNote = stock.relativeVolume > 2 
      ? `Unusual volume at ${stock.relativeVolume.toFixed(1)}x average signals institutional interest.`
      : `Volume is at ${stock.relativeVolume.toFixed(1)}x normal levels.`;
    
    const priceAction = stock.changePercent > 0
      ? `Up ${stock.changePercent.toFixed(2)}% today at $${stock.price.toFixed(2)}.`
      : stock.changePercent < 0
      ? `Down ${Math.abs(stock.changePercent).toFixed(2)}% today at $${stock.price.toFixed(2)}.`
      : `Trading flat at $${stock.price.toFixed(2)}.`;

    return {
      stockSymbol: stock.symbol,
      stockName: stock.name,
      message: `${priceAction} ${volumeNote}`,
      sentiment
    };
  }

  async getPriceAlerts(userId: string): Promise<PriceAlertWithStock[]> {
    const alerts = await db.select().from(priceAlertsTable)
      .where(eq(priceAlertsTable.userId, userId))
      .orderBy(desc(priceAlertsTable.createdAt));
    
    const stocks = await this.getStockList();
    const alertsWithStock: PriceAlertWithStock[] = [];
    for (const alert of alerts) {
      const stock = stocks.find((s: Stock) => s.id === alert.stockId || s.symbol === alert.stockSymbol);
      if (stock) {
        alertsWithStock.push({
          ...alert,
          stock
        });
      }
    }
    return alertsWithStock;
  }

  async createPriceAlert(stockId: string, targetPrice: number, direction: "above" | "below", userId: string): Promise<PriceAlert> {
    const stocks = await this.getStockList();
    const stock = stocks.find((s: Stock) => s.id === stockId || s.symbol === stockId);
    if (!stock) {
      throw new Error("Stock not found");
    }

    const id = randomUUID();
    const [alert] = await db.insert(priceAlertsTable).values({
      id,
      userId,
      stockId,
      stockSymbol: stock.symbol,
      stockName: stock.name,
      targetPrice,
      direction,
      triggered: false
    }).returning();

    return alert;
  }

  async deletePriceAlert(id: string, userId: string): Promise<void> {
    await db.delete(priceAlertsTable).where(
      and(eq(priceAlertsTable.id, id), eq(priceAlertsTable.userId, userId))
    );
  }

  async checkAndTriggerAlerts(): Promise<PriceAlert[]> {
    const alerts = await db.select().from(priceAlertsTable).where(eq(priceAlertsTable.triggered, false));
    const stocks = await this.getStockList();
    const triggeredAlerts: PriceAlert[] = [];

    for (const alert of alerts) {
      const stock = stocks.find((s: Stock) => s.id === alert.stockId || s.symbol === alert.stockSymbol);
      if (!stock) continue;

      const shouldTrigger = 
        (alert.direction === "above" && stock.price >= alert.targetPrice) ||
        (alert.direction === "below" && stock.price <= alert.targetPrice);

      if (shouldTrigger) {
        const [updatedAlert] = await db.update(priceAlertsTable)
          .set({ triggered: true, triggeredAt: new Date() })
          .where(eq(priceAlertsTable.id, alert.id))
          .returning();
        triggeredAlerts.push(updatedAlert);
      }
    }

    return triggeredAlerts;
  }

  // Mission Control methods
  async getMissionControlSlots(userId: string): Promise<MissionControlSlotWithStock[]> {
    const slots = await db.select().from(missionControlSlotsTable)
      .where(eq(missionControlSlotsTable.userId, userId))
      .orderBy(missionControlSlotsTable.position);
    
    const slotsWithStocks: MissionControlSlotWithStock[] = [];
    for (const slot of slots) {
      try {
        const stock = await finnhubService.getQuote(slot.stockSymbol);
        if (stock) {
          slotsWithStocks.push({ ...slot, stock });
        }
      } catch (e) {
        // Skip slots with invalid symbols
        continue;
      }
    }
    return slotsWithStocks;
  }

  async setMissionControlSlot(userId: string, position: number, stockSymbol: string): Promise<MissionControlSlot> {
    // Remove existing slot at this position if any
    await db.delete(missionControlSlotsTable).where(
      and(
        eq(missionControlSlotsTable.userId, userId),
        eq(missionControlSlotsTable.position, position)
      )
    );

    // Insert new slot
    const id = randomUUID();
    const [slot] = await db.insert(missionControlSlotsTable).values({
      id,
      userId,
      position,
      stockSymbol: stockSymbol.toUpperCase()
    }).returning();

    // Subscribe to Finnhub WebSocket for real-time updates
    finnhubService.subscribeToSymbols([stockSymbol.toUpperCase()]);

    return slot;
  }

  async removeMissionControlSlot(userId: string, position: number): Promise<void> {
    await db.delete(missionControlSlotsTable).where(
      and(
        eq(missionControlSlotsTable.userId, userId),
        eq(missionControlSlotsTable.position, position)
      )
    );
  }

  async clearMissionControl(userId: string): Promise<void> {
    await db.delete(missionControlSlotsTable).where(eq(missionControlSlotsTable.userId, userId));
  }
}

export const storage = new MemStorage();
