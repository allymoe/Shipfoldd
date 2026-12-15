import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

declare global {
  // eslint-disable-next-line no-var
  var __shipfoldPool: Pool | undefined;
}

function createPool() {
  // (an idle client dropped by the server must not crash the process)
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const p = new Pool({
    connectionString: url,
    max: Number(process.env.DATABASE_POOL_MAX ?? 10),
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== "false" } : undefined,
  });
  p.on("error", (err) => console.error("[db] idle client error", err.message));
  return p;
}

export const pool: Pool = globalThis.__shipfoldPool ?? createPool();
if (process.env.NODE_ENV !== "production") globalThis.__shipfoldPool = pool;

export const db: NodePgDatabase<typeof schema> = drizzle(pool, { schema });
export type DB = typeof db;
export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
export { schema };
