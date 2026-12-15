"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { CURRENCY_COOKIE, ensureCartId, ownedProductIds } from "@/lib/cart";
import { randomToken } from "@/lib/crypto";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { emails } from "@/lib/email";
import { hasEntitlement } from "@/lib/downloads";

export type ActionState = { ok: boolean; message: string } | null;

export async function setCurrency(value: string) {
  const c = value === "KES" ? "KES" : "USD";
  (await cookies()).set(CURRENCY_COOKIE, c, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  const user = await getCurrentUser();
  if (user) await db.update(schema.users).set({ preferredCurrency: c }).where(eq(schema.users.id, user.id));
  revalidatePath("/", "layout");
}

const itemSchema = z.object({ kind: z.enum(["product", "collection"]), id: z.uuid() });

export async function addToCart(kind: string, id: string): Promise<ActionState> {
  const parsed = itemSchema.safeParse({ kind, id });
  if (!parsed.success) return { ok: false, message: "That item can't be added." };
  const user = await getCurrentUser();
  if (parsed.data.kind === "product") {
    const p = await db.query.products.findFirst({ where: and(eq(schema.products.id, id), eq(schema.products.status, "published")) });
    if (!p) return { ok: false, message: "That product isn't available." };
    const file = await db.query.productVersions.findFirst({ where: eq(schema.productVersions.productId, p.id), columns: { id: true } });
    if (!file) return { ok: false, message: "This product is coming soon and can't be bought yet." };
    if ((await ownedProductIds(user?.id)).has(p.id)) return { ok: false, message: "You already own this — find it in your library." };
  } else {
    const c = await db.query.collections.findFirst({ where: and(eq(schema.collections.id, id), eq(schema.collections.published, true)) });
    if (!c || c.bundlePriceUsd == null) return { ok: false, message: "That bundle isn't available." };
  }
  const cartId = await ensureCartId();
  await db.insert(schema.cartItems).values({
    cartId, productId: parsed.data.kind === "product" ? id : null, collectionId: parsed.data.kind === "collection" ? id : null,
  }).onConflictDoNothing();
  revalidatePath("/", "layout");
  return { ok: true, message: "Added to your cart." };
}

export async function removeFromCart(itemKind: string, id: string) {
  const parsed = itemSchema.safeParse({ kind: itemKind, id });
  if (!parsed.success) return;
  const cartId = await ensureCartId();
  const col = parsed.data.kind === "product" ? schema.cartItems.productId : schema.cartItems.collectionId;
  await db.delete(schema.cartItems).where(and(eq(schema.cartItems.cartId, cartId), eq(col, id)));
  revalidatePath("/", "layout");
}

export async function buyNow(kind: string, id: string) {
  const r = await addToCart(kind, id);
  if (r && !r.ok && r.message.startsWith("You already own")) redirect("/account/library");
  redirect("/checkout");
}

export async function subscribeNewsletter(_: ActionState, form: FormData): Promise<ActionState> {
  const email = z.email().max(254).safeParse(String(form.get("email") ?? "").trim());
  if (!email.success) return { ok: false, message: "Enter a valid e-mail address." };
  const rl = await rateLimit(`newsletter:${await clientIp()}`, 5, 3600);
  if (!rl.ok) return { ok: false, message: "Too many attempts. Try again later." };
  const source = String(form.get("source") ?? "footer").slice(0, 30);
  await db.execute(sql`insert into newsletter_subscribers (email, unsubscribe_token, source)
    values (${email.data}, ${randomToken(18)}, ${source})
    on conflict (lower(email)) do update set subscribed = true, updated_at = now()`);
  return { ok: true, message: "You're subscribed. Thanks!" };
}

export async function toggleFavorite(productId: string) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!z.uuid().safeParse(productId).success) return;
  const existing = await db.query.favorites.findFirst({ where: and(eq(schema.favorites.userId, user.id), eq(schema.favorites.productId, productId)) });
  if (existing) await db.delete(schema.favorites).where(and(eq(schema.favorites.userId, user.id), eq(schema.favorites.productId, productId)));
  else await db.insert(schema.favorites).values({ userId: user.id, productId }).onConflictDoNothing();
  revalidatePath("/account/favorites");
  return !existing;
}

const inquirySchema = z.object({
  productId: z.uuid().optional().or(z.literal("")),
  email: z.email().max(254),
  name: z.string().max(100).optional(),
  kind: z.enum(["question", "improvement", "problem"]),
  message: z.string().trim().min(10, "Please write at least a sentence.").max(4000),
  website: z.string().max(0).optional(), // honeypot
});

export async function submitInquiry(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = inquirySchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  const rl = await rateLimit(`inquiry:${await clientIp()}`, 5, 3600);
  if (!rl.ok) return { ok: false, message: "You've sent several messages already — we'll get back to you soon." };
  const user = await getCurrentUser();
  const d = parsed.data;
  await db.insert(schema.inquiries).values({
    productId: d.productId || null, userId: user?.id ?? null, email: d.email, name: d.name ?? user?.name ?? "", kind: d.kind, message: d.message,
  });
  await emails.adminAlert(`New ${d.kind} from ${d.email}`, d.message);
  return { ok: true, message: "Thanks — we usually reply within a day." };
}

const reviewSchema = z.object({ productId: z.uuid(), rating: z.coerce.number().int().min(1).max(5), body: z.string().trim().max(2000).default("") });

export async function submitReview(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Sign in to leave a review." };
  const parsed = reviewSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: "Choose a rating from 1 to 5." };
  const { productId, rating, body } = parsed.data;
  if (!(await hasEntitlement(user.id, productId))) return { ok: false, message: "Only customers who own this product can review it." };
  await db.insert(schema.reviews).values({ productId, userId: user.id, rating, body })
    .onConflictDoUpdate({ target: [schema.reviews.productId, schema.reviews.userId], set: { rating, body, createdAt: new Date() } });
  await db.execute(sql`update products set
      rating_avg = coalesce((select avg(rating) from reviews where product_id = ${productId} and not hidden), 0),
      rating_count = (select count(*) from reviews where product_id = ${productId} and not hidden)
    where id = ${productId}`);
  const p = await db.query.products.findFirst({ where: eq(schema.products.id, productId), columns: { slug: true } });
  if (p) revalidatePath(`/products/${p.slug}`);
  return { ok: true, message: "Thanks for your review!" };
}
