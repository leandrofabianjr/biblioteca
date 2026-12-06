import "server-only";

import { Pool } from "@neondatabase/serverless";
import { drizzle, type NeonDatabase } from "drizzle-orm/neon-serverless";

export type Transaction = Parameters<Parameters<NeonDatabase["transaction"]>[0]>[0];

export async function withDatabaseTransaction<T>(operation: (tx: Transaction) => Promise<T>): Promise<T> {
  if (!process.env.DATABASE_URL) throw new Error("Defina DATABASE_URL para conectar ao banco.");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const db = drizzle({ client: pool });
    return await db.transaction(operation);
  } finally {
    await pool.end();
  }
}
