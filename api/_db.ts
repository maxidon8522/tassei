import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "../server/schema.pg";

// Create database connection for serverless
const sql = neon(process.env.DATABASE_URL!);
export const db = drizzle(sql, { schema });

// Re-export schema
export * from "../server/schema.pg";
