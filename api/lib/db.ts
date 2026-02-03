/**
 * Vercel Serverless用 Neon PostgreSQL接続
 * DATABASE_URL環境変数が必須
 */
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "../../server/schema.pg";

// Neon serverless接続
function createDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.warn('[DB] DATABASE_URL not set, database features will be unavailable');
    return null;
  }
  const sql = neon(url);
  return drizzle(sql, { schema });
}

export const db = createDb();
export type DbType = NonNullable<typeof db>;

// スキーマのre-export
export { schema };
export * from "../../server/schema.pg";
