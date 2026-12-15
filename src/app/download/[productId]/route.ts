import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { hasEntitlement, latestVersion, verifyDownload } from "@/lib/downloads";
import { storage } from "@/lib/storage";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp, userAgent } from "@/lib/request";
import { audit } from "@/lib/audit";

/**
 * Protected file delivery. Requires: a signed-in user, a short-lived link signed for that same user
 * and product, and an active (non-revoked) entitlement. Always serves the newest version.
 */
export async function GET(req: Request, ctx: { params: Promise<{ productId: string }> }) {
  const { productId } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return Response.redirect(new URL(`/login?next=/account/library`, req.url), 303);
  const token = new URL(req.url).searchParams.get("t") ?? "";
  const t = verifyDownload(token);
  if (!t || t.u !== user.id || t.p !== productId) {
    return new Response("This download link has expired. Open your library and click Download again.", { status: 403 });
  }
  const ip = await clientIp();
  const rl = await rateLimit(`dl:${user.id}`, 30, 3600);
  if (!rl.ok) return new Response("Too many downloads in the last hour. Try again later.", { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
  if (!(await hasEntitlement(user.id, productId))) {
    await audit({ actorId: user.id, action: "download.denied", entityType: "product", entityId: productId, ip });
    return new Response("You don't have access to this product.", { status: 403 });
  }
  const v = await latestVersion(productId);
  if (!v) return new Response("No file has been uploaded for this product yet. We've been notified.", { status: 404 });
  const product = await db.query.products.findFirst({ where: eq(schema.products.id, productId), columns: { slug: true } });
  await db.insert(schema.downloads).values({ userId: user.id, productId, versionId: v.id, ip, userAgent: await userAgent() });

  const fileName = `${product?.slug ?? "product"}-${v.version}.zip`.replace(/[^A-Za-z0-9._-]/g, "_");
  const signed = await storage().signedDownloadUrl(v.storageKey, fileName, 60);
  if (signed) return Response.redirect(signed, 302);
  const obj = await storage().get(v.storageKey);
  if (!obj) return new Response("File missing from storage. We've been notified.", { status: 500 });
  return new Response(obj.body, {
    headers: {
      "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="${fileName}"`,
      ...(obj.size ? { "Content-Length": String(obj.size) } : {}), "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    },
  });
}
