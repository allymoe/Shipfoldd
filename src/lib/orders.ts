import "server-only";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Order, Payment } from "@/db/schema";
import { computeTotals, type Line } from "./pricing";
import { resolveDiscount } from "./discounts";
import { getSettings } from "./settings";
import { formatMoney, type Currency } from "./money";
import { emails } from "./email";
import { audit } from "./audit";
import { getProvider } from "./payments";
import { PaymentError } from "./payments/types";

export class CheckoutError extends Error {}

/**
 * Create an order from priced lines. Prices are recomputed on the server from the database —
 * nothing the browser sends is trusted except the product/collection ids, currency and code.
 */
export async function createOrder(input: {
  user: { id: string; email: string; name: string };
  lines: Line[];
  currency: Currency;
  discountCode?: string | null;
  provider: string;
  ip?: string | null;
  country?: string | null;
}): Promise<Order> {
  if (input.lines.length === 0) throw new CheckoutError("Your cart is empty.");
  const s = await getSettings();
  const { rule, error } = await resolveDiscount(input.discountCode, input.user.id);
  if (input.discountCode && error) throw new CheckoutError(error);
  const totals = computeTotals(input.lines, input.currency, s.kesPerUsd, rule);
  if (input.discountCode && totals.discountError) throw new CheckoutError(totals.discountError);
  const applied = totals.appliedDiscount;

  return db.transaction(async (tx) => {
    const [order] = await tx.insert(schema.orders).values({
      userId: input.user.id, status: "pending", currency: input.currency,
      subtotal: totals.subtotal, discountTotal: totals.discount, total: totals.total, totalUsd: totals.totalUsd,
      exchangeRate: input.currency === "KES" ? String(s.kesPerUsd) : "1",
      discountCodeId: applied?.id ?? null, discountCode: applied?.code ?? null,
      paymentProvider: totals.total === 0 ? "free" : input.provider,
      email: input.user.email, customerName: input.user.name, ip: input.ip ?? null, billingCountry: input.country ?? null,
    }).returning();
    await tx.insert(schema.orderItems).values(totals.lines.map((l) => ({
      orderId: order.id, productId: l.kind === "product" ? l.id : null, collectionId: l.kind === "collection" ? l.id : null,
      name: l.name, unitPrice: l.price, unitPriceUsd: l.usd,
    })));
    return order;
  });
}

/** Ask the gateway to start collecting money for an order. */
export async function startPayment(order: Order, providerId: string, phone?: string) {
  const provider = getProvider(providerId);
  if (!provider) throw new CheckoutError("Unknown payment method.");
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.payments).where(eq(schema.payments.orderId, order.id));
  const items = await db.query.orderItems.findMany({ where: eq(schema.orderItems.orderId, order.id) });
  let result;
  try {
    result = await provider.start(order, { itemsLabel: items.map((i) => i.name).join(", "), phone, attempt: n + 1 });
  } catch (e) {
    const err = e as Error;
    console.error(`[payments] ${provider.id} start failed`, err.message);
    await audit({ action: "payment.start_failed", entityType: "order", entityId: order.id, metadata: { provider: provider.id, error: err.message } });
    throw new CheckoutError(err instanceof PaymentError ? err.userMessage : "The payment couldn't be started. Please try again.");
  }
  const [payment] = await db.insert(schema.payments).values({
    orderId: order.id, provider: provider.id, providerRef: result.providerRef, status: result.type === "pending" ? "pending" : "initiated",
    amount: order.total, currency: order.currency, phone: (result.raw?.phone as string) ?? null, raw: result.raw ?? {},
  }).returning();
  await db.update(schema.orders).set({ status: "awaiting_payment", paymentProvider: provider.id }).where(eq(schema.orders.id, order.id));
  return { payment, result };
}

/**
 * Confirm a payment by asking the gateway server-to-server. Called from webhooks, return URLs and polling.
 * Idempotent: safe to call any number of times, concurrently.
 */
