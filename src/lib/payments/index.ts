import "server-only";
import { getSettings } from "../settings";
import type { Currency } from "../money";
import { stripeProvider } from "./stripe";
import { paypalProvider } from "./paypal";
import { mpesaProvider } from "./mpesa";
import { paystackProvider } from "./paystack";
import type { PaymentProvider, ProviderId } from "./types";

export const PROVIDERS: Record<ProviderId, PaymentProvider> = {
  stripe: stripeProvider, paypal: paypalProvider, mpesa: mpesaProvider, paystack: paystackProvider,
};

export function getProvider(id: string): PaymentProvider | null {
  return (PROVIDERS as Record<string, PaymentProvider>)[id] ?? null;
}

/** Gateways that have credentials AND are switched on in admin settings. */
export async function availableProviders(): Promise<PaymentProvider[]> {
  const s = await getSettings();
  return Object.values(PROVIDERS).filter((p) => p.isConfigured() && s.payments[p.id]);
}

/** The currency an order is charged in: the shopper's choice when the gateway supports it. */
export const chargeCurrency = (p: PaymentProvider, preferred: Currency): Currency =>
  p.currencies.includes(preferred) ? preferred : p.currencies[0];

export type { PaymentProvider, ProviderId };
