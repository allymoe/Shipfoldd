"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { adminOrNull, createAuthToken, destroyAllSessions } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { clientIp } from "@/lib/request";
import { slugify } from "@/lib/text";
import { saveSettings, getSettings, type SiteSettings } from "@/lib/settings";
import { refundOrder } from "@/lib/orders";
import { storage } from "@/lib/storage";
import { emails } from "@/lib/email";
import { env } from "@/lib/env";

export type AdminState = { ok?: string; error?: string } | null;

async function guard() {
  const admin = await adminOrNull();
  if (!admin) throw new Error("Not authorised");
  return { admin, ip: await clientIp() };
}
const lines = (v: FormDataEntryValue | null) => String(v ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
const csv = (v: FormDataEntryValue | null) => String(v ?? "").split(",").map((s) => s.trim()).filter(Boolean);
const cents = (v: FormDataEntryValue | null) => { const s = String(v ?? "").trim(); return s === "" ? null : Math.round(Number(s) * 100); };
const fail = (e: unknown): AdminState => ({ error: e instanceof z.ZodError ? e.issues[0].message : (e as Error).message });
const uniqueViolation = (e: unknown) => (e as { code?: string; cause?: { code?: string } }).code === "23505" || (e as { cause?: { code?: string } }).cause?.code === "23505";

/* ─────────── products ─────────── */
const productSchema = z.object({
  name: z.string().trim().min(2, "Give the product a name.").max(120),
  slug: z.string().trim().max(80).optional(),
  tagline: z.string().trim().max(200).default(""),
  description: z.string().max(20000).default(""),
  type: z.enum(["template", "component", "app"]),
  categoryId: z.string().optional(),
  status: z.enum(["draft", "published", "archived"]),
  price: z.coerce.number().min(0).max(100000),
  compareAt: z.string().optional(),
  priceKes: z.string().optional(),
  documentation: z.string().max(50000).default(""),
  installation: z.string().max(20000).default(""),
  demoUrl: z.string().trim().max(500).optional(),
  dependencies: z.coerce.number().int().min(0).max(999).default(0),
  codeSizeKb: z.string().optional(),
  metaTitle: z.string().max(120).optional(),
  metaDescription: z.string().max(300).optional(),
});

export async function saveProduct(id: string | null, _: AdminState, form: FormData): Promise<AdminState> {
  try {
    const { admin, ip } = await guard();
    const d = productSchema.parse(Object.fromEntries(form));
    if (d.demoUrl && !/^https:\/\//.test(d.demoUrl)) return { error: "The external demo URL must start with https://" };
    const slug = slugify(d.slug || d.name);
    if (!slug) return { error: "The URL slug can't be empty." };
    const values = {
      name: d.name, slug, tagline: d.tagline, description: d.description, type: d.type,
      categoryId: d.categoryId && /^[0-9a-f-]{36}$/.test(d.categoryId) ? d.categoryId : null,
      status: d.status, priceUsd: Math.round(d.price * 100), compareAtUsd: cents(form.get("compareAt")), priceKesOverride: cents(form.get("priceKes")),
      features: lines(form.get("features")), techStack: csv(form.get("techStack")), tags: csv(form.get("tags")), whatsIncluded: lines(form.get("whatsIncluded")),
      documentation: d.documentation, installation: d.installation, demoUrl: d.demoUrl || null, dependencies: d.dependencies,
      codeSizeKb: d.codeSizeKb ? Number(d.codeSizeKb) || null : null, featured: form.get("featured") === "on",
      metaTitle: d.metaTitle || null, metaDescription: d.metaDescription || null,
    };
    let productId = id;
    if (id) {
      const before = await db.query.products.findFirst({ where: eq(schema.products.id, id) });
      if (!before) return { error: "Product not found." };
      await db.update(schema.products).set({ ...values, publishedAt: d.status === "published" ? (before.publishedAt ?? new Date()) : before.publishedAt }).where(eq(schema.products.id, id));
      await audit({ actorId: admin.id, action: "product.updated", entityType: "product", entityId: id, ip, metadata: { status: d.status, price: values.priceUsd } });
    } else {
      const [p] = await db.insert(schema.products).values({ ...values, publishedAt: d.status === "published" ? new Date() : null }).returning();
      productId = p.id;
      await audit({ actorId: admin.id, action: "product.created", entityType: "product", entityId: p.id, ip });
    }
    revalidatePath("/", "layout");
    if (!id) redirect(`/admin/products/${productId}?created=1`);
    return { ok: "Product saved." };
  } catch (e) {
    if ((e as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw e;
    if (uniqueViolation(e)) return { error: "Another product already uses that URL slug." };
    return fail(e);
  }
}

export async function deleteProduct(id: string) {
  const { admin, ip } = await guard();
  const sold = await db.query.orderItems.findFirst({ where: eq(schema.orderItems.productId, id) });
  if (sold) {
    // keep history intact: archive instead of deleting anything customers have bought
    await db.update(schema.products).set({ status: "archived" }).where(eq(schema.products.id, id));
    await audit({ actorId: admin.id, action: "product.archived", entityType: "product", entityId: id, ip });
  } else {
    const [images, versions, p] = await Promise.all([
      db.query.productImages.findMany({ where: eq(schema.productImages.productId, id) }),
      db.query.productVersions.findMany({ where: eq(schema.productVersions.productId, id) }),
      db.query.products.findFirst({ where: eq(schema.products.id, id) }),
    ]);
    await db.delete(schema.products).where(eq(schema.products.id, id));
    for (const k of [...images.map((i) => i.storageKey), ...versions.map((v) => v.storageKey), p?.videoKey, p?.posterKey, p?.previewPrefix]) if (k) await storage().delete(k).catch(() => {});
    await audit({ actorId: admin.id, action: "product.deleted", entityType: "product", entityId: id, ip, metadata: { name: p?.name } });
  }
  revalidatePath("/", "layout");
  redirect("/admin/products");
}

export async function deleteImage(imageId: string) {
  const { admin, ip } = await guard();
  const [img] = await db.delete(schema.productImages).where(eq(schema.productImages.id, imageId)).returning();
  if (img) { await storage().delete(img.storageKey).catch(() => {}); await audit({ actorId: admin.id, action: "media.deleted", entityType: "product", entityId: img.productId, ip }); }
  revalidatePath("/", "layout");
}

export async function moveImage(imageId: string, dir: -1 | 1) {
  await guard();
  const img = await db.query.productImages.findFirst({ where: eq(schema.productImages.id, imageId) });
  if (!img) return;
  const all = await db.query.productImages.findMany({ where: eq(schema.productImages.productId, img.productId), orderBy: [schema.productImages.sortOrder, schema.productImages.createdAt] });
  const i = all.findIndex((x) => x.id === imageId); const j = i + dir;
  if (j < 0 || j >= all.length) return;
  [all[i], all[j]] = [all[j], all[i]];
  await Promise.all(all.map((x, k) => db.update(schema.productImages).set({ sortOrder: k }).where(eq(schema.productImages.id, x.id))));
  revalidatePath("/", "layout");
}

export async function removeVideo(productId: string) {
  const { admin, ip } = await guard();
  const p = await db.query.products.findFirst({ where: eq(schema.products.id, productId) });
  if (p?.videoKey) await storage().delete(p.videoKey).catch(() => {});
  await db.update(schema.products).set({ videoKey: null }).where(eq(schema.products.id, productId));
  await audit({ actorId: admin.id, action: "media.video_removed", entityType: "product", entityId: productId, ip });
  revalidatePath("/", "layout");
}

export async function removeDemoBundle(productId: string) {
  const { admin, ip } = await guard();
  await db.update(schema.products).set({ previewPrefix: null }).where(eq(schema.products.id, productId));
  await audit({ actorId: admin.id, action: "preview.removed", entityType: "product", entityId: productId, ip });
  revalidatePath("/", "layout");
}

export async function deleteVersion(versionId: string) {
  const { admin, ip } = await guard();
  const v = await db.query.productVersions.findFirst({ where: eq(schema.productVersions.id, versionId) });
  if (!v) return;
  const used = await db.query.downloads.findFirst({ where: eq(schema.downloads.versionId, versionId) });
  await db.delete(schema.productVersions).where(eq(schema.productVersions.id, versionId));
  if (!used) await storage().delete(v.storageKey).catch(() => {});
  await audit({ actorId: admin.id, action: "file.deleted", entityType: "product", entityId: v.productId, ip, metadata: { version: v.version } });
  revalidatePath("/", "layout");
}

export async function saveCodeSample(productId: string, sampleId: string | null, _: AdminState, form: FormData): Promise<AdminState> {
  try {
    await guard();
    const d = z.object({ filename: z.string().trim().min(1).max(100), language: z.string().max(20).default("html"), code: z.string().min(1).max(100000) }).parse(Object.fromEntries(form));
    if (sampleId) await db.update(schema.productCodeSamples).set(d).where(eq(schema.productCodeSamples.id, sampleId));
    else await db.insert(schema.productCodeSamples).values({ ...d, productId, sortOrder: Date.now() % 100000 });
    revalidatePath("/", "layout");
    return { ok: "Code sample saved." };
  } catch (e) { return fail(e); }
}

export async function deleteCodeSample(sampleId: string) {
  await guard();
  await db.delete(schema.productCodeSamples).where(eq(schema.productCodeSamples.id, sampleId));
  revalidatePath("/", "layout");
}

/* ─────────── categories ─────────── */
export async function saveCategory(id: string | null, _: AdminState, form: FormData): Promise<AdminState> {
  try {
    const { admin, ip } = await guard();
    const d = z.object({ name: z.string().trim().min(2).max(80), slug: z.string().optional(), description: z.string().max(500).default(""), sortOrder: z.coerce.number().int().default(0) }).parse(Object.fromEntries(form));
    const values = { name: d.name, slug: slugify(d.slug || d.name), description: d.description, sortOrder: d.sortOrder };
    if (id) await db.update(schema.categories).set(values).where(eq(schema.categories.id, id));
    else await db.insert(schema.categories).values(values);
    await audit({ actorId: admin.id, action: id ? "category.updated" : "category.created", entityType: "category", entityId: id ?? values.slug, ip });
    revalidatePath("/", "layout");
    return { ok: "Category saved." };
  } catch (e) { return uniqueViolation(e) ? { error: "That slug is already used." } : fail(e); }
}

export async function deleteCategory(id: string) {
  const { admin, ip } = await guard();
  await db.delete(schema.categories).where(eq(schema.categories.id, id));
  await audit({ actorId: admin.id, action: "category.deleted", entityType: "category", entityId: id, ip });
  revalidatePath("/", "layout");
}

/* ─────────── collections ─────────── */
export async function saveCollection(id: string | null, _: AdminState, form: FormData): Promise<AdminState> {
  try {
    const { admin, ip } = await guard();
    const d = z.object({ name: z.string().trim().min(2).max(100), slug: z.string().optional(), description: z.string().max(1000).default(""), sortOrder: z.coerce.number().int().default(0) }).parse(Object.fromEntries(form));
    const productIds = form.getAll("productIds").map(String).filter((x) => /^[0-9a-f-]{36}$/.test(x));
    const values = {
      name: d.name, slug: slugify(d.slug || d.name), description: d.description, sortOrder: d.sortOrder,
      bundlePriceUsd: cents(form.get("bundlePrice")), featured: form.get("featured") === "on", published: form.get("published") === "on",
    };
    let cid = id;
    if (id) await db.update(schema.collections).set(values).where(eq(schema.collections.id, id));
    else cid = (await db.insert(schema.collections).values(values).returning())[0].id;
    await db.delete(schema.collectionProducts).where(eq(schema.collectionProducts.collectionId, cid!));
    if (productIds.length) await db.insert(schema.collectionProducts).values(productIds.map((p, i) => ({ collectionId: cid!, productId: p, sortOrder: i })));
    await audit({ actorId: admin.id, action: id ? "collection.updated" : "collection.created", entityType: "collection", entityId: cid!, ip, metadata: { products: productIds.length } });
    revalidatePath("/", "layout");
    if (!id) redirect(`/admin/collections/${cid}`);
    return { ok: "Collection saved." };
  } catch (e) {
    if ((e as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw e;
    return uniqueViolation(e) ? { error: "That slug is already used." } : fail(e);
  }
}

export async function deleteCollection(id: string) {
  const { admin, ip } = await guard();
  await db.delete(schema.collections).where(eq(schema.collections.id, id));
  await audit({ actorId: admin.id, action: "collection.deleted", entityType: "collection", entityId: id, ip });
  revalidatePath("/", "layout");
  redirect("/admin/collections");
}

/* ─────────── discounts ─────────── */
export async function saveDiscount(id: string | null, _: AdminState, form: FormData): Promise<AdminState> {
  try {
    const { admin, ip } = await guard();
    const d = z.object({
      code: z.string().trim().min(3, "Codes need at least 3 characters.").max(40).regex(/^[A-Za-z0-9_-]+$/, "Use letters, numbers, - and _ only."),
      description: z.string().max(200).default(""), type: z.enum(["percent", "fixed"]), value: z.coerce.number().positive(),
      minSubtotal: z.string().optional(), maxRedemptions: z.string().optional(), perUserLimit: z.string().optional(),
      startsAt: z.string().optional(), endsAt: z.string().optional(),
    }).parse(Object.fromEntries(form));
    if (d.type === "percent" && d.value > 100) return { error: "A percentage can't be more than 100." };
    const int = (s?: string) => (s && s.trim() ? Math.max(0, Math.round(Number(s))) : null);
    const values = {
      code: d.code.toUpperCase(), description: d.description, type: d.type,
      value: d.type === "percent" ? Math.round(d.value) : Math.round(d.value * 100),
      minSubtotalUsd: cents(form.get("minSubtotal")) ?? 0, maxRedemptions: int(d.maxRedemptions), perUserLimit: int(d.perUserLimit),
      productIds: form.getAll("productIds").map(String).filter((x) => /^[0-9a-f-]{36}$/.test(x)),
      automatic: form.get("automatic") === "on", active: form.get("active") === "on",
      startsAt: d.startsAt ? new Date(d.startsAt) : null, endsAt: d.endsAt ? new Date(d.endsAt) : null,
    };
    if (id) await db.update(schema.discountCodes).set(values).where(eq(schema.discountCodes.id, id));
    else await db.insert(schema.discountCodes).values(values);
    await audit({ actorId: admin.id, action: id ? "discount.updated" : "discount.created", entityType: "discount", entityId: id ?? values.code, ip, metadata: { type: values.type, value: values.value } });
    revalidatePath("/admin/discounts"); revalidatePath("/", "layout");
    return { ok: "Discount saved." };
  } catch (e) { return uniqueViolation(e) ? { error: "That code already exists." } : fail(e); }
}

export async function deleteDiscount(id: string) {
  const { admin, ip } = await guard();
  const used = await db.query.orders.findFirst({ where: eq(schema.orders.discountCodeId, id) });
  if (used) await db.update(schema.discountCodes).set({ active: false }).where(eq(schema.discountCodes.id, id));
  else await db.delete(schema.discountCodes).where(eq(schema.discountCodes.id, id));
  await audit({ actorId: admin.id, action: used ? "discount.deactivated" : "discount.deleted", entityType: "discount", entityId: id, ip });
  revalidatePath("/admin/discounts");
}

/* ─────────── orders ─────────── */
export async function adminRefund(orderId: string, _: AdminState, form: FormData): Promise<AdminState> {
  try {
    const { admin, ip } = await guard();
    const amountStr = String(form.get("amount") ?? "").trim();
    const order = await db.query.orders.findFirst({ where: eq(schema.orders.id, orderId) });
    if (!order) return { error: "Order not found." };
    const amount = amountStr ? Math.round(Number(amountStr) * 100) : undefined;
    if (amount !== undefined && (!Number.isFinite(amount) || amount <= 0)) return { error: "Enter a positive amount, or leave it empty for a full refund." };
    const r = await refundOrder(orderId, { amount, reason: String(form.get("reason") ?? "").slice(0, 500), revokeAccess: form.get("revoke") === "on", adminId: admin.id, ip });
    revalidatePath(`/admin/orders/${orderId}`);
    return { ok: r.manual ? "Refund recorded. This gateway doesn't support automatic refunds — send the money back from its dashboard (e.g. M-Pesa reversal)." : `Refund ${r.status}.` };
  } catch (e) { return fail(e); }
}

export async function resendReceipt(orderId: string) {
  const { admin, ip } = await guard();
  const o = await db.query.orders.findFirst({ where: eq(schema.orders.id, orderId) });
  if (!o || o.status !== "paid") return;
  const items = await db.query.orderItems.findMany({ where: eq(schema.orderItems.orderId, o.id) });
  const { formatMoney } = await import("@/lib/money");
  await emails.orderReceipt(o.email, { number: o.number, id: o.id, totalLabel: formatMoney(o.total, o.currency), items: items.map((i) => i.name) });
  await audit({ actorId: admin.id, action: "order.receipt_resent", entityType: "order", entityId: o.id, ip });
}

export async function recheckPayment(paymentId: string) {
  const { admin, ip } = await guard();
  const { confirmPayment } = await import("@/lib/orders");
  const r = await confirmPayment(paymentId);
  await audit({ actorId: admin.id, action: "payment.rechecked", entityType: "payment", entityId: paymentId, ip, metadata: r });
  revalidatePath("/admin/orders", "layout");
}

/* ─────────── customers ─────────── */
export async function setUserDisabled(userId: string, disabled: boolean) {
  const { admin, ip } = await guard();
  if (userId === admin.id) return;
  await db.update(schema.users).set({ disabledAt: disabled ? new Date() : null }).where(eq(schema.users.id, userId));
  if (disabled) await destroyAllSessions(userId);
  await audit({ actorId: admin.id, action: disabled ? "user.disabled" : "user.enabled", entityType: "user", entityId: userId, ip });
  revalidatePath(`/admin/customers/${userId}`);
}

export async function setUserRole(userId: string, role: "admin" | "customer") {
  const { admin, ip } = await guard();
  if (userId === admin.id) return;
  await db.update(schema.users).set({ role }).where(eq(schema.users.id, userId));
  await destroyAllSessions(userId);
  await audit({ actorId: admin.id, action: "user.role_changed", entityType: "user", entityId: userId, ip, metadata: { role } });
  revalidatePath(`/admin/customers/${userId}`);
}

export async function grantProduct(userId: string, _: AdminState, form: FormData): Promise<AdminState> {
  const { admin, ip } = await guard();
  const productId = String(form.get("productId") ?? "");
  if (!/^[0-9a-f-]{36}$/.test(productId)) return { error: "Choose a product." };
  const exists = await db.query.entitlements.findFirst({ where: and(eq(schema.entitlements.userId, userId), eq(schema.entitlements.productId, productId), isNull(schema.entitlements.revokedAt)) });
  if (exists) return { error: "They already have this product." };
  await db.insert(schema.entitlements).values({ userId, productId, source: "admin_grant" });
  await audit({ actorId: admin.id, action: "entitlement.granted", entityType: "user", entityId: userId, ip, metadata: { productId } });
  revalidatePath(`/admin/customers/${userId}`);
  return { ok: "Access granted." };
}

export async function revokeEntitlement(entitlementId: string) {
  const { admin, ip } = await guard();
  const [e] = await db.update(schema.entitlements).set({ revokedAt: new Date() }).where(eq(schema.entitlements.id, entitlementId)).returning();
  if (e) await audit({ actorId: admin.id, action: "entitlement.revoked", entityType: "user", entityId: e.userId, ip, metadata: { productId: e.productId } });
  revalidatePath("/admin/customers", "layout");
}

export async function sendResetLink(userId: string) {
  const { admin, ip } = await guard();
  const u = await db.query.users.findFirst({ where: eq(schema.users.id, userId) });
  if (!u) return;
  await emails.passwordReset(u.email, await createAuthToken(u.id, "password_reset", 60));
  await audit({ actorId: admin.id, action: "user.reset_link_sent", entityType: "user", entityId: userId, ip });
}

/* ─────────── reviews & inquiries ─────────── */
export async function setReviewHidden(reviewId: string, hidden: boolean) {
  const { admin, ip } = await guard();
  const [r] = await db.update(schema.reviews).set({ hidden }).where(eq(schema.reviews.id, reviewId)).returning();
  if (r) {
    await db.execute(sql`update products set rating_avg = coalesce((select avg(rating) from reviews where product_id = ${r.productId} and not hidden), 0),
      rating_count = (select count(*) from reviews where product_id = ${r.productId} and not hidden) where id = ${r.productId}`);
    await audit({ actorId: admin.id, action: hidden ? "review.hidden" : "review.shown", entityType: "review", entityId: reviewId, ip });
  }
  revalidatePath("/", "layout");
}

export async function setInquiryStatus(id: string, status: "open" | "answered" | "closed") {
  await guard();
  await db.update(schema.inquiries).set({ status }).where(eq(schema.inquiries.id, id));
  revalidatePath("/admin/inquiries");
}

/* ─────────── notifications ─────────── */
export async function sendBroadcast(_: AdminState, form: FormData): Promise<AdminState> {
  try {
    const { admin, ip } = await guard();
    const d = z.object({ subject: z.string().trim().min(3).max(150), body: z.string().trim().min(10).max(20000), audience: z.string().min(3).max(60) }).parse(Object.fromEntries(form));
    let recipients: { email: string; unsub?: string }[] = [];
    if (d.audience === "newsletter") {
      recipients = (await db.query.newsletterSubscribers.findMany({ where: eq(schema.newsletterSubscribers.subscribed, true) })).map((s) => ({ email: s.email, unsub: s.unsubscribeToken }));
    } else if (d.audience === "opted_in") {
      recipients = (await db.query.users.findMany({ where: and(eq(schema.users.marketingOptIn, true), isNull(schema.users.disabledAt)) })).map((u) => ({ email: u.email }));
    } else if (d.audience === "buyers") {
      const r = await db.execute<{ email: string }>(sql`select distinct u.email from users u join orders o on o.user_id = u.id where o.status in ('paid','partially_refunded') and u.disabled_at is null`);
      recipients = r.rows.map((x) => ({ email: x.email }));
    } else if (d.audience.startsWith("product:")) {
      const pid = d.audience.slice(8);
      if (!/^[0-9a-f-]{36}$/.test(pid)) return { error: "Unknown product." };
      const r = await db.execute<{ email: string }>(sql`select distinct u.email from users u join entitlements e on e.user_id = u.id where e.product_id = ${pid} and e.revoked_at is null and u.disabled_at is null`);
      recipients = r.rows.map((x) => ({ email: x.email }));
    } else return { error: "Choose an audience." };
    if (form.get("test") === "on") recipients = [{ email: admin.email }];
    let sent = 0;
    for (const r of recipients) {
      if (await emails.broadcast(r.email, d.subject, d.body, r.unsub ? `${env.appUrl}/unsubscribe?token=${r.unsub}` : undefined)) sent++;
    }
    if (form.get("test") !== "on") await db.insert(schema.broadcasts).values({ subject: d.subject, body: d.body, audience: d.audience, sentCount: sent, createdBy: admin.id });
    await audit({ actorId: admin.id, action: "broadcast.sent", entityType: "broadcast", ip, metadata: { audience: d.audience, sent, test: form.get("test") === "on" } });
    revalidatePath("/admin/notifications");
    return { ok: `Sent to ${sent} of ${recipients.length} recipient${recipients.length === 1 ? "" : "s"}.` };
  } catch (e) { return fail(e); }
}

/* ─────────── content & settings ─────────── */
export async function saveSiteSettings(_: AdminState, form: FormData): Promise<AdminState> {
  try {
    const { admin, ip } = await guard();
    const current = await getSettings();
    const section = String(form.get("section"));
    let patch: Partial<SiteSettings> = {};
    if (section === "store") {
      const d = z.object({
        siteName: z.string().trim().min(1).max(60), supportEmail: z.email(), kesPerUsd: z.coerce.number().positive().max(10000),
        refundDays: z.coerce.number().int().min(0).max(365), gaMeasurementId: z.string().trim().max(30).regex(/^(G-[A-Z0-9]+)?$/, "Use a GA4 measurement ID like G-XXXXXXX, or leave it empty."),
      }).parse(Object.fromEntries(form));
      patch = { ...d, payments: { stripe: form.get("pay_stripe") === "on", paypal: form.get("pay_paypal") === "on", mpesa: form.get("pay_mpesa") === "on", paystack: form.get("pay_paystack") === "on" } };
    } else if (section === "homepage") {
      const d = z.object({ tagline: z.string().max(200), description: z.string().max(400), heroTitle: z.string().min(3).max(140), heroSubtitle: z.string().max(400) }).parse(Object.fromEntries(form));
      patch = { ...d, trustPoints: lines(form.get("trustPoints")).slice(0, 6) };
    } else if (section === "faq") {
      const qs = form.getAll("q").map(String); const as = form.getAll("a").map(String);
      patch = { faq: qs.map((q, i) => ({ q: q.trim(), a: (as[i] ?? "").trim() })).filter((f) => f.q && f.a).slice(0, 40) };
    } else return { error: "Unknown section." };
    await saveSettings({ ...patch });
    await audit({ actorId: admin.id, action: "settings.updated", entityType: "settings", entityId: section, ip, metadata: { before: section === "store" ? { kesPerUsd: current.kesPerUsd, payments: current.payments } : undefined } });
    revalidatePath("/", "layout");
    return { ok: "Saved." };
  } catch (e) { return fail(e); }
}

export async function savePage(slug: string, _: AdminState, form: FormData): Promise<AdminState> {
  try {
    const { admin, ip } = await guard();
    const d = z.object({ title: z.string().trim().min(2).max(120), body: z.string().max(100000) }).parse(Object.fromEntries(form));
    await db.insert(schema.pages).values({ slug, ...d }).onConflictDoUpdate({ target: schema.pages.slug, set: { ...d, updatedAt: new Date() } });
    await audit({ actorId: admin.id, action: "page.updated", entityType: "page", entityId: slug, ip });
    revalidatePath(`/${slug}`);
    return { ok: "Page saved." };
  } catch (e) { return fail(e); }
}

export async function saveBanner(id: string | null, _: AdminState, form: FormData): Promise<AdminState> {
  try {
    const { admin, ip } = await guard();
    const d = z.object({ text: z.string().trim().min(3).max(200), link: z.string().trim().max(300).optional(), startsAt: z.string().optional(), endsAt: z.string().optional() }).parse(Object.fromEntries(form));
    if (d.link && !d.link.startsWith("/") && !d.link.startsWith("https://")) return { error: "Links must start with / or https://" };
    const values = { text: d.text, link: d.link || null, active: form.get("active") === "on", startsAt: d.startsAt ? new Date(d.startsAt) : null, endsAt: d.endsAt ? new Date(d.endsAt) : null };
    if (id) await db.update(schema.banners).set(values).where(eq(schema.banners.id, id));
    else await db.insert(schema.banners).values(values);
    await audit({ actorId: admin.id, action: "banner.saved", entityType: "banner", entityId: id ?? "new", ip });
    revalidatePath("/", "layout");
    return { ok: "Banner saved." };
  } catch (e) { return fail(e); }
}

export async function deleteBanner(id: string) {
  await guard();
  await db.delete(schema.banners).where(eq(schema.banners.id, id));
  revalidatePath("/", "layout");
}

/** Returns count of other admins (used to prevent locking yourself out). */
export async function otherAdmins(excludeId: string) {
  await guard();
  const r = await db.select({ n: sql<number>`count(*)::int` }).from(schema.users).where(and(eq(schema.users.role, "admin"), ne(schema.users.id, excludeId)));
  return r[0].n;
}

export async function bulkSetStatus(ids: string[], status: "draft" | "published" | "archived") {
  const { admin, ip } = await guard();
  const valid = ids.filter((x) => /^[0-9a-f-]{36}$/.test(x));
  if (!valid.length) return;
  await db.update(schema.products).set({ status, publishedAt: status === "published" ? sql`coalesce(published_at, now())` : undefined }).where(inArray(schema.products.id, valid));
  await audit({ actorId: admin.id, action: "product.bulk_status", entityType: "product", ip, metadata: { ids: valid, status } });
  revalidatePath("/", "layout");
}
