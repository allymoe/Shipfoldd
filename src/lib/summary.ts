import "server-only";
import { cookies } from "next/headers";
import { inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCurrentUser } from "./auth";
import { cartLines, findCartId, getCurrency, ownedProductIds, DISCOUNT_COOKIE } from "./cart";
import { resolveDiscount } from "./discounts";
import { computeTotals } from "./pricing";
import { getSettings } from "./settings";
import { mediaUrl } from "./storage";
import type { Currency } from "./money";

/** Everything the cart and checkout pages show, computed by the same pricing engine as order creation. */
export async function checkoutSummary(currencyOverride?: Currency) {
  const [user, s, currency, cartId] = await Promise.all([getCurrentUser(), getSettings(), getCurrency(), findCartId()]);
  const cur = currencyOverride ?? currency;
  const owned = await ownedProductIds(user?.id);
  const all = await cartLines(cartId);
  const lines = all.filter((l) => !(l.kind === "product" && owned.has(l.id)));
  const ownedLines = all.filter((l) => l.kind === "product" && owned.has(l.id));
  const code = (await cookies()).get(DISCOUNT_COOKIE)?.value ?? null;
  const { rule, error } = await resolveDiscount(code, user?.id ?? null);
  const totals = computeTotals(lines, cur, s.kesPerUsd, rule);
  const automatic = !code && totals.appliedDiscount != null;
  const ids = lines.filter((l) => l.kind === "product").map((l) => l.id);
  const imgs = ids.length ? await db.select({ p: schema.productImages.productId, k: schema.productImages.storageKey, o: schema.productImages.sortOrder })
    .from(schema.productImages).where(inArray(schema.productImages.productId, ids)) : [];
  const image = (id: string) => mediaUrl(imgs.filter((i) => i.p === id).sort((a, b) => a.o - b.o)[0]?.k);
  return {
    user, settings: s, currency: cur, totals, code, codeError: code ? (error ?? (automatic ? null : totals.discountError)) : null,
    automatic, ownedLines, image,
  };
}
