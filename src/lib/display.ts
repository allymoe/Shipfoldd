import "server-only";
import { formatMoney, priceIn, percentOff, type Currency } from "./money";
import { getSettings } from "./settings";
import { getCurrency } from "./cart";

export type PriceTag = { price: string; compareAt: string | null; off: number; free: boolean };

export async function pricing() {
  const [s, currency] = await Promise.all([getSettings(), getCurrency()]);
  const tag = (usd: number, compareAtUsd?: number | null, kesOverride?: number | null): PriceTag => {
    const price = priceIn(currency, usd, s.kesPerUsd, kesOverride);
    const cmp = compareAtUsd && compareAtUsd > usd ? priceIn(currency, compareAtUsd, s.kesPerUsd) : null;
    return { price: usd === 0 ? "Free" : formatMoney(price, currency), compareAt: cmp ? formatMoney(cmp, currency) : null, off: percentOff(usd, compareAtUsd), free: usd === 0 };
  };
  return { currency: currency as Currency, rate: s.kesPerUsd, tag, fmt: (minor: number, c: Currency = currency) => formatMoney(minor, c) };
}
