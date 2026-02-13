import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const databaseUrl = process.env.RAILWAY_DB_URL || process.env.RAILWAY_DATABASE_URL || process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("No database URL configured");
}

const pool = new pg.Pool({
  connectionString: databaseUrl,
  ssl: process.env.RAILWAY_DATABASE_URL ? { rejectUnauthorized: false } : undefined,
});

export const db = drizzle(pool, { schema });
