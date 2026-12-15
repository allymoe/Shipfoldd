import "server-only";
import { env } from "../env";
import { randomToken } from "../crypto";
import type { PaymentProvider } from "./types";
import { PaymentError } from "./types";

async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  if (!env.paystack.secretKey) throw new PaymentError("PAYSTACK_SECRET_KEY is not set");
  const res = await fetch(`${env.paystack.apiBase}${path}`, {
    method: init.method ?? "GET",
    headers: { Authorization: `Bearer ${env.paystack.secretKey}`, "Content-Type": "application/json" },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  const j = (await res.json().catch(() => ({}))) as { status?: boolean; message?: string; data?: unknown };
  if (!res.ok || !j.status) throw new PaymentError(`Paystack ${path} → ${res.status}: ${j.message}`);
  return j.data as T;
}

export const paystackProvider: PaymentProvider = {
  id: "paystack",
  label: "Paystack",
  description: "Cards, M-Pesa and bank payments through Paystack",
  currencies: ["KES", "USD"],
  isConfigured: () => Boolean(env.paystack.secretKey),

  async start(order) {
    const reference = `SF${order.number}-${randomToken(6)}`;
    const d = await api<{ authorization_url: string; reference: string }>("/transaction/initialize", {
      method: "POST",
      body: {
        email: order.email, amount: order.total, currency: order.currency, reference,
        callback_url: `${env.appUrl}/checkout/return/paystack?order=${order.id}`,
        metadata: { orderId: order.id, orderNumber: order.number },
      },
    });
    return { type: "redirect", url: d.authorization_url, providerRef: d.reference };
  },

  async verify(payment) {
    const d = await api<{ status: string; amount: number; currency: string; id: number; gateway_response?: string }>(
      `/transaction/verify/${encodeURIComponent(payment.providerRef)}`);
    const raw = { status: d.status, id: d.id, gateway: d.gateway_response };
    if (d.status === "success") return { status: "succeeded", amount: d.amount, currency: d.currency as "KES" | "USD", captureRef: String(d.id), raw };
    if (["failed", "abandoned", "reversed"].includes(d.status)) return { status: "failed", reason: d.gateway_response ?? d.status, raw };
    return { status: "pending", raw };
  },

  async refund(payment, amount) {
    const d = await api<{ id: number; status: string }>("/refund", { method: "POST", body: { transaction: payment.providerRef, amount } });
    return { ref: String(d.id), status: d.status === "processed" ? "succeeded" : "pending" };
  },
};
