import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { adminOrNull } from "@/lib/auth";
import { isSameOrigin, clientIp } from "@/lib/request";
import { storeUpload, extractPreviewBundle, UploadError } from "@/lib/uploads";
import { audit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";

export const maxDuration = 300;

/** Admin-only uploads: screenshots, preview videos, product ZIPs and live-demo bundles. */
export async function POST(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return Response.json({ error: "Not authorised" }, { status: 401 });
  if (!isSameOrigin(req)) return Response.json({ error: "Bad origin" }, { status: 403 });
  if (!(await rateLimit(`upload:${admin.id}`, 120, 3600)).ok) return Response.json({ error: "Too many uploads" }, { status: 429 });

  let form: FormData;
  try { form = await req.formData(); } catch { return Response.json({ error: "Upload failed — the file may be too large." }, { status: 400 }); }
  const kind = String(form.get("kind") ?? "");
  const productId = String(form.get("productId") ?? "");
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return Response.json({ error: "Choose a file." }, { status: 400 });
  if (!/^[0-9a-f-]{36}$/.test(productId)) return Response.json({ error: "Unknown product." }, { status: 400 });
  const product = await db.query.products.findFirst({ where: eq(schema.products.id, productId) });
  if (!product) return Response.json({ error: "Unknown product." }, { status: 404 });
  const buf = Buffer.from(await file.arrayBuffer());
  const ip = await clientIp();

  try {
    if (kind === "image") {
      const up = await storeUpload(buf, "image", `products/${productId}/images`);
      const [{ n }] = await db.select({ n: sql<number>`coalesce(max(sort_order), -1)::int + 1` }).from(schema.productImages).where(eq(schema.productImages.productId, productId));
      await db.insert(schema.productImages).values({ productId, storageKey: up.key, alt: String(form.get("alt") ?? "").slice(0, 200) || `${product.name} screenshot`, sortOrder: n });
    } else if (kind === "poster") {
      const up = await storeUpload(buf, "image", `products/${productId}/poster`);
      await db.update(schema.products).set({ posterKey: up.key }).where(eq(schema.products.id, productId));
    } else if (kind === "video") {
      const up = await storeUpload(buf, "video", `products/${productId}/video`);
      await db.update(schema.products).set({ videoKey: up.key }).where(eq(schema.products.id, productId));
    } else if (kind === "zip") {
      const version = String(form.get("version") ?? "").trim().slice(0, 30);
      if (!/^[0-9A-Za-z.\-+]+$/.test(version)) return Response.json({ error: "Enter a version like 1.0.0" }, { status: 400 });
      const up = await storeUpload(buf, "zip", `products/${productId}/files`);
      await db.insert(schema.productVersions).values({
        productId, version, notes: String(form.get("notes") ?? "").slice(0, 2000), storageKey: up.key,
        fileName: file.name.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 120) || "download.zip", sizeBytes: up.size, sha256: up.sha256,
      });
    } else if (kind === "demo") {
      const { prefix, entry } = await extractPreviewBundle(buf, productId);
      await db.update(schema.products).set({ previewPrefix: prefix, previewEntry: entry }).where(eq(schema.products.id, productId));
    } else {
      return Response.json({ error: "Unknown upload type." }, { status: 400 });
    }
  } catch (e) {
    if (e instanceof UploadError) return Response.json({ error: e.message }, { status: 400 });
    console.error("[upload] failed", e);
    return Response.json({ error: "The upload couldn't be stored. Check the storage configuration." }, { status: 500 });
  }
  await audit({ actorId: admin.id, action: `upload.${kind}`, entityType: "product", entityId: productId, ip, metadata: { name: file.name, size: file.size } });
  revalidatePath("/", "layout");
  return Response.json({ ok: true });
}
