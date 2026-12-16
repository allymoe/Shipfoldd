/**
 * Packages and imports QA-passed catalogue products into the store database.
 * For each slug: builds the downloadable ZIP (source + README + licence + package.json), re-opens it
 * to verify every file is inside, uploads the live demo, screenshots and ZIP to storage, and writes
 * the product, images, version and code-preview rows using the existing schema. Idempotent.
 *
 *   npx tsx --conditions=react-server scripts/catalog/import-batch.ts <slug,slug,...>
 */
import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import { loadEnv } from "../load-env";
loadEnv();
const { db, schema, pool } = await import("../../src/db");
const { storage, mimeFor } = await import("../../src/lib/storage");
const { sha256 } = await import("../../src/lib/crypto");
const { eq } = await import("drizzle-orm");

const ROOT = path.resolve("seed-assets/catalog");
const manifest: Record<string, any> = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8")).map((p: any) => [p.slug, p]));
const slugs = process.argv[2].split(",");
const walk = (dir: string, base = dir): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(dir, e.name), base) : [path.relative(base, path.join(dir, e.name))]);
const cats = Object.fromEntries((await db.query.categories.findMany()).map((c) => [c.slug, c.id]));
const results: Record<string, { imported: boolean; zip: string; note?: string }> = {};

for (const slug of slugs) {
  const p = manifest[slug];
  const qa = JSON.parse(fs.readFileSync(path.join(ROOT, "qa", `${slug}.json`), "utf8"));
  if (!qa.passed) { results[slug] = { imported: false, zip: "skipped", note: "QA not passed" }; continue; }

  // 1. package
  const src = path.join(ROOT, slug, "src");
  const files = walk(src);
  const zip = new JSZip(); const folder = zip.folder(slug)!;
  for (const f of files) folder.file(f, fs.readFileSync(path.join(src, f)));
  if (!files.includes("package.json")) folder.file("package.json", JSON.stringify({ name: slug, private: true, version: "1.0.0", type: "module", scripts: { dev: "vite", build: "vite build", preview: "vite preview" }, devDependencies: { vite: "^7.0.0" } }, null, 2) + "\n");
  folder.file("README.md", `# ${p.name}\n\n${p.tagline}\n\n${p.description}\n\n## Getting started\n${p.installation}\n\n${p.documentation}\n\n## Licence\nUnlimited personal and client projects. You may not resell or redistribute the source files themselves. See LICENSE.txt.\n`);
  folder.file("LICENSE.txt", `${p.name} — Standard licence\n\nPermanent, worldwide, non-exclusive licence to use this product in unlimited personal and client projects.\nYou may modify it freely. You may not resell, share or redistribute the source files, alone or in another template, theme or UI kit.\n`);
  const buf = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  // 2. verify the package by re-opening it
  const check = await JSZip.loadAsync(buf);
  const inZip = Object.keys(check.files).filter((f) => !check.files[f].dir);
  const missing = [...files, "README.md", "LICENSE.txt", "package.json"].filter((f) => !inZip.includes(`${slug}/${f}`));
  if (missing.length || !inZip.includes(`${slug}/index.html`)) { results[slug] = { imported: false, zip: `missing ${missing.join(", ")}` }; continue; }

  // 3. import — insert, or refresh an existing listing so the store always matches the tested files
  const values = {
    slug, name: p.name, tagline: p.tagline, description: p.description, type: p.type, categoryId: cats[p.category] ?? null, status: "published" as const,
    priceUsd: p.priceUsd, features: p.features, techStack: p.techStack, tags: p.tags, whatsIncluded: p.included,
    documentation: p.documentation, installation: p.installation, dependencies: p.dependencies,
  };
  const existing = await db.query.products.findFirst({ where: eq(schema.products.slug, slug) });
  const hash = sha256(buf);
  if (existing) {
    const cur = await db.query.productVersions.findFirst({ where: eq(schema.productVersions.productId, existing.id) });
    if (cur?.sha256 === hash) { await db.update(schema.products).set(values).where(eq(schema.products.id, existing.id)); results[slug] = { imported: true, zip: "ok", note: "unchanged" }; continue; }
    await db.delete(schema.productImages).where(eq(schema.productImages.productId, existing.id));
    await db.delete(schema.productCodeSamples).where(eq(schema.productCodeSamples.productId, existing.id));
    await db.delete(schema.productVersions).where(eq(schema.productVersions.productId, existing.id));
    await db.update(schema.products).set(values).where(eq(schema.products.id, existing.id));
  }
  const row = existing ?? (await db.insert(schema.products).values({ ...values, publishedAt: new Date() }).returning())[0];
  const demoDir = path.join(ROOT, slug, "demo"); const prefix = `public/previews/${row.id}/${hash.slice(0, 10)}`; let bytes = 0;
  for (const rel of walk(demoDir)) { const b = fs.readFileSync(path.join(demoDir, rel)); bytes += b.length; await storage().put(`${prefix}/${rel}`, b, mimeFor(rel)); }
  for (const [i, v] of ["desktop", "mobile"].entries()) {
    const key = `public/products/${row.id}/images/${v}-${hash.slice(0, 8)}.jpg`;
    await storage().put(key, fs.readFileSync(path.join(ROOT, slug, "shots", `${v}.jpg`)), "image/jpeg");
    await db.insert(schema.productImages).values({ productId: row.id, storageKey: key, alt: `${p.name} — ${v} view`, sortOrder: i });
  }
  const zipKey = `private/products/${row.id}/files/${slug}-1.0.0.zip`;
  await storage().put(zipKey, buf, "application/zip");
  await db.insert(schema.productVersions).values({ productId: row.id, version: "1.0.0", notes: "First release.", storageKey: zipKey, fileName: `${slug}-1.0.0.zip`, sizeBytes: buf.length, sha256: hash });
  for (const [i, f] of p.codeFiles.entries()) {
    const code = fs.readFileSync(path.join(src, f), "utf8").split("\n").slice(0, 160).join("\n");
    await db.insert(schema.productCodeSamples).values({ productId: row.id, filename: f, language: f.split(".").pop() ?? "txt", code, sortOrder: i });
  }
  // code size = the source the buyer downloads (not the bundled demo, which includes React itself)
  const srcBytes = walk(src).reduce((n, rel) => n + fs.statSync(path.join(src, rel)).size, 0);
  void bytes;
  await db.update(schema.products).set({ previewPrefix: prefix, previewEntry: "index.html", codeSizeKb: Math.max(1, Math.round(srcBytes / 1024)) }).where(eq(schema.products.id, row.id));
  results[slug] = { imported: true, zip: `ok (${inZip.length} files, ${Math.round(buf.length / 1024)} KB)` };
}
fs.writeFileSync(path.join(ROOT, "qa", "_last-import.json"), JSON.stringify(results, null, 1));
console.log(JSON.stringify({ imported: Object.values(results).filter((r) => r.imported).length, problems: Object.fromEntries(Object.entries(results).filter(([, r]) => !r.imported)) }));
await pool.end();
