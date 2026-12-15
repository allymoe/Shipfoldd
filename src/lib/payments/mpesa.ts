import "server-only";
import { env } from "../env";
import type { PaymentProvider } from "./types";
import { PaymentError } from "./types";

/** Normalise Kenyan numbers (07…, 01…, +254…, 254…) to 2547XXXXXXXX / 2541XXXXXXXX. */
export function normaliseKenyanPhone(input: string): string | null {
  const d = input.replace(/[^\d]/g, "");
  let n = d;
  if (/^0[17]\d{8}$/.test(d)) n = "254" + d.slice(1);
  else if (/^[17]\d{8}$/.test(d)) n = "254" + d;
  return /^254[17]\d{8}$/.test(n) ? n : null;
}

/** Daraja wants a YYYYMMDDHHmmss timestamp in Kenyan time. */
export function darajaTimestamp(date = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(date).map((x) => [x.type, x.value]));
  return `${p.year}${p.month}${p.day}${p.hour}${p.minute}${p.second}`;
}

let cached: { token: string; exp: number } | null = null;
async function token() {
  const { consumerKey, consumerSecret, apiBase } = env.mpesa;
  if (!consumerKey || !consumerSecret) throw new PaymentError("M-Pesa credentials are not set");
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  const res = await fetch(`${apiBase}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64")}` },
  });
  if (!res.ok) throw new PaymentError(`M-Pesa auth failed: ${res.status}`);
  const j = (await res.json()) as { access_token: string; expires_in: string | number };
  cached = { token: j.access_token, exp: Date.now() + Number(j.expires_in) * 1000 };
  return j.access_token;
}

function password(ts: string) {
  return Buffer.from(`${env.mpesa.shortcode}${env.mpesa.passkey}${ts}`).toString("base64");
}

async function darajaPost<T>(path: string, body: unknown): Promise<{ ok: boolean; status: number; json: T }> {
  const res = await fetch(`${env.mpesa.apiBase}${path}`, {
    method: "POST", headers: { Authorization: `Bearer ${await token()}`, "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as T;
  return { ok: res.ok, status: res.status, json };
}

export function mpesaCallbackUrl() {
  const base = (env.mpesa.callbackBaseUrl ?? env.appUrl).replace(/\/$/, "");
  return `${base}/api/webhooks/mpesa/${env.mpesa.callbackSecret}`;
}

export const mpesaProvider: PaymentProvider = {
  id: "mpesa",
  label: "M-Pesa",
  description: "Pay from your Safaricom M-Pesa wallet — you'll get a prompt on your phone (charged in KES)",
  currencies: ["KES"],
  isConfigured: () => Boolean(env.mpesa.consumerKey && env.mpesa.consumerSecret && env.mpesa.shortcode && env.mpesa.passkey && env.mpesa.callbackSecret),

  async start(order, { phone }) {
    const msisdn = phone ? normaliseKenyanPhone(phone) : null;
    if (!msisdn) throw new PaymentError("invalid phone", "Enter a valid Safaricom number, for example 0712 345 678.");
    if (order.currency !== "KES") throw new PaymentError("M-Pesa orders must be in KES");
    const ts = darajaTimestamp();
    const r = await darajaPost<{ ResponseCode?: string; CheckoutRequestID?: string; MerchantRequestID?: string; CustomerMessage?: string; errorMessage?: string }>(
      "/mpesa/stkpush/v1/processrequest", {
        BusinessShortCode: env.mpesa.shortcode, Password: password(ts), Timestamp: ts,
        TransactionType: env.mpesa.transactionType, Amount: Math.round(order.total / 100),
        PartyA: msisdn, PartyB: env.mpesa.partyB, PhoneNumber: msisdn,
        CallBackURL: mpesaCallbackUrl(), AccountReference: `SF${order.number}`.slice(0, 12), TransactionDesc: `Order SF-${order.number}`.slice(0, 13),
      });
    if (!r.ok || r.json.ResponseCode !== "0" || !r.json.CheckoutRequestID) {
      throw new PaymentError(`STK push failed: ${r.status} ${JSON.stringify(r.json)}`, r.json.errorMessage ? `M-Pesa: ${r.json.errorMessage}` : undefined);
    }
    return {
      type: "pending", providerRef: r.json.CheckoutRequestID,
      message: r.json.CustomerMessage ?? "Check your phone and enter your M-Pesa PIN to complete the payment.",
      raw: { merchantRequestId: r.json.MerchantRequestID, phone: msisdn },
    };
  },

  /** STK Push Query — authoritative result for a CheckoutRequestID. */
  async verify(payment) {
    const ts = darajaTimestamp();
    const r = await darajaPost<{ ResponseCode?: string; ResultCode?: string | number; ResultDesc?: string; errorCode?: string; errorMessage?: string }>(
      "/mpesa/stkpushquery/v1/query", { BusinessShortCode: env.mpesa.shortcode, Password: password(ts), Timestamp: ts, CheckoutRequestID: payment.providerRef });
    const raw = { ...r.json };
    if (r.json.errorCode) return { status: "pending", raw }; // e.g. 500.001.1001 "transaction is being processed"
    if (r.json.ResultCode === undefined) return { status: "pending", raw };
    if (String(r.json.ResultCode) === "0") {
      // The STK push was initiated server-side for exactly this payment's amount, so a successful query confirms it.
      return { status: "succeeded", amount: payment.amount, currency: "KES", captureRef: payment.captureRef ?? undefined, raw };
    }
    return { status: "failed", reason: r.json.ResultDesc ?? `ResultCode ${r.json.ResultCode}`, raw };
  },
  // Reversals need Daraja initiator credentials and are usually done from the M-Pesa portal: refunds are recorded as manual.
};
