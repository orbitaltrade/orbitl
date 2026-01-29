import { pgTable, text, varchar, real, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Market phase types
export type MarketPhase = "fueling" | "liftoff" | "orbit" | "closed";

export interface MarketStatus {
  phase: MarketPhase;
  statusText: string;
  description: string;
  timeRemaining: string;
  actionsEnabled: {
    watchlist: boolean;
    trade: boolean;
  };
}

// Stock data
export interface Stock {
  id: string;
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  relativeVolume: number;
  marketCap: number;
  shortFloat?: number;
  beta?: number;
  news?: string;
}

// Mission pack bundle
export interface MissionPack {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  algorithm: string;
  icon: string;
  color: string;
}

// Watchlist item
export interface WatchlistItem {
  id: string;
  stockId: string;
  stock: Stock;
  addedAt: Date;
}

// Simulated trade
export interface SimulatedTrade {
  id: string;
  stockId: string;
  stock: Stock;
  type: "buy" | "sell";
  shares: number;
  entryPrice: number;
  currentPrice: number;
  pnl: number;
  pnlPercent: number;
  timestamp: Date;
}

// AI insight
export interface AiInsight {
  stockSymbol: string;
  stockName: string;
  message: string;
  sentiment: "bullish" | "bearish" | "neutral";
  warning?: string;
}

// Insert schemas
export const insertWatchlistSchema = z.object({
  stockId: z.string(),
});

export const insertTradeSchema = z.object({
  stockId: z.string(),
  type: z.enum(["buy", "sell"]),
  shares: z.number().min(1),
});

export type InsertWatchlist = z.infer<typeof insertWatchlistSchema>;
export type InsertTrade = z.infer<typeof insertTradeSchema>;

// Watchlist table for persistent storage
export const watchlist = pgTable("watchlist", {
  id: varchar("id").primaryKey(),
  stockId: varchar("stock_id").notNull(),
  addedAt: timestamp("added_at").defaultNow().notNull(),
});

// Keep existing user schema for compatibility
export const users = pgTable("users", {
  id: varchar("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
