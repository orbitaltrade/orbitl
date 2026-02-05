import { pgTable, text, varchar, real, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Export auth models
export * from "./models/auth";

// Export chat models for AI integration
export * from "./models/chat";

// Market phase types
export type MarketPhase = "fueling" | "liftoff" | "orbit" | "reentry" | "closed";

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
  weeklyChangePercent?: number;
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
  level: number;
}

// Watchlist item
export interface WatchlistItem {
  id: string;
  stockId: string;
  stock: Stock;
  addedAt: Date;
}

// Simulated trade (closed positions)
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

// Open position
export interface Position {
  id: string;
  stockId: string;
  stock: Stock;
  type: "long" | "short";
  shares: number;
  entryPrice: number;
  openedAt: Date;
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

export const insertPositionSchema = z.object({
  stockId: z.string(),
  type: z.enum(["long", "short"]),
  shares: z.number().min(1),
});

export type InsertWatchlist = z.infer<typeof insertWatchlistSchema>;
export type InsertTrade = z.infer<typeof insertTradeSchema>;
export type InsertPosition = z.infer<typeof insertPositionSchema>;

// Watchlist table for persistent storage
export const watchlist = pgTable("watchlist", {
  id: varchar("id").primaryKey(),
  stockId: varchar("stock_id").notNull(),
  addedAt: timestamp("added_at").defaultNow().notNull(),
});

// Trades table for persistent simulated trades
export const trades = pgTable("trades", {
  id: varchar("id").primaryKey(),
  stockId: varchar("stock_id").notNull(),
  stockSymbol: varchar("stock_symbol").notNull(),
  stockName: varchar("stock_name").notNull(),
  type: varchar("type", { length: 4 }).notNull(),
  shares: integer("shares").notNull(),
  entryPrice: real("entry_price").notNull(),
  currentPrice: real("current_price").notNull(),
  pnl: real("pnl").notNull(),
  pnlPercent: real("pnl_percent").notNull(),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

// Portfolio table for user balance
export const portfolio = pgTable("portfolio", {
  id: varchar("id").primaryKey(),
  balance: real("balance").notNull().default(10000),
  initialBalance: real("initial_balance").notNull().default(10000),
  bustAt: timestamp("bust_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Positions table for open positions
export const positions = pgTable("positions", {
  id: varchar("id").primaryKey(),
  stockId: varchar("stock_id").notNull(),
  stockSymbol: varchar("stock_symbol").notNull(),
  stockName: varchar("stock_name").notNull(),
  type: varchar("type", { length: 5 }).notNull(),
  shares: integer("shares").notNull(),
  entryPrice: real("entry_price").notNull(),
  openedAt: timestamp("opened_at").defaultNow().notNull(),
});

// Price alerts table
export const priceAlerts = pgTable("price_alerts", {
  id: varchar("id").primaryKey(),
  userId: varchar("user_id"),
  stockId: varchar("stock_id").notNull(),
  stockSymbol: varchar("stock_symbol").notNull(),
  stockName: varchar("stock_name").notNull(),
  targetPrice: real("target_price").notNull(),
  direction: varchar("direction", { length: 5 }).notNull(), // "above" or "below"
  triggered: boolean("triggered").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  triggeredAt: timestamp("triggered_at"),
});

export const insertPriceAlertSchema = z.object({
  stockId: z.string(),
  targetPrice: z.number().positive(),
  direction: z.enum(["above", "below"]),
});

export type InsertPriceAlert = z.infer<typeof insertPriceAlertSchema>;
export type PriceAlert = typeof priceAlerts.$inferSelect;

// Mission Control slots - up to 9 boxes for active day trading view
export const missionControlSlots = pgTable("mission_control_slots", {
  id: varchar("id").primaryKey(),
  userId: varchar("user_id"),
  position: integer("position").notNull(), // 0-8 for 3x3 grid
  stockSymbol: varchar("stock_symbol").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMissionControlSlotSchema = z.object({
  position: z.number().min(0).max(8),
  stockSymbol: z.string(),
});

export type InsertMissionControlSlot = z.infer<typeof insertMissionControlSlotSchema>;
export type MissionControlSlot = typeof missionControlSlots.$inferSelect;

export interface MissionControlSlotWithStock extends MissionControlSlot {
  stock: Stock;
}
