import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage, cycleDemoPhase, setDemoPhase } from "./storage";
import { insertWatchlistSchema, insertPriceAlertSchema, insertMissionControlSlotSchema } from "@shared/schema";
import { isAuthenticated } from "./replit_integrations/auth";
import { finnhubService } from "./finnhub";
import { finvizService } from "./finviz";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

// Initialize Finnhub API key from environment
const finnhubApiKey = process.env.FINNHUB_API_KEY;
if (finnhubApiKey) {
  finnhubService.setApiKey(finnhubApiKey);
  console.log("[Finnhub] API key loaded from environment");
} else {
  console.log("[Finnhub] No API key found - using mock data. Set FINNHUB_API_KEY for live data.");
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  app.get("/api/market/status", async (_req, res) => {
    try {
      const status = await storage.getMarketStatus();
      res.json(status);
    } catch (error) {
      res.status(500).json({ error: "Failed to get market status" });
    }
  });

  // Demo endpoint to cycle through market phases for testing
  app.post("/api/demo/cycle-phase", async (_req, res) => {
    try {
      const newPhase = cycleDemoPhase();
      const status = await storage.getMarketStatus();
      res.json({ phase: newPhase, status });
    } catch (error) {
      res.status(500).json({ error: "Failed to cycle phase" });
    }
  });

  // Demo endpoint to reset to real market phase
  app.post("/api/demo/reset-phase", async (_req, res) => {
    try {
      setDemoPhase(null);
      const status = await storage.getMarketStatus();
      res.json({ message: "Reset to real market phase", status });
    } catch (error) {
      res.status(500).json({ error: "Failed to reset phase" });
    }
  });

  app.get("/api/data/refresh-countdown", async (_req, res) => {
    try {
      const secondsUntilRefresh = finnhubService.getSecondsUntilRefresh();
      res.json({ secondsUntilRefresh });
    } catch (error) {
      res.status(500).json({ error: "Failed to get refresh countdown" });
    }
  });

  // Live data status
  app.get("/api/data/live-status", async (_req, res) => {
    try {
      res.json({ 
        isLive: finnhubService.isLive(),
        message: finnhubService.isLive() ? "Connected to live market data" : "Using cached data"
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to get live status" });
    }
  });

  // Server-Sent Events for live price updates
  app.get("/api/data/stream", (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    // Send initial connection message
    res.write(`data: ${JSON.stringify({ type: 'connected', isLive: finnhubService.isLive() })}\n\n`);

    // Register callback for price updates
    const unsubscribe = finnhubService.onPriceUpdate((update) => {
      res.write(`data: ${JSON.stringify({ type: 'price', ...update })}\n\n`);
    });

    // Subscribe to all tracked symbols
    const symbols = ["NVDA", "TSLA", "AAPL", "AMD", "META", "GOOGL", "MSFT", "AMZN", "SNDL", "CLOV"];
    finnhubService.subscribeToSymbols(symbols);

    // Clean up on disconnect
    req.on('close', () => {
      unsubscribe();
    });
  });

  app.get("/api/mission-packs", async (_req, res) => {
    try {
      const packs = await storage.getMissionPacks();
      res.json(packs);
    } catch (error) {
      res.status(500).json({ error: "Failed to get mission packs" });
    }
  });

  app.get("/api/stocks", async (req, res) => {
    try {
      const packId = req.query.pack as string | null;
      const stocks = await storage.getStocks(packId);
      res.json(stocks);
    } catch (error) {
      res.status(500).json({ error: "Failed to get stocks" });
    }
  });

  app.get("/api/stocks/:id", async (req, res) => {
    try {
      const stock = await storage.getStock(req.params.id);
      if (!stock) {
        return res.status(404).json({ error: "Stock not found" });
      }
      res.json(stock);
    } catch (error) {
      res.status(500).json({ error: "Failed to get stock" });
    }
  });

  // AI-powered moonshot generation
  app.post("/api/generate-moonshots", async (req, res) => {
    try {
      console.log("[Moonshots] Starting AI moonshot generation...");
      
      // Get all available stocks
      const allStocks = await storage.getStocks(null);
      console.log(`[Moonshots] Found ${allStocks.length} stocks to analyze`);
      
      if (allStocks.length === 0) {
        return res.json({
          moonshots: [],
          generatedAt: new Date().toISOString(),
          message: "No stocks available for analysis"
        });
      }

      // Prepare stock data for AI analysis - limit to top 30 for faster response
      const stockSummary = allStocks.slice(0, 30).map(s => ({
        symbol: s.symbol,
        name: s.name,
        price: s.price,
        change: s.changePercent,
        volume: s.volume
      }));

      console.log("[Moonshots] Calling OpenAI API...");
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are an elite stock analyst hunting for MOONSHOTS - low-cost stocks with EXPLOSIVE upside potential. Your mission is to find stocks that could 2x, 5x, or even 10x.

PRIORITY CRITERIA FOR MOONSHOTS:

1. **LOW PRICE ENTRY**: Focus on stocks under $20 (ideally under $10) - small moves = huge % gains
2. **EXPLOSIVE VOLUME**: Volume surge 3x+ above average - signals breakout potential
3. **STRONG MOMENTUM**: Big positive % change with continuation pattern
4. **HIGH SHORT INTEREST**: Potential for short squeeze adds rocket fuel
5. **BREAKOUT SETUP**: Breaking above key resistance or consolidation patterns
6. **SMALL/MID CAP**: Smaller market caps move faster and harder
7. **CATALYST POTENTIAL**: News, earnings, sector momentum that could drive explosive moves
8. **RSI MOMENTUM**: RSI 50-75 shows strength without being exhausted

IDEAL MOONSHOT PROFILE:
- Price: Under $20 (lower = better leverage)
- Volume: Surging (3x+ normal)
- Change: Strong positive momentum (+5% or more)
- Setup: Breakout pattern or squeeze potential

AVOID:
- High-priced stocks (limited % upside)
- Dead volume (no interest)
- Fading gaps (trap plays)
- Overbought RSI > 85

For each pick, provide:
1. symbol - The stock ticker
2. reasoning - Why this is a moonshot (price, volume, catalyst)
3. confidence - "HIGH" (textbook moonshot setup), "MEDIUM" (solid potential), "LOW" (speculative)
4. potentialUpside - Aggressive target (e.g., "100%+", "50%", "200%+")
5. technicalSetup - The setup type (e.g., "Breakout", "Squeeze", "Volume surge")

Respond ONLY with valid JSON in this exact format:
{
  "moonshots": [
    {"symbol": "XYZ", "reasoning": "Under $5, volume 5x average, breaking resistance", "confidence": "HIGH", "potentialUpside": "100%+", "technicalSetup": "Breakout"}
  ]
}`
          },
          {
            role: "user",
            content: `Analyze these stocks and pick the TOP 5 moonshot candidates:\n\n${JSON.stringify(stockSummary, null, 2)}`
          }
        ],
        response_format: { type: "json_object" },
        max_completion_tokens: 1024
      });

      console.log("[Moonshots] OpenAI API response received");
      const content = completion.choices[0]?.message?.content;
      if (!content) {
        throw new Error("No response from AI");
      }

      console.log("[Moonshots] Parsing AI response...");
      const aiResult = JSON.parse(content);
      
      // Enrich moonshots with full stock data
      const enrichedMoonshots = (aiResult.moonshots || []).map((moonshot: any) => {
        const fullStock = allStocks.find(s => s.symbol === moonshot.symbol);
        return {
          ...moonshot,
          stock: fullStock || null
        };
      }).filter((m: any) => m.stock !== null);

      res.json({
        moonshots: enrichedMoonshots,
        generatedAt: new Date().toISOString(),
        totalAnalyzed: stockSummary.length
      });
    } catch (error) {
      console.error("Generate moonshots error:", error);
      res.status(500).json({ error: "Failed to generate moonshots" });
    }
  });

  // Symbol search autocomplete
  app.get("/api/symbol-search", async (req, res) => {
    try {
      const query = (req.query.q as string)?.toUpperCase().trim();
      if (!query) {
        return res.json([]);
      }
      
      const results = await finnhubService.searchSymbol(query);
      res.json(results);
    } catch (error) {
      console.error("Symbol search error:", error);
      res.json([]);
    }
  });

  // Real-time market news
  app.get("/api/news", async (_req, res) => {
    try {
      const news = await finnhubService.fetchMarketNews();
      res.json(news);
    } catch (error) {
      console.error("News fetch error:", error);
      res.json([]);
    }
  });

  const geminiCatalystCache = new Map<string, { text: string; timestamp: number }>();
  const GEMINI_CACHE_TTL = 600000; // 10 minutes

  // AI-powered stock summary with movement analysis and targets
  app.get("/api/stock-summary/:symbol", async (req, res) => {
    try {
      const symbol = req.params.symbol.toUpperCase().trim();
      if (!symbol || symbol.length > 10) {
        return res.status(400).json({ error: "Invalid symbol" });
      }

      // Fetch stock data and news
      const stock = await finnhubService.getQuote(symbol);
      if (!stock) {
        return res.status(404).json({ error: "Stock not found" });
      }

      let newsContext = 'No recent news found.';

      const cachedCatalyst = geminiCatalystCache.get(symbol);
      if (cachedCatalyst && (Date.now() - cachedCatalyst.timestamp) < GEMINI_CACHE_TTL) {
        newsContext = cachedCatalyst.text;
        console.log(`[StockSummary] ${symbol}: Using cached Gemini catalyst`);
      } else if (process.env.GEMINI_API_KEY) {
        console.log(`[StockSummary] ${symbol}: Fetching catalyst news from Gemini with web search...`);
        try {
          const geminiResponse = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{
                  parts: [{
                    text: `Search the web for the latest news about the stock ticker ${symbol} (${stock.name}). What happened today or in the last 1-3 days that is causing this stock to move? Look for earnings, analyst ratings, FDA news, contracts, mergers, insider trades, short squeeze setups, or any breaking news. Give me 2-4 specific headlines with dates and sources. Be factual and specific.`
                  }]
                }],
                tools: [{
                  google_search: {}
                }],
                generationConfig: {
                  maxOutputTokens: 500,
                  temperature: 0.2
                }
              })
            }
          );
          if (geminiResponse.ok) {
            const geminiData = await geminiResponse.json();
            const geminiText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;
            console.log(`[StockSummary] ${symbol}: Gemini raw response: ${geminiText?.substring(0, 200)}...`);
            if (geminiText && geminiText.length > 30 && 
                !geminiText.toLowerCase().includes('no recent catalyst') &&
                !geminiText.toLowerCase().includes('i cannot') &&
                !geminiText.toLowerCase().includes('i don\'t have access') &&
                !geminiText.toLowerCase().includes('unable to')) {
              newsContext = geminiText;
              geminiCatalystCache.set(symbol, { text: geminiText, timestamp: Date.now() });
              console.log(`[StockSummary] ${symbol}: Got catalyst from Gemini (${geminiText.length} chars)`);
            } else {
              console.log(`[StockSummary] ${symbol}: Gemini had no useful catalyst info`);
            }
          } else {
            const errorText = await geminiResponse.text();
            console.error(`[StockSummary] ${symbol}: Gemini API error ${geminiResponse.status}: ${errorText.substring(0, 200)}`);
          }
        } catch (geminiError) {
          console.error(`[StockSummary] Gemini error for ${symbol}:`, geminiError);
        }
      } else {
        console.log(`[StockSummary] ${symbol}: No Gemini key configured`);
      }

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are an expert stock analyst for day traders. Your job is to explain WHY a stock is moving based on real news and data provided.

CRITICAL RULES:
- If news articles are provided, use them to explain the movement. Reference specific headlines.
- If no news is available, say "No specific catalyst identified" and focus on technical price action.
- NEVER fabricate news, earnings dates, or events that aren't in the provided data.
- Be honest when you don't know why something is moving.
- Price levels should be calculated from the current price (support ~2-5% below, resistance ~5-10% above).
- Keep it concise and actionable for day traders.

Respond ONLY with valid JSON in this exact format:
{
  "movementReason": "Specific explanation referencing actual news/data provided, or 'No specific catalyst identified - price action driven by...'",
  "sentiment": "bullish" | "bearish" | "neutral",
  "keyLevels": {
    "support": 0.00,
    "resistance": 0.00,
    "target1": 0.00,
    "target2": 0.00,
    "stopLoss": 0.00
  },
  "tradingInsight": "1-2 sentence actionable trading recommendation",
  "riskLevel": "LOW" | "MEDIUM" | "HIGH",
  "catalysts": ["catalyst1", "catalyst2"]
}`
          },
          {
            role: "user",
            content: `Analyze this stock and explain why it's moving:

Symbol: ${stock.symbol}
Name: ${stock.name}
Current Price: $${stock.price.toFixed(2)}
Today's Change: ${stock.changePercent >= 0 ? '+' : ''}${stock.changePercent.toFixed(2)}%
Volume: ${stock.volume.toLocaleString()}
Relative Volume: ${stock.relativeVolume}x
Market Cap: $${(stock.marketCap / 1000000000).toFixed(2)}B

RECENT CATALYST INFO FOR ${symbol}:
${newsContext}

Based on the above data and news, explain the movement and provide trading levels.`
          }
        ],
        response_format: { type: "json_object" },
        max_completion_tokens: 600
      });

      const content = completion.choices[0]?.message?.content;
      if (!content) {
        throw new Error("No response from AI");
      }

      const aiSummary = JSON.parse(content);
      
      res.json({
        symbol: stock.symbol,
        name: stock.name,
        price: stock.price,
        change: stock.change,
        changePercent: stock.changePercent,
        volume: stock.volume,
        relativeVolume: stock.relativeVolume,
        marketCap: stock.marketCap,
        ...aiSummary,
        generatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error("Stock summary error:", error);
      res.status(500).json({ error: "Failed to generate stock summary" });
    }
  });

  // Search for any stock by symbol
  app.get("/api/search/:symbol", async (req, res) => {
    try {
      const symbol = req.params.symbol.toUpperCase().trim();
      if (!symbol || symbol.length > 10) {
        return res.status(400).json({ error: "Invalid symbol" });
      }
      
      const stock = await finnhubService.getQuote(symbol);
      if (!stock) {
        return res.status(404).json({ error: "Stock not found" });
      }
      res.json(stock);
    } catch (error) {
      res.status(500).json({ error: "Failed to search stock" });
    }
  });

  app.get("/api/watchlist", async (_req, res) => {
    try {
      const watchlist = await storage.getWatchlist();
      
      // Fetch weekly performance for watchlist stocks
      if (watchlist.length > 0) {
        const symbols = watchlist.map(item => item.stock.symbol);
        const weeklyData = await finvizService.fetchWeeklyPerformance(symbols);
        
        // Merge weekly data into watchlist items
        const enrichedWatchlist = watchlist.map(item => ({
          ...item,
          stock: {
            ...item.stock,
            weeklyChangePercent: weeklyData.get(item.stock.symbol)
          }
        }));
        
        return res.json(enrichedWatchlist);
      }
      
      res.json(watchlist);
    } catch (error) {
      res.status(500).json({ error: "Failed to get watchlist" });
    }
  });

  app.post("/api/watchlist", isAuthenticated, async (req, res) => {
    try {
      const result = insertWatchlistSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ error: "Invalid request body" });
      }
      const item = await storage.addToWatchlist(result.data.stockId);
      res.status(201).json(item);
    } catch (error) {
      res.status(500).json({ error: "Failed to add to watchlist" });
    }
  });

  app.delete("/api/watchlist/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.removeFromWatchlist(req.params.id as string);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to remove from watchlist" });
    }
  });

  app.delete("/api/watchlist", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const userId = user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }
      await storage.clearWatchlist(userId);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to clear watchlist" });
    }
  });

  app.get("/api/insight", async (req, res) => {
    try {
      const symbol = req.query.symbol as string;
      if (!symbol) {
        return res.status(400).json({ error: "Stock symbol required" });
      }
      const insight = await storage.getInsightBySymbol(symbol);
      res.json(insight);
    } catch (error) {
      res.status(500).json({ error: "Failed to get insight" });
    }
  });

  // Price alerts routes (require authentication)
  app.get("/api/alerts", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const userId = user.claims?.sub;
      const alerts = await storage.getPriceAlerts(userId);
      res.json(alerts);
    } catch (error) {
      res.status(500).json({ error: "Failed to get price alerts" });
    }
  });

  app.post("/api/alerts", isAuthenticated, async (req, res) => {
    try {
      const parsed = insertPriceAlertSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.message });
      }

      const user = req.user as any;
      const userId = user.claims?.sub;
      const { stockId, targetPrice, direction } = parsed.data;
      const alert = await storage.createPriceAlert(stockId, targetPrice, direction, userId);
      res.status(201).json(alert);
    } catch (error: any) {
      if (error.message === "Stock not found") {
        return res.status(404).json({ error: "Stock not found" });
      }
      res.status(500).json({ error: "Failed to create price alert" });
    }
  });

  app.delete("/api/alerts/:id", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const userId = user.claims?.sub;
      const alertId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      await storage.deletePriceAlert(alertId, userId);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete price alert" });
    }
  });

  // Internal endpoint for background alert checking - returns only count, not alert details
  app.post("/api/alerts/check", async (_req, res) => {
    try {
      const triggered = await storage.checkAndTriggerAlerts();
      res.json({ triggeredCount: triggered.length });
    } catch (error) {
      res.status(500).json({ error: "Failed to check alerts" });
    }
  });

  // 1-Day Move Forecast endpoint using AI
  app.get("/api/forecast/:stockId", async (req, res) => {
    try {
      const stockId = req.params.stockId;
      const stock = await storage.getStock(stockId);
      
      if (!stock) {
        return res.status(404).json({ error: "Stock not found" });
      }

      // Generate AI-powered 1-day forecast
      const prompt = `You are a stock market analyst providing a 1-day price movement forecast. Analyze the following stock data and provide a prediction for tomorrow's price movement.

Stock: ${stock.symbol} (${stock.name})
Current Price: $${stock.price.toFixed(2)}
Today's Change: ${stock.changePercent >= 0 ? '+' : ''}${stock.changePercent.toFixed(2)}%
Volume: ${stock.volume.toLocaleString()}
Relative Volume: ${stock.relativeVolume.toFixed(2)}x
Market Cap: $${(stock.marketCap / 1000000000).toFixed(1)}B
${stock.beta ? `Beta: ${stock.beta.toFixed(2)}` : ''}
${stock.shortFloat ? `Short Float: ${stock.shortFloat.toFixed(1)}%` : ''}

Based on technical momentum, volume patterns, and market sentiment, provide a 1-day forecast in JSON format:
{
  "direction": "bullish" | "bearish" | "neutral",
  "confidence": number between 1-5 (1=low, 5=high),
  "priceTarget": number (predicted closing price tomorrow),
  "expectedMove": string (e.g., "+2.5% to +4%"),
  "keyFactors": string[] (2-3 short bullet points explaining the forecast),
  "riskLevel": "low" | "medium" | "high",
  "summary": string (1-2 sentence summary of the outlook)
}

IMPORTANT: Be realistic and conservative. This is for educational/simulation purposes only.`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
        max_tokens: 500,
        temperature: 0.7,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        return res.status(500).json({ error: "Failed to generate forecast" });
      }

      const forecast = JSON.parse(content);
      res.json({
        stockId: stock.id,
        symbol: stock.symbol,
        name: stock.name,
        currentPrice: stock.price,
        generatedAt: new Date().toISOString(),
        ...forecast
      });
    } catch (error) {
      console.error("Error generating forecast:", error);
      res.status(500).json({ error: "Failed to generate forecast" });
    }
  });

  // Mission Control routes (require authentication)
  app.get("/api/mission-control", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const userId = user.claims?.sub;
      const slots = await storage.getMissionControlSlots(userId);
      res.json(slots);
    } catch (error) {
      res.status(500).json({ error: "Failed to get mission control slots" });
    }
  });

  app.post("/api/mission-control", isAuthenticated, async (req, res) => {
    try {
      const parsed = insertMissionControlSlotSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.message });
      }

      const user = req.user as any;
      const userId = user.claims?.sub;
      const { position, stockSymbol } = parsed.data;
      const slot = await storage.setMissionControlSlot(userId, position, stockSymbol);
      res.status(201).json(slot);
    } catch (error) {
      res.status(500).json({ error: "Failed to set mission control slot" });
    }
  });

  app.delete("/api/mission-control/:position", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const userId = user.claims?.sub;
      const positionParam = Array.isArray(req.params.position) ? req.params.position[0] : req.params.position;
      const position = parseInt(positionParam, 10);
      if (isNaN(position) || position < 0 || position > 8) {
        return res.status(400).json({ error: "Invalid position" });
      }
      await storage.removeMissionControlSlot(userId, position);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to remove mission control slot" });
    }
  });

  app.delete("/api/mission-control", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const userId = user.claims?.sub;
      await storage.clearMissionControl(userId);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to clear mission control" });
    }
  });

  // AI Insight for stocks (Quick Take)
  app.get("/api/ai-insight/:stockId", async (req, res) => {
    try {
      const stockId = req.params.stockId;
      const stock = await storage.getStock(stockId);
      
      if (!stock) {
        return res.status(404).json({ error: "Stock not found" });
      }

      const prompt = `You are a trading analyst providing a quick market insight. Analyze this stock briefly:

Stock: ${stock.symbol} (${stock.name})
Price: $${stock.price.toFixed(2)}
Change: ${stock.changePercent >= 0 ? '+' : ''}${stock.changePercent.toFixed(2)}%
Volume: ${stock.volume.toLocaleString()}

Provide a 1-2 sentence insight about this stock's current momentum and what traders should watch for. Be concise and actionable. Do NOT include any prefix like "Quick Take:" - just provide the insight directly.`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 150,
        temperature: 0.7,
      });

      const message = response.choices[0]?.message?.content || "";
      const sentiment = stock.changePercent > 1 ? "bullish" : stock.changePercent < -1 ? "bearish" : "neutral";

      res.json({
        stockSymbol: stock.symbol,
        stockName: stock.name,
        message: message.trim(),
        sentiment
      });
    } catch (error) {
      console.error("Error generating AI insight:", error);
      res.status(500).json({ error: "Failed to generate insight" });
    }
  });

  return httpServer;
}
