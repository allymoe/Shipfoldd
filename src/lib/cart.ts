import "server-only";
import { cookies } from "next/headers";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCurrentUser } from "./auth";
import { env } from "./env";
import { hmac, safeEqual } from "./crypto";
import type { Line } from "./pricing";
import type { Currency } from "./money";

const CART_COOKIE = "sf_cart";
export const CURRENCY_COOKIE = "sf_currency";
export const DISCOUNT_COOKIE = "sf_code";

const signId = (id: string) => `${id}.${hmac(env.appSecret, `cart:${id}`)}`;
function readSigned(v?: string) {
  if (!v) return null;
  const [id, sig] = v.split(".");
  return id && sig && safeEqual(sig, hmac(env.appSecret, `cart:${id}`)) ? id : null;
}

export async function getCurrency(): Promise<Currency> {
  const c = (await cookies()).get(CURRENCY_COOKIE)?.value;
  return c === "KES" ? "KES" : "USD";
}

/** Find the cart for this visitor without creating one (safe to call while rendering). */
export async function findCartId(): Promise<string | null> {
  const user = await getCurrentUser();
  if (user) {
    const c = await db.query.carts.findFirst({ where: eq(schema.carts.userId, user.id) });
    return c?.id ?? null;
  }
  const id = readSigned((await cookies()).get(CART_COOKIE)?.value);
  if (!id) return null;
  const c = await db.query.carts.findFirst({ where: and(eq(schema.carts.id, id), isNull(schema.carts.userId)) });
  return c?.id ?? null;
}

/** Get or create the cart (only call from server actions / route handlers — may set a cookie). */
export async function ensureCartId(): Promise<string> {
  const existing = await findCartId();
  if (existing) return existing;
  const user = await getCurrentUser();
  const [c] = await db.insert(schema.carts).values({ userId: user?.id ?? null }).returning();
  if (!user) {
    (await cookies()).set(CART_COOKIE, signId(c.id), { httpOnly: true, sameSite: "lax", secure: env.isProd, path: "/", maxAge: 60 * 60 * 24 * 60 });
  }
  return c.id;
}

/** After sign-in: move the anonymous cart's items into the user's cart. */
export async function mergeAnonymousCart(userId: string) {
  const jar = await cookies();
  const anonId = readSigned(jar.get(CART_COOKIE)?.value);
  jar.delete(CART_COOKIE);
  if (!anonId) return;
  const anon = await db.query.carts.findFirst({ where: and(eq(schema.carts.id, anonId), isNull(schema.carts.userId)) });
  if (!anon) return;
  let userCart = await db.query.carts.findFirst({ where: eq(schema.carts.userId, userId) });
  if (!userCart) {
    await db.update(schema.carts).set({ userId }).where(eq(schema.carts.id, anon.id));
    return;
  }
  const items = await db.query.cartItems.findMany({ where: eq(schema.cartItems.cartId, anon.id) });
  for (const it of items) {
    await db.insert(schema.cartItems).values({ cartId: userCart.id, productId: it.productId, collectionId: it.collectionId }).onConflictDoNothing();
  }
  await db.delete(schema.carts).where(eq(schema.carts.id, anon.id));
}

export async function ownedProductIds(userId: string | null | undefined): Promise<Set<string>> {
  if (!userId) return new Set();
  const rows = await db.select({ id: schema.entitlements.productId }).from(schema.entitlements)
    .where(and(eq(schema.entitlements.userId, userId), isNull(schema.entitlements.revokedAt)));
  return new Set(rows.map((r) => r.id));
}

/** Load priced lines for a cart (only published products / bundles). */
export async function cartLines(cartId: string | null): Promise<Line[]> {
  if (!cartId) return [];
  const items = await db.query.cartItems.findMany({ where: eq(schema.cartItems.cartId, cartId), orderBy: schema.cartItems.createdAt });
  return linesFor(items.map((i) => (i.productId ? { kind: "product" as const, id: i.productId } : { kind: "collection" as const, id: i.collectionId! })));
}

export async function linesFor(refs: { kind: "product" | "collection"; id: string }[]): Promise<Line[]> {
  const pIds = refs.filter((r) => r.kind === "product").map((r) => r.id);
  const cIds = refs.filter((r) => r.kind === "collection").map((r) => r.id);
  // only products with a downloadable file can be sold ("coming soon" products are skipped)
  const withFile = sql`exists (select 1 from product_versions pv where pv.product_id = "products"."id")`;
  const prods = pIds.length ? await db.query.products.findMany({ where: and(inArray(schema.products.id, pIds), eq(schema.products.status, "published"), withFile) }) : [];
  const cols = cIds.length ? await db.query.collections.findMany({ where: and(inArray(schema.collections.id, cIds), eq(schema.collections.published, true)) }) : [];
  const members = cIds.length ? await db.select({ c: schema.collectionProducts.collectionId, p: schema.collectionProducts.productId })
    .from(schema.collectionProducts).innerJoin(schema.products, eq(schema.products.id, schema.collectionProducts.productId))
    .where(and(inArray(schema.collectionProducts.collectionId, cIds), eq(schema.products.status, "published"), withFile)) : [];
  const out: Line[] = [];
  for (const r of refs) {
    if (r.kind === "product") {
      const p = prods.find((x) => x.id === r.id);
      if (p) out.push({ kind: "product", id: p.id, name: p.name, slug: p.slug, usd: p.priceUsd, kesOverride: p.priceKesOverride, productIds: [p.id] });
    } else {
      const c = cols.find((x) => x.id === r.id);
      if (c && c.bundlePriceUsd != null) {
        out.push({ kind: "collection", id: c.id, name: `${c.name} bundle`, slug: c.slug, usd: c.bundlePriceUsd, productIds: members.filter((m) => m.c === c.id).map((m) => m.p) });
      }
    }
  }
  return out;
}