export async function confirmPayment(paymentId: string, hints: { captureRef?: string } = {}) {
  const payment = await db.query.payments.findFirst({ where: eq(schema.payments.id, paymentId) });
  if (!payment) return { status: "unknown" as const };
  if (payment.status === "succeeded" || payment.status === "refunded") return { status: "succeeded" as const };
  const provider = getProvider(payment.provider);
  if (!provider) return { status: "unknown" as const };

  let v;
  try {
    v = await provider.verify(payment);
  } catch (e) {
    console.error(`[payments] verify ${payment.provider} failed`, (e as Error).message);
    return { status: "pending" as const };
  }
  if (v.status === "pending") return { status: "pending" as const };
  if (v.status === "failed") {
    await db.update(schema.payments).set({ status: "failed", failureReason: v.reason ?? null, raw: { ...payment.raw, ...v.raw } })
      .where(and(eq(schema.payments.id, payment.id), inArray(schema.payments.status, ["initiated", "pending"])));
    await db.update(schema.orders).set({ status: "failed" })
      .where(and(eq(schema.orders.id, payment.orderId), eq(schema.orders.status, "awaiting_payment")));
    return { status: "failed" as const, reason: v.reason };
  }
  // succeeded — the amount and currency must match what we asked for
  if (v.amount !== payment.amount || v.currency !== payment.currency) {
    await db.update(schema.payments).set({ status: "failed", failureReason: `Amount mismatch: got ${v.amount} ${v.currency}`, raw: { ...payment.raw, ...v.raw } })
      .where(eq(schema.payments.id, payment.id));
    await db.update(schema.orders).set({ status: "failed" }).where(and(eq(schema.orders.id, payment.orderId), eq(schema.orders.status, "awaiting_payment")));
    await audit({ action: "payment.amount_mismatch", entityType: "payment", entityId: payment.id, metadata: { expected: payment.amount, got: v.amount, currency: v.currency } });
    await emails.adminAlert("Payment amount mismatch", `Payment ${payment.id} (${payment.provider}) reported ${v.amount} ${v.currency}, expected ${payment.amount} ${payment.currency}. The order was NOT fulfilled.`);
    return { status: "failed" as const, reason: "Amount mismatch" };
  }
  await markOrderPaid(payment, { captureRef: v.captureRef ?? hints.captureRef, raw: v.raw });
  return { status: "succeeded" as const };
}

/** Record a successful payment, grant access to every purchased product and e-mail the receipt. */
export async function markOrderPaid(payment: Payment | null, info: { orderId?: string; captureRef?: string; raw?: Record<string, unknown> } = {}) {
  const orderId = payment?.orderId ?? info.orderId!;
  const fulfilled = await db.transaction(async (tx) => {
    const [order] = await tx.select().from(schema.orders).where(eq(schema.orders.id, orderId)).for("update");
    if (!order) return null;
    if (payment) {
      await tx.update(schema.payments).set({
        status: "succeeded", captureRef: info.captureRef ?? payment.captureRef, raw: { ...payment.raw, ...(info.raw ?? {}) },
      }).where(eq(schema.payments.id, payment.id));
    }
    if (["paid", "refunded", "partially_refunded"].includes(order.status)) return null; // already fulfilled
    await tx.update(schema.orders).set({ status: "paid", paidAt: new Date() }).where(eq(schema.orders.id, order.id));

    const items = await tx.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, order.id));
    const grants: { productId: string; source: "purchase" | "bundle" }[] = [];
    for (const it of items) {
      if (it.productId) grants.push({ productId: it.productId, source: order.total === 0 ? "purchase" : "purchase" });
      if (it.collectionId) {
        const members = await tx.select({ p: schema.collectionProducts.productId }).from(schema.collectionProducts)
          .where(eq(schema.collectionProducts.collectionId, it.collectionId));
        members.forEach((m) => grants.push({ productId: m.p, source: "bundle" }));
      }
    }
    for (const g of grants) {
      await tx.insert(schema.entitlements).values({ userId: order.userId, productId: g.productId, orderId: order.id, source: g.source }).onConflictDoNothing();
    }
    const directIds = items.filter((i) => i.productId).map((i) => i.productId!);
    if (directIds.length) {
      await tx.update(schema.products).set({ salesCount: sql`${schema.products.salesCount} + 1` }).where(inArray(schema.products.id, directIds));
    }
    if (order.discountCodeId) {
      await tx.update(schema.discountCodes).set({ redemptions: sql`${schema.discountCodes.redemptions} + 1` }).where(eq(schema.discountCodes.id, order.discountCodeId));
    }
    // remove purchased things from the buyer's cart
    const cart = await tx.query.carts.findFirst({ where: eq(schema.carts.userId, order.userId) });
    if (cart) {
      const pIds = grants.map((g) => g.productId);
      const cIds = items.filter((i) => i.collectionId).map((i) => i.collectionId!);
      if (pIds.length) await tx.delete(schema.cartItems).where(and(eq(schema.cartItems.cartId, cart.id), inArray(schema.cartItems.productId, pIds)));
      if (cIds.length) await tx.delete(schema.cartItems).where(and(eq(schema.cartItems.cartId, cart.id), inArray(schema.cartItems.collectionId, cIds)));
    }
    return { order, items };
  });

  if (fulfilled) {
    const { order, items } = fulfilled;
    await audit({ action: "order.paid", entityType: "order", entityId: order.id, metadata: { provider: order.paymentProvider, total: order.total, currency: order.currency } });
    await emails.orderReceipt(order.email, { number: order.number, id: order.id, totalLabel: formatMoney(order.total, order.currency), items: items.map((i) => i.name) });
  }
  return Boolean(fulfilled);
}

