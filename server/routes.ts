import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertWatchlistSchema, insertTradeSchema, insertPositionSchema, insertPriceAlertSchema } from "@shared/schema";
import { isAuthenticated } from "./replit_integrations/auth";
import { finnhubService } from "./finnhub";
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

  app.get("/api/trades", async (_req, res) => {
    try {
      const trades = await storage.getTrades();
      res.json(trades);
    } catch (error) {
      res.status(500).json({ error: "Failed to get trades" });
    }
  });

  app.post("/api/trades", isAuthenticated, async (req, res) => {
    try {
      const result = insertTradeSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ error: "Invalid request body" });
      }
      const trade = await storage.createTrade(
        result.data.stockId,
        result.data.type,
        result.data.shares
      );
      res.status(201).json(trade);
    } catch (error) {
      res.status(500).json({ error: "Failed to create trade" });
    }
  });

  app.get("/api/insight", async (req, res) => {
    try {
      const stockId = req.query.stockId as string;
      if (!stockId) {
        return res.status(400).json({ error: "Stock ID required" });
      }
      const insight = await storage.getInsight(stockId);
      res.json(insight);
    } catch (error) {
      res.status(500).json({ error: "Failed to get insight" });
    }
  });

  app.get("/api/portfolio", isAuthenticated, async (_req, res) => {
    try {
      const portfolio = await storage.getPortfolio();
      res.json(portfolio);
    } catch (error) {
      res.status(500).json({ error: "Failed to get portfolio" });
    }
  });

  app.post("/api/portfolio/reset", isAuthenticated, async (req, res) => {
    try {
      let initialBalance = req.body.initialBalance;
      if (initialBalance !== undefined) {
        initialBalance = Number(initialBalance);
        if (isNaN(initialBalance) || initialBalance <= 0) {
          return res.status(400).json({ error: "Initial balance must be a positive number" });
        }
      }
      const portfolio = await storage.resetPortfolio(initialBalance);
      res.json(portfolio);
    } catch (error: any) {
      if (error.message === "Reset cooldown active") {
        return res.status(400).json({ error: "Reset cooldown active. Wait 24 hours after going bust." });
      }
      res.status(500).json({ error: "Failed to reset portfolio" });
    }
  });

  app.get("/api/positions", isAuthenticated, async (_req, res) => {
    try {
      const positions = await storage.getPositions();
      res.json(positions);
    } catch (error) {
      res.status(500).json({ error: "Failed to get positions" });
    }
  });

  app.post("/api/positions", isAuthenticated, async (req, res) => {
    try {
      const result = insertPositionSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ error: "Invalid request body" });
      }
      const position = await storage.openPosition(
        result.data.stockId,
        result.data.type,
        result.data.shares
      );
      res.status(201).json(position);
    } catch (error: any) {
      if (error.message === "Insufficient balance") {
        return res.status(400).json({ error: "Insufficient balance to open position" });
      }
      res.status(500).json({ error: "Failed to open position" });
    }
  });

  app.post("/api/positions/:id/close", isAuthenticated, async (req, res) => {
    try {
      const trade = await storage.closePosition(req.params.id as string);
      res.json(trade);
    } catch (error: any) {
      if (error.message === "Position not found") {
        return res.status(404).json({ error: "Position not found" });
      }
      res.status(500).json({ error: "Failed to close position" });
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
