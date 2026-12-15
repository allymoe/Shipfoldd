/**
 * Seeds categories, the original sample catalogue (with real demos, screenshots, videos and ZIPs),
 * collections, content pages, a welcome discount and a banner. Safe to re-run: existing rows are kept.
 *
 *   npm run db:seed            # add anything missing
 *   npm run db:seed -- --reset # delete the sample catalogue first
 */
import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import { loadEnv } from "./load-env";
loadEnv();

const { db, schema, pool } = await import("../src/db");
const { storage, mimeFor } = await import("../src/lib/storage");
const { sha256 } = await import("../src/lib/crypto");
const { hashPassword } = await import("../src/lib/password");
const { eq, inArray } = await import("drizzle-orm");
const { CATEGORIES, PRODUCTS, COLLECTIONS, PAGES } = await import("./catalog-data");

const ASSETS = path.resolve("seed-assets");
const reset = process.argv.includes("--reset");

function walk(dir: string, base = dir): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name === "node_modules" || e.name.startsWith(".")) return [];
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p, base) : [path.relative(base, p)];
  });
}

const README = (name: string, tagline: string, install: string) => `# ${name}

${tagline}

## Getting started
${install}

## Licence
You may use this product in unlimited personal and client projects. You may not resell or redistribute the source files. See LICENSE.txt.
`;

