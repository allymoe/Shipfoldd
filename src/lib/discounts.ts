import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { DiscountCode } from "@/db/schema";
import type { DiscountRule } from "./pricing";

const toRule = (d: DiscountCode): DiscountRule => ({
  id: d.id, code: d.code, type: d.type, value: d.value, minSubtotalUsd: d.minSubtotalUsd, productIds: d.productIds,
});

function liveError(d: DiscountCode, now = new Date()): string | null {
  if (!d.active) return "This code is no longer active.";
  if (d.startsAt && d.startsAt > now) return "This code isn't active yet.";
  if (d.endsAt && d.endsAt < now) return "This code has expired.";
  if (d.maxRedemptions != null && d.redemptions >= d.maxRedemptions) return "This code has been fully redeemed.";
  return null;
}

async function userRedemptions(discountId: string, userId: string) {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.orders).where(and(
    eq(schema.orders.discountCodeId, discountId), eq(schema.orders.userId, userId),
    inArray(schema.orders.status, ["paid", "partially_refunded"]),
  ));
  return r?.n ?? 0;
}

/** Look up a typed code, or the best automatic campaign when no code is given. */
export async function resolveDiscount(code: string | null | undefined, userId: string | null):
  Promise<{ rule: DiscountRule | null; error: string | null }> {
  if (code && code.trim()) {
    const d = await db.query.discountCodes.findFirst({
      where: sql`upper(${schema.discountCodes.code}) = ${code.trim().toUpperCase()}`,
    });
    if (!d || d.automatic) return { rule: null, error: "That code isn't valid." };
    const err = liveError(d);
    if (err) return { rule: null, error: err };
    if (d.perUserLimit != null && userId && (await userRedemptions(d.id, userId)) >= d.perUserLimit) {
      return { rule: null, error: "You've already used this code." };
    }
    return { rule: toRule(d), error: null };
  }
  const autos = await db.query.discountCodes.findMany({ where: and(eq(schema.discountCodes.automatic, true), eq(schema.discountCodes.active, true)) });
  const live = autos.filter((d) => !liveError(d));
  // prefer percentage campaigns with the largest value; fixed ones after
  live.sort((a, b) => (a.type === b.type ? b.value - a.value : a.type === "percent" ? -1 : 1));
  return { rule: live[0] ? toRule(live[0]) : null, error: null };
}
