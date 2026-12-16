/**
 * Restore a snapshot made by scripts/db/snapshot.ts. Replaces the contents of every table in the snapshot, in one transaction
 * (all or nothing), loading parent tables before the tables that reference them.
 * Destructive — only run deliberately:
 *   CONFIRM_RESTORE=yes npx tsx --conditions=react-server scripts/db/restore.ts private/backups/<file>.json.gz
 */
import zlib from "node:zlib";
import { loadEnv } from "../load-env";
loadEnv();
const key = process.argv[2];
if (!key || process.env.CONFIRM_RESTORE !== "yes") { console.error("usage: CONFIRM_RESTORE=yes … restore.ts <storage key>"); process.exit(1); }
const { pool } = await import("../../src/db");
const { storage } = await import("../../src/lib/storage");
const obj = await storage().get(key);
if (!obj) throw new Error(`snapshot not found: ${key}`);
const buf = Buffer.from(await new Response(obj.body).arrayBuffer());
const snap = JSON.parse(zlib.gunzipSync(buf).toString()) as { tables: Record<string, Record<string, unknown>[]> };
const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
const client = await pool.connect();
try {
  await client.query("begin");
  // load parents before children (works without superuser rights)
  const { rows: fks } = await client.query<{ child: string; parent: string }>(
    `select c.conrelid::regclass::text child, c.confrelid::regclass::text parent from pg_constraint c
       join pg_namespace n on n.oid = c.connamespace where c.contype = 'f' and n.nspname = 'public' and c.conrelid <> c.confrelid`);
  const unq = (t: string) => t.replace(/^"|"$/g, "");
  const pending = new Set(Object.keys(snap.tables)); const names: string[] = [];
  while (pending.size) {
    const ready = [...pending].filter((t) => !fks.some((f) => unq(f.child) === t && pending.has(unq(f.parent)) && unq(f.parent) !== t));
    if (!ready.length) throw new Error(`circular foreign keys between: ${[...pending].join(", ")}`);
    for (const t of ready.sort()) { names.push(t); pending.delete(t); }
  }
  await client.query(`truncate ${names.map(q).join(", ")} cascade`);
  for (const name of names) {
    const { rows: cols } = await client.query<{ c: string; t: string }>(
      "select column_name c, data_type t from information_schema.columns where table_schema='public' and table_name=$1 and is_generated = 'NEVER' and coalesce(identity_generation, '') <> 'ALWAYS'", [name]);
    const types = new Map(cols.map((r) => [r.c, r.t]));
    for (const row of snap.tables[name]) {
      const keys = Object.keys(row).filter((k) => types.has(k));
      const vals = keys.map((k) => { const v = row[k]; const t = types.get(k)!; return v !== null && (t === "json" || t === "jsonb") ? JSON.stringify(v) : v; });
      await client.query(`insert into ${q(name)} (${keys.map(q).join(",")}) values (${keys.map((_, i) => `$${i + 1}`).join(",")})`, vals);
    }
    console.log(`restored ${name}: ${snap.tables[name].length}`);
  }
  await client.query("commit");
} catch (e) { await client.query("rollback"); throw e; } finally { client.release(); await pool.end(); }
