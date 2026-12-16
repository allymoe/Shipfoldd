/**
 * Attach the close-up card thumbnail (seed-assets/catalog/<slug>/shots/card.jpg, made by make_cards.py)
 * as each catalogue product's cover image (sort order -1, so it comes before the desktop/mobile screenshots).
 * Idempotent: a product whose current close-up already matches the file is left alone.
 *   npx tsx --conditions=react-server scripts/catalog/attach-cards.ts
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { loadEnv } from "../load-env";
loadEnv();
const { and, eq, like } = await import("drizzle-orm");
const { db, schema, pool } = await import("../../src/db");
const { storage } = await import("../../src/lib/storage");

const ROOT = path.join(process.cwd(), "seed-assets", "catalog");
const manifest: { slug: string; name: string }[] = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8"));

const walk = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(dir, e.name)).map((r) => path.join(e.name, r)) : [e.name]);
let attached = 0, unchanged = 0, missing = 0, sizesFixed = 0;
for (const p of manifest) {
  const file = path.join(ROOT, p.slug, "shots", "card.jpg");
  if (!fs.existsSync(file)) { missing++; continue; }
  const product = await db.query.products.findFirst({ where: eq(schema.products.slug, p.slug), columns: { id: true, name: true, codeSizeKb: true } });
  if (!product) { missing++; continue; }
  // code size shown on the product page = the downloadable source (older imports measured the bundled demo)
  const srcDir = path.join(ROOT, p.slug, "src");
  if (fs.existsSync(srcDir)) {
    const kb = Math.max(1, Math.round(walk(srcDir).reduce((n, rel) => n + fs.statSync(path.join(srcDir, rel)).size, 0) / 1024));
    if (product.codeSizeKb !== kb) { await db.update(schema.products).set({ codeSizeKb: kb }).where(eq(schema.products.id, product.id)); sizesFixed++; }
  }
  const buf = fs.readFileSync(file);
  const hash = crypto.createHash("sha256").update(buf).digest("hex").slice(0, 10);
  const key = `public/products/${product.id}/images/card-${hash}.jpg`;
  const existing = await db.select().from(schema.productImages)
    .where(and(eq(schema.productImages.productId, product.id), like(schema.productImages.storageKey, `public/products/${product.id}/images/card-%`)));
  if (existing.some((e) => e.storageKey === key)) { unchanged++; continue; }
  await storage().put(key, buf, "image/jpeg");
  for (const e of existing) {
    await db.delete(schema.productImages).where(eq(schema.productImages.id, e.id));
    await storage().delete(e.storageKey).catch(() => {});
  }
  await db.insert(schema.productImages).values({ productId: product.id, storageKey: key, alt: `${product.name} — close-up`, sortOrder: -1 });
  attached++;
}
console.log(JSON.stringify({ attached, unchanged, missing, sizesFixed }));
await pool.end();
