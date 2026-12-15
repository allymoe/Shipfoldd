import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { storage, mimeFor } from "@/lib/storage";

/**
 * Serves an uploaded live-demo bundle. Every response carries a CSP `sandbox` directive, so even when
 * opened directly the demo runs in an opaque origin: it cannot read the store's cookies or call its APIs
 * as the visitor. For an extra layer, route /demo/* through a separate hostname at your proxy or CDN.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string; path?: string[] }> }) {
  const { slug, path = [] } = await ctx.params;
  const p = await db.query.products.findFirst({ where: eq(schema.products.slug, slug), columns: { previewPrefix: true, previewEntry: true, status: true } });
  if (!p?.previewPrefix || p.status === "archived") return new Response("Not found", { status: 404 });
  const rel = path.length ? path.join("/") : p.previewEntry;
  if (rel.includes("..") || !/^[A-Za-z0-9._\-/]+$/.test(rel)) return new Response("Bad path", { status: 400 });
  let key = `${p.previewPrefix}/${rel}`;
  let obj = await storage().get(key);
  if (!obj && !rel.includes(".")) { key = `${p.previewPrefix}/${rel.replace(/\/$/, "")}/index.html`; obj = await storage().get(key); }
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, {
    headers: {
      "Content-Type": obj.contentType ?? mimeFor(key),
      "Content-Security-Policy": "sandbox allow-scripts allow-forms allow-popups allow-modals; frame-ancestors 'self'",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    },
  });
}
