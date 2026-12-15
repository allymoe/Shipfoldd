import "server-only";
import Stripe from "stripe";
import { env } from "../env";
import type { PaymentProvider } from "./types";
import { PaymentError } from "./types";

let client: Stripe | null = null;
export function stripeClient() {
  const key = env.stripe.secretKey;
  if (!key) throw new PaymentError("STRIPE_SECRET_KEY is not set");
  if (!client) {
    const base = env.stripe.apiBase ? new URL(env.stripe.apiBase) : null; // emulator for automated tests
    client = new Stripe(key, base ? {
      host: base.hostname, port: Number(base.port || (base.protocol === "https:" ? 443 : 80)),
      protocol: base.protocol.replace(":", "") as "http" | "https", maxNetworkRetries: 2,
    } : { maxNetworkRetries: 2 });
  }
  return client;
}

export const stripeProvider: PaymentProvider = {
  id: "stripe",
  label: "Card",
  description: "Visa, Mastercard, Amex, Apple Pay and Google Pay — processed by Stripe",
  currencies: ["USD", "KES"],
  isConfigured: () => Boolean(env.stripe.secretKey && env.stripe.webhookSecret),

  async start(order, { itemsLabel, attempt }) {
    const session = await stripeClient().checkout.sessions.create({
      mode: "payment",
      customer_email: order.email,
      client_reference_id: order.id,
      metadata: { orderId: order.id, orderNumber: String(order.number) },
      payment_intent_data: { metadata: { orderId: order.id } },
      line_items: [{
        quantity: 1,
        price_data: {
          currency: order.currency.toLowerCase(),
          unit_amount: order.total,
          product_data: { name: `Order SF-${order.number}`, description: itemsLabel.slice(0, 500) },
        },
      }],
      success_url: `${env.appUrl}/checkout/return/stripe?order=${order.id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${env.appUrl}/checkout/cancelled?order=${order.id}`,
      expires_at: Math.floor(Date.now() / 1000) + 60 * 60,
    }, { idempotencyKey: `sf-order-${order.id}-${attempt}` });
    if (!session.url) throw new PaymentError("Stripe returned no checkout URL");
    return { type: "redirect", url: session.url, providerRef: session.id };
  },

  async verify(payment) {
    const s = await stripeClient().checkout.sessions.retrieve(payment.providerRef);
    const pi = typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id;
    const raw = { sessionStatus: s.status, paymentStatus: s.payment_status, paymentIntent: pi };
    if (s.payment_status === "paid" || s.payment_status === "no_payment_required") {
      return { status: "succeeded", amount: s.amount_total ?? 0, currency: (s.currency ?? "").toUpperCase() as "USD" | "KES", captureRef: pi ?? undefined, raw };
    }
    if (s.status === "expired") return { status: "failed", reason: "Checkout session expired", raw };
    return { status: "pending", raw };
  },

  async refund(payment, amount) {
    if (!payment.captureRef) throw new PaymentError("No payment intent recorded for this payment");
    const r = await stripeClient().refunds.create({ payment_intent: payment.captureRef, amount }, { idempotencyKey: `sf-refund-${payment.id}-${amount}-${Date.now()}` });
    return { ref: r.id, status: r.status === "succeeded" ? "succeeded" : "pending" };
  },
};