async function buildZip(p: (typeof PRODUCTS)[number]) {
  const zip = new JSZip();
  const dir = path.join(ASSETS, p.sourceDir ?? path.join("demos", p.slug));
  const root = zip.folder(p.slug)!;
  for (const rel of walk(dir)) root.file(rel, fs.readFileSync(path.join(dir, rel)));
  if (!p.sourceDir) {
    root.file("package.json", JSON.stringify({ name: p.slug, private: true, version: "1.0.0", type: "module", scripts: { dev: "vite", build: "vite build", preview: "vite preview" }, devDependencies: { vite: "^7.0.0" } }, null, 2));
  }
  root.file("README.md", README(p.name, p.tagline, p.installation ?? "1. Run `npm install`.\n2. Run `npm run dev`.\n3. Edit the files and ship."));
  root.file("LICENSE.txt", `${p.name} — Standard licence\n\nPermanent, worldwide, non-exclusive licence for unlimited personal and client projects.\nRedistribution or resale of the source files is not permitted.\n`);
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

if (reset) {
  const slugs = PRODUCTS.map((p) => p.slug);
  console.log("… removing sample products");
  await db.delete(schema.products).where(inArray(schema.products.slug, slugs));
  await db.delete(schema.collections).where(inArray(schema.collections.slug, COLLECTIONS.map((c) => c.slug)));
}

// categories
for (const [i, [slug, name, description]] of CATEGORIES.entries()) {
  await db.insert(schema.categories).values({ slug, name, description, sortOrder: i }).onConflictDoNothing();
}
const cats = await db.query.categories.findMany();
const catId = (slug: string) => cats.find((c) => c.slug === slug)?.id ?? null;

// products
for (const p of PRODUCTS) {
  const existing = await db.query.products.findFirst({ where: eq(schema.products.slug, p.slug) });
  if (existing) { console.log(`= ${p.slug} exists, skipped`); continue; }
  const [row] = await db.insert(schema.products).values({
    slug: p.slug, name: p.name, tagline: p.tagline, type: p.type, categoryId: catId(p.category), status: "published",
    priceUsd: Math.round(p.price * 100), compareAtUsd: p.compareAt ? Math.round(p.compareAt * 100) : null,
    features: p.features, techStack: p.tech, tags: p.tags, whatsIncluded: p.included, description: p.description,
    documentation: p.docs, installation: p.installation ?? `1. Unzip the download and open the folder in your editor.
2. Run \`npm install\` and then \`npm run dev\` to start the local preview (or open \`index.html\` directly).
3. Change the colours in the \`:root\` block at the top of \`style.css\`.
4. Copy the folder into your project, or paste the markup into an existing page.`,
    dependencies: p.deps, featured: Boolean(p.featured), publishedAt: new Date(Date.now() - PRODUCTS.indexOf(p) * 36e5 * 20),
  }).returning();

  // live demo bundle
  const demoDir = path.join(ASSETS, "demos", p.slug);
  const prefix = `public/previews/${row.id}/seed-v1`;
  let codeBytes = 0;
  for (const rel of walk(demoDir)) {
    const buf = fs.readFileSync(path.join(demoDir, rel));
    codeBytes += buf.length;
    await storage().put(`${prefix}/${rel}`, buf, mimeFor(rel));
  }
  // screenshots + video
  const media = path.join(ASSETS, "media");
  let order = 0;
  for (const v of ["desktop", "mobile"]) {
    const f = path.join(media, `${p.slug}-${v}.jpg`);
    if (!fs.existsSync(f)) continue;
    const key = `public/products/${row.id}/images/seed-${v}.jpg`;
    await storage().put(key, fs.readFileSync(f), "image/jpeg");
    await db.insert(schema.productImages).values({ productId: row.id, storageKey: key, alt: `${p.name} — ${v} view`, sortOrder: order++ });
  }
  const video = path.join(media, `${p.slug}.mp4`);
  let videoKey: string | null = null;
  if (fs.existsSync(video)) { videoKey = `public/products/${row.id}/video/seed.mp4`; await storage().put(videoKey, fs.readFileSync(video), "video/mp4"); }

  // downloadable ZIP
  const zipBuf = await buildZip(p);
  const zipKey = `private/products/${row.id}/files/${p.slug}-1.0.0.zip`;
  await storage().put(zipKey, zipBuf, "application/zip");
  await db.insert(schema.productVersions).values({ productId: row.id, version: "1.0.0", notes: "First release.", storageKey: zipKey, fileName: `${p.slug}-1.0.0.zip`, sizeBytes: zipBuf.length, sha256: sha256(zipBuf) });

  // code samples
  const srcDir = path.join(ASSETS, p.sourceDir ?? path.join("demos", p.slug));
  for (const [i, f] of p.codeFiles.entries()) {
    const code = fs.readFileSync(path.join(srcDir, f), "utf8").split("\n").slice(0, 120).join("\n");
    await db.insert(schema.productCodeSamples).values({ productId: row.id, filename: f, language: f.split(".").pop() ?? "txt", code, sortOrder: i });
  }
  await db.update(schema.products).set({ previewPrefix: prefix, previewEntry: "index.html", videoKey, codeSizeKb: Math.max(1, Math.round(codeBytes / 1024)) }).where(eq(schema.products.id, row.id));
  console.log(`+ ${p.slug}`);
}

// collections
const all = await db.query.products.findMany({ columns: { id: true, slug: true } });
for (const [i, c] of COLLECTIONS.entries()) {
  const exists = await db.query.collections.findFirst({ where: eq(schema.collections.slug, c.slug) });
  if (exists) continue;
  const [row] = await db.insert(schema.collections).values({ slug: c.slug, name: c.name, description: c.description, bundlePriceUsd: c.bundle * 100, featured: c.featured, sortOrder: i }).returning();
  await db.insert(schema.collectionProducts).values(c.products.map((s, k) => ({ collectionId: row.id, productId: all.find((p) => p.slug === s)!.id, sortOrder: k })));
  console.log(`+ collection ${c.slug}`);
}

// pages, discount, banner
for (const [slug, p] of Object.entries(PAGES)) await db.insert(schema.pages).values({ slug, ...p }).onConflictDoNothing();
await db.insert(schema.discountCodes).values({ code: "WELCOME10", description: "10% off a first order", type: "percent", value: 10, perUserLimit: 1, active: true }).onConflictDoNothing();
await db.insert(schema.discountCodes).values({ code: "LAUNCHWEEK", description: "Example automatic campaign — switch on to run a site-wide sale", type: "percent", value: 20, automatic: true, active: false }).onConflictDoNothing();
if (!(await db.query.banners.findFirst())) {
  await db.insert(schema.banners).values({ text: "New: Foundry Kit — the front end of a SaaS, in one download. Use WELCOME10 for 10% off your first order.", link: "/products/foundry-kit", active: true });
}

// optional admin
const email = process.env.SEED_ADMIN_EMAIL, password = process.env.SEED_ADMIN_PASSWORD;
if (email && password) {
  const exists = await db.query.users.findFirst({ where: eq(schema.users.email, email.toLowerCase()) });
  if (!exists) {
    await db.insert(schema.users).values({ email: email.toLowerCase(), name: process.env.SEED_ADMIN_NAME ?? "Store admin", passwordHash: await hashPassword(password), role: "admin", emailVerifiedAt: new Date() });
    console.log(`+ admin ${email}`);
  }
}

console.log("✔ seed complete");
await pool.end();
