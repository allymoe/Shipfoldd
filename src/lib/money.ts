export type Currency = "USD" | "KES";
export const CURRENCIES: Currency[] = ["USD", "KES"];

/** Convert USD cents to KES cents, rounded to whole shillings (M-Pesa only accepts whole amounts). */
export function usdToKes(usdCents: number, kesPerUsd: number) {
  return Math.round((usdCents / 100) * kesPerUsd) * 100;
}

export function priceIn(currency: Currency, usdCents: number, kesPerUsd: number, kesOverride?: number | null) {
  if (currency === "USD") return usdCents;
  return kesOverride ?? usdToKes(usdCents, kesPerUsd);
}

export function formatMoney(minor: number, currency: Currency) {
  const major = minor / 100;
  if (currency === "KES") {
    return `KES ${new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 }).format(major)}`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD",
    minimumFractionDigits: Number.isInteger(major) ? 0 : 2, maximumFractionDigits: 2,
  }).format(major);
}

export const percentOff = (price: number, compareAt?: number | null) =>
  compareAt && compareAt > price ? Math.round((1 - price / compareAt) * 100) : 0;