/** Refund (full or partial) through the original gateway when it supports it; otherwise record a manual refund. */
export async function refundOrder(orderId: string, opts: { amount?: number; reason: string; revokeAccess: boolean; adminId: string; ip?: string | null }) {
  const order = await db.query.orders.findFirst({ where: eq(schema.orders.id, orderId) });
  if (!order) throw new Error("Order not found");
  if (!["paid", "partially_refunded"].includes(order.status)) throw new Error("Only paid orders can be refunded.");
  const already = await db.select({ s: sql<number>`coalesce(sum(amount),0)::int` }).from(schema.refunds)
    .where(and(eq(schema.refunds.orderId, order.id), inArray(schema.refunds.status, ["succeeded", "pending", "manual"])));
  const remaining = order.total - (already[0]?.s ?? 0);
  const amount = Math.min(opts.amount ?? remaining, remaining);
  if (amount <= 0 && order.total > 0) throw new Error("Nothing left to refund.");

  const payment = await db.query.payments.findFirst({ where: and(eq(schema.payments.orderId, order.id), eq(schema.payments.status, "succeeded")) });
  const provider = payment ? getProvider(payment.provider) : null;
  let status: "succeeded" | "pending" | "manual" = "manual"; let ref: string | null = null;
  if (payment && provider?.refund && amount > 0) {
    const r = await provider.refund(payment, amount);
    status = r.status; ref = r.ref;
  }
  const full = amount >= remaining;
  await db.transaction(async (tx) => {
    await tx.insert(schema.refunds).values({
      orderId: order.id, paymentId: payment?.id ?? null, amount, currency: order.currency, reason: opts.reason,
      status, providerRef: ref, revokeAccess: opts.revokeAccess, createdBy: opts.adminId,
    });
    await tx.update(schema.orders).set({ status: full ? "refunded" : "partially_refunded", refundedAt: new Date() }).where(eq(schema.orders.id, order.id));
    if (full && payment) await tx.update(schema.payments).set({ status: "refunded" }).where(eq(schema.payments.id, payment.id));
    if (opts.revokeAccess) {
      await tx.update(schema.entitlements).set({ revokedAt: new Date() })
        .where(and(eq(schema.entitlements.orderId, order.id), isNull(schema.entitlements.revokedAt)));
    }
  });
  await audit({ actorId: opts.adminId, action: "order.refunded", entityType: "order", entityId: order.id, ip: opts.ip, metadata: { amount, status, ref, revokeAccess: opts.revokeAccess } });
  await emails.refundNotice(order.email, order.number, formatMoney(amount, order.currency));
  return { amount, status, manual: status === "manual" };
}
