import "server-only";
import { env } from "../env";
import type { PaymentProvider, VerifyResult } from "./types";
import { PaymentError, toMajor } from "./types";

let cached: { token: string; exp: number } | null = null;

async function accessToken() {
  const { clientId, clientSecret, apiBase } = env.paypal;
  if (!clientId || !clientSecret) throw new PaymentError("PayPal credentials are not set");
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  const res = await fetch(`${apiBase}/v1/oauth2/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  if (!res.ok) throw new PaymentError(`PayPal auth failed: ${res.status}`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return j.access_token;
}

export async function paypalApi<T>(path: string, init: { method?: string; body?: unknown; requestId?: string } = {}): Promise<T> {
  const res = await fetch(`${env.paypal.apiBase}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json",
      ...(init.requestId ? { "PayPal-Request-Id": init.requestId } : {}),
      Prefer: "return=representation",
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new PaymentError(`PayPal ${init.method ?? "GET"} ${path} → ${res.status}: ${text.slice(0, 500)}`);
  return (text ? JSON.parse(text) : {}) as T;
}

type PPCapture = { id: string; status: string; amount: { currency_code: string; value: string } };
type PPOrder = {
  id: string; status: string;
  links?: { rel: string; href: string }[];
  purchase_units?: { custom_id?: string; payments?: { captures?: PPCapture[] } }[];
};

function fromCapture(o: PPOrder): VerifyResult {
  const cap = o.purchase_units?.[0]?.payments?.captures?.[0];
  const raw = { orderStatus: o.status, captureStatus: cap?.status, captureId: cap?.id };
  if (cap?.status === "COMPLETED") {
    return { status: "succeeded", amount: Math.round(Number(cap.amount.value) * 100), currency: cap.amount.currency_code as "USD", captureRef: cap.id, raw };
  }
  if (cap && ["DECLINED", "FAILED"].includes(cap.status)) return { status: "failed", reason: `Capture ${cap.status}`, raw };
  if (o.status === "VOIDED") return { status: "failed", reason: "Order voided", raw };
  return { status: "pending", raw };
}

export const paypalProvider: PaymentProvider = {
  id: "paypal",
  label: "PayPal",
  description: "Pay with your PayPal balance or a card through PayPal (charged in USD)",
  currencies: ["USD"],
  isConfigured: () => Boolean(env.paypal.clientId && env.paypal.clientSecret),

  async start(order, { attempt }) {
    const o = await paypalApi<PPOrder>("/v2/checkout/orders", {
      method: "POST", requestId: `sf-${order.id}-${attempt}`,
      body: {
        intent: "CAPTURE",
        purchase_units: [{
          reference_id: order.id, custom_id: order.id, invoice_id: `SF-${order.number}-${attempt}`,
          description: `Order SF-${order.number}`,
          amount: { currency_code: order.currency, value: toMajor(order.total) },
        }],
        payment_source: { paypal: { experience_context: {
          return_url: `${env.appUrl}/checkout/return/paypal?order=${order.id}`,
          cancel_url: `${env.appUrl}/checkout/cancelled?order=${order.id}`,
          shipping_preference: "NO_SHIPPING", user_action: "PAY_NOW",
        } } },
      },
    });
    const url = o.links?.find((l) => l.rel === "payer-action" || l.rel === "approve")?.href;
    if (!url) throw new PaymentError("PayPal returned no approval link");
    return { type: "redirect", url, providerRef: o.id };
  },

  /** Captures an approved order (idempotent) and reports the capture result. */
  async verify(payment) {
    const o = await paypalApi<PPOrder>(`/v2/checkout/orders/${encodeURIComponent(payment.providerRef)}`);
    if (o.status === "APPROVED") {
      const captured = await paypalApi<PPOrder>(`/v2/checkout/orders/${encodeURIComponent(payment.providerRef)}/capture`, {
        method: "POST", requestId: `sf-capture-${payment.providerRef}`, body: {},
      });
      return fromCapture(captured);
    }
    return fromCapture(o);
  },

  async refund(payment, amount) {
    if (!payment.captureRef) throw new PaymentError("No PayPal capture id recorded");
    const r = await paypalApi<{ id: string; status: string }>(`/v2/payments/captures/${encodeURIComponent(payment.captureRef)}/refund`, {
      method: "POST", requestId: `sf-refund-${payment.id}-${amount}-${Date.now()}`,
      body: { amount: { value: toMajor(amount), currency_code: payment.currency } },
    });
    return { ref: r.id, status: r.status === "COMPLETED" ? "succeeded" : "pending" };
  },
};

/** Verify a webhook with PayPal's verify-webhook-signature API. */
export async function verifyPaypalWebhook(headers: Headers, event: unknown) {
  if (!env.paypal.webhookId) return false;
  const r = await paypalApi<{ verification_status: string }>("/v1/notifications/verify-webhook-signature", {
    method: "POST",
    body: {
      auth_algo: headers.get("paypal-auth-algo"), cert_url: headers.get("paypal-cert-url"),
      transmission_id: headers.get("paypal-transmission-id"), transmission_sig: headers.get("paypal-transmission-sig"),
      transmission_time: headers.get("paypal-transmission-time"), webhook_id: env.paypal.webhookId, webhook_event: event,
    },
  });
  return r.verification_status === "SUCCESS";
}
