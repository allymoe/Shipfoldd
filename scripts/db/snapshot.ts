/**
 * Logical database snapshot: every table in the public schema, as gzipped JSON, written to private storage
 * (S3 bucket in production) under private/backups/. Runs first in the release step, so each deploy has a restore point
 * even where volume backups aren't available. Restore with scripts/db/restore.ts.
 *   npx tsx --conditions=react-server scripts/db/snapshot.ts [label]
 */
import zlib from "node:zlib";
import { loadEnv } from "../load-env";
loadEnv();
const { pool } = await import("../../src/db");
const { storage } = await import("../../src/lib/storage");

const label = (process.argv[2] ?? "release").replace(/[^a-z0-9-]/gi, "");
const client = await pool.connect();
try {
  const { rows: tables } = await client.query<{ name: string }>(
    "select table_name as name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' order by 1");
  const dump: Record<string, unknown[]> = {};
  let total = 0;
  for (const { name } of tables) {
    const { rows } = await client.query(`select * from "${name.replace(/"/g, '""')}"`);
    dump[name] = rows; total += rows.length;
  }
  const body = zlib.gzipSync(Buffer.from(JSON.stringify({ version: 1, takenAt: new Date().toISOString(), tables: dump })), { level: 9 });
  const key = `private/backups/${new Date().toISOString().replace(/[:.]/g, "-")}-${label}.json.gz`;
  await storage().put(key, body, "application/gzip");
  console.log(JSON.stringify({ snapshot: key, tables: tables.length, rows: total, bytes: body.length }));
} finally {
  client.release(); await pool.end();
}
