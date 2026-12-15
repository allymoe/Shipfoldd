import { priceIn, type Currency } from "./money";

export type Line = {
  kind: "product" | "collection";
  id: string;
  name: string;
  slug: string;
  usd: number; // cents
  kesOverride?: number | null;
  productIds: string[]; // products this line grants
};

export type DiscountRule = {
  id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  minSubtotalUsd: number;
  productIds: string[];
};

export type Totals = {
  currency: Currency;
  lines: (Line & { price: number })[];
  subtotal: number;
  discount: number;
  total: number;
  subtotalUsd: number;
  discountUsd: number;
  totalUsd: number;
  appliedDiscount: DiscountRule | null;
  discountError: string | null;
};

const eligible = (line: Line, rule: DiscountRule) =>
  rule.productIds.length === 0 || (line.kind === "product" && rule.productIds.includes(line.id));

/** Pure price calculation — the single source of truth for cart, checkout and order creation. */
export function computeTotals(lines: Line[], currency: Currency, kesPerUsd: number, rule: DiscountRule | null): Totals {
  const priced = lines.map((l) => ({ ...l, price: priceIn(currency, l.usd, kesPerUsd, l.kesOverride) }));
  const subtotal = priced.reduce((s, l) => s + l.price, 0);
  const subtotalUsd = priced.reduce((s, l) => s + l.usd, 0);
  let discount = 0, discountUsd = 0, discountError: string | null = null, applied: DiscountRule | null = null;

  if (rule) {
    const el = priced.filter((l) => eligible(l, rule));
    const elSub = el.reduce((s, l) => s + l.price, 0);
    const elSubUsd = el.reduce((s, l) => s + l.usd, 0);
    if (subtotalUsd < rule.minSubtotalUsd) {
      discountError = `This code needs a subtotal of at least $${(rule.minSubtotalUsd / 100).toFixed(2)}.`;
    } else if (el.length === 0) {
      discountError = "This code doesn't apply to anything in your cart.";
    } else {
      applied = rule;
      if (rule.type === "percent") {
        const pct = Math.min(100, Math.max(0, rule.value));
        discountUsd = Math.round((elSubUsd * pct) / 100);
        discount = Math.round((elSub * pct) / 100);
        if (currency === "KES") discount = Math.round(discount / 100) * 100; // whole shillings
      } else {
        discountUsd = Math.min(rule.value, elSubUsd);
        discount = Math.min(priceIn(currency, rule.value, kesPerUsd), elSub);
      }
    }
  }
  return {
    currency, lines: priced, subtotal, discount, total: Math.max(0, subtotal - discount),
    subtotalUsd, discountUsd, totalUsd: Math.max(0, subtotalUsd - discountUsd),
    appliedDiscount: applied, discountError,
  };
}
