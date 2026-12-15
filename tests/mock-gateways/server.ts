/**
 * Local emulator of the four payment gateways' APIs, used ONLY by the automated test-suite.
 * It speaks the same request/response shapes the real APIs document (Stripe Checkout Sessions,
 * PayPal Orders v2, Safaricom Daraja STK Push, Paystack Transactions), signs webhooks the same way,
 * and hosts fake "payment pages". It is never used by the app in production — the app only talks
 * to it when *_API_BASE variables point here.
 */
import http from "node:http";
import { createHmac, randomBytes } from "node:crypto";

const PORT = Number(process.env.MOCK_PORT ?? 4010);
const APP = process.env.APP_URL ?? "http://localhost:3100";
const STRIPE_WH = process.env.STRIPE_WEBHOOK_SECRET ?? "whsec_test";
const PAYSTACK_KEY = process.env.PAYSTACK_SECRET_KEY ?? "sk_test_paystack";
const SELF = `http://localhost:${PORT}`;
const id = (p: string) => `${p}${randomBytes(8).toString("hex")}`;

type Json = Record<string, any>;
const stripe = new Map<string, Json>(), paypal = new Map<string, Json>(), stk = new Map<string, Json>(), paystack = new Map<string, Json>();
export const log: Json[] = [];

function body(req: http.IncomingMessage): Promise<string> {
  return new Promise((res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => res(b)); });
}
/** Parse Stripe's form encoding (a[b][0][c]=v) into nested objects. */
function parseForm(s: string) {
  const out: Json = {};
  for (const [k, v] of new URLSearchParams(s)) {
    const path = k.replace(/\]/g, "").split("[");
    let o = out;
    path.forEach((p, i) => { if (i === path.length - 1) o[p] = v; else o = o[p] ??= {}; });
  }
  return out;
}
const send = (res: http.ServerResponse, code: number, data: unknown, type = "application/json") => {
  res.writeHead(code, { "Content-Type": type }); res.end(type === "application/json" ? JSON.stringify(data) : String(data));
};
const page = (title: string, html: string) => `<!doctype html><title>${title}</title><body style="font-family:sans-serif;padding:40px"><h1>${title}</h1>${html}</body>`;

async function postWebhook(url: string, payload: string, headers: Record<string, string>) {
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: payload });
    log.push({ webhook: url, status: r.status });
  } catch (e) { log.push({ webhook: url, error: String(e) }); }
}

function stripeWebhook(type: string, obj: Json) {
  const payload = JSON.stringify({ id: id("evt_"), object: "event", type, api_version: "2025-01-01", created: Math.floor(Date.now() / 1000), data: { object: obj } });
  const t = Math.floor(Date.now() / 1000);
  const sig = createHmac("sha256", STRIPE_WH).update(`${t}.${payload}`).digest("hex");
  return postWebhook(`${APP}/api/webhooks/stripe`, payload, { "Stripe-Signature": `t=${t},v1=${sig}` });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", SELF);
  const p = url.pathname; const m = req.method;
  const raw = m === "POST" ? await body(req) : "";
  log.push({ m, p });

  /* ── test helpers ── */
  if (p === "/_log") return send(res, 200, log);
  if (p === "/_stripe/session" && m === "GET") return send(res, 200, stripe.get(url.searchParams.get("id")!) ?? null);

  /* ── Stripe ── */
  if (p === "/v1/checkout/sessions" && m === "POST") {
    const f = parseForm(raw); const sid = id("cs_test_");
    const li = f.line_items?.["0"];
    const s = { id: sid, object: "checkout.session", status: "open", payment_status: "unpaid", amount_total: Number(li.price_data.unit_amount) * Number(li.quantity),
      currency: li.price_data.currency, client_reference_id: f.client_reference_id, metadata: f.metadata ?? {}, success_url: f.success_url, cancel_url: f.cancel_url,
      payment_intent: null, url: `${SELF}/stripe/pay/${sid}` };
    stripe.set(sid, s); return send(res, 200, s);
  }
  if (p.startsWith("/v1/checkout/sessions/") && m === "GET") {
    const s = stripe.get(p.split("/").pop()!); return s ? send(res, 200, s) : send(res, 404, { error: { type: "invalid_request_error", message: "No such session" } });
  }
  if (p === "/v1/refunds" && m === "POST") { const f = parseForm(raw); return send(res, 200, { id: id("re_"), object: "refund", status: "succeeded", amount: Number(f.amount), payment_intent: f.payment_intent }); }
  if (p.startsWith("/stripe/pay/")) {
    const s = stripe.get(p.split("/").pop()!); if (!s) return send(res, 404, "no session", "text/plain");
    if (m === "GET") return send(res, 200, page("Stripe test checkout", `<p>Pay ${(s.amount_total / 100).toFixed(2)} ${s.currency.toUpperCase()}</p><form method="post"><input name="card" value="4242424242424242"><button>Pay</button></form><a href="${s.cancel_url}">Cancel</a>`), "text/html");
    Object.assign(s, { status: "complete", payment_status: "paid", payment_intent: id("pi_") });
    const delay = url.searchParams.get("webhook_first") === "0";
    if (!delay) await stripeWebhook("checkout.session.completed", s);
    res.writeHead(303, { Location: s.success_url.replace("{CHECKOUT_SESSION_ID}", s.id) }); return res.end();
  }

  /* ── PayPal ── */
  if (p === "/v1/oauth2/token") return send(res, 200, { access_token: id("A21"), token_type: "Bearer", expires_in: 32400 });
  if (p === "/v2/checkout/orders" && m === "POST") {
    const b = JSON.parse(raw); const oid = id("PP").toUpperCase();
    const o = { id: oid, status: "PAYER_ACTION_REQUIRED", purchase_units: b.purchase_units, return_url: b.payment_source.paypal.experience_context.return_url,
      links: [{ rel: "self", href: `${SELF}/v2/checkout/orders/${oid}` }, { rel: "payer-action", href: `${SELF}/paypal/approve/${oid}` }] };
    paypal.set(oid, o); return send(res, 201, o);
  }
  const ppm = p.match(/^\/v2\/checkout\/orders\/([^/]+)(\/capture)?$/);
  if (ppm) {
    const o = paypal.get(ppm[1]); if (!o) return send(res, 404, { name: "RESOURCE_NOT_FOUND" });
    if (ppm[2] && m === "POST") {
      if (o.status === "APPROVED") {
        const amt = o.purchase_units[0].amount;
        o.status = "COMPLETED"; o.purchase_units[0].payments = { captures: [{ id: id("CAP").toUpperCase(), status: "COMPLETED", amount: amt }] };
      } else if (o.status !== "COMPLETED") return send(res, 422, { name: "UNPROCESSABLE_ENTITY", details: [{ issue: "ORDER_NOT_APPROVED" }] });
      return send(res, 201, o);
    }
    return send(res, 200, o);
  }
  if (p.startsWith("/paypal/approve/")) {
    const o = paypal.get(p.split("/").pop()!); if (!o) return send(res, 404, "no order", "text/plain");
    if (m === "GET") return send(res, 200, page("PayPal sandbox", `<form method="post"><button>Approve payment</button></form>`), "text/html");
    o.status = "APPROVED"; res.writeHead(303, { Location: `${o.return_url}&token=${o.id}&PayerID=TESTPAYER` }); return res.end();
  }
  if (p.match(/^\/v2\/payments\/captures\/[^/]+\/refund$/)) return send(res, 201, { id: id("REF").toUpperCase(), status: "COMPLETED" });
  if (p === "/v1/notifications/verify-webhook-signature") return send(res, 200, { verification_status: "SUCCESS" });

  /* ── Daraja (M-Pesa) ── */
  if (p === "/oauth/v1/generate") return send(res, 200, { access_token: id("mp"), expires_in: "3599" });
  if (p === "/mpesa/stkpush/v1/processrequest") {
    const b = JSON.parse(raw);
    const expectedPw = Buffer.from(`${b.BusinessShortCode}${process.env.MPESA_PASSKEY ?? "passkey"}${b.Timestamp}`).toString("base64");
    if (b.Password !== expectedPw) return send(res, 400, { errorCode: "400.002.02", errorMessage: "Bad Request - Invalid Password" });
    if (!/^2547\d{8}$|^2541\d{8}$/.test(b.PhoneNumber)) return send(res, 400, { errorCode: "400.002.02", errorMessage: "Bad Request - Invalid PhoneNumber" });
    const cid = `ws_CO_${Date.now()}${randomBytes(3).toString("hex")}`; const fail = b.PhoneNumber.endsWith("1");
    stk.set(cid, { ...b, done: false, fail });
    setTimeout(async () => {
      const r = stk.get(cid)!; r.done = true;
      const cb = fail
        ? { Body: { stkCallback: { MerchantRequestID: "29115-1", CheckoutRequestID: cid, ResultCode: 1032, ResultDesc: "Request cancelled by user" } } }
        : { Body: { stkCallback: { MerchantRequestID: "29115-1", CheckoutRequestID: cid, ResultCode: 0, ResultDesc: "The service request is processed successfully.", CallbackMetadata: { Item: [
          { Name: "Amount", Value: b.Amount }, { Name: "MpesaReceiptNumber", Value: `S${randomBytes(4).toString("hex").toUpperCase()}` }, { Name: "TransactionDate", Value: 20261215120000 }, { Name: "PhoneNumber", Value: Number(b.PhoneNumber) }] } } } };
      await postWebhook(b.CallBackURL, JSON.stringify(cb), {});
    }, 1500);
    return send(res, 200, { MerchantRequestID: "29115-1", CheckoutRequestID: cid, ResponseCode: "0", ResponseDescription: "Success. Request accepted for processing", CustomerMessage: "Success. Request accepted for processing" });
  }
  if (p === "/mpesa/stkpushquery/v1/query") {
    const b = JSON.parse(raw); const r = stk.get(b.CheckoutRequestID);
    if (!r) return send(res, 500, { errorCode: "500.001.1001", errorMessage: "Wrong credentials" });
    if (!r.done) return send(res, 500, { requestId: "1", errorCode: "500.001.1001", errorMessage: "The transaction is being processed" });
    return send(res, 200, { ResponseCode: "0", ResponseDescription: "The service request has been accepted successsfully", CheckoutRequestID: b.CheckoutRequestID,
      ResultCode: r.fail ? "1032" : "0", ResultDesc: r.fail ? "Request cancelled by user" : "The service request is processed successfully." });
  }

  /* ── Paystack ── */
  if (p === "/transaction/initialize") {
    const b = JSON.parse(raw); paystack.set(b.reference, { ...b, status: "abandoned", id: Math.floor(Math.random() * 1e9) });
    return send(res, 200, { status: true, message: "Authorization URL created", data: { authorization_url: `${SELF}/paystack/pay/${b.reference}`, access_code: "ac", reference: b.reference } });
  }
  if (p.startsWith("/transaction/verify/")) {
    const t = paystack.get(decodeURIComponent(p.split("/").pop()!)); if (!t) return send(res, 404, { status: false, message: "Transaction reference not found" });
    return send(res, 200, { status: true, message: "Verification successful", data: { id: t.id, status: t.status, amount: t.amount, currency: t.currency, reference: t.reference, gateway_response: t.status === "success" ? "Successful" : "Abandoned" } });
  }
  if (p.startsWith("/paystack/pay/")) {
    const t = paystack.get(decodeURIComponent(p.split("/").pop()!)); if (!t) return send(res, 404, "no tx", "text/plain");
    if (m === "GET") return send(res, 200, page("Paystack test", `<form method="post"><button>Pay</button></form>`), "text/html");
    t.status = "success";
    const payload = JSON.stringify({ event: "charge.success", data: { id: t.id, reference: t.reference, amount: t.amount, currency: t.currency, status: "success" } });
    await postWebhook(`${APP}/api/webhooks/paystack`, payload, { "x-paystack-signature": createHmac("sha512", PAYSTACK_KEY).update(payload).digest("hex") });
    res.writeHead(303, { Location: `${t.callback_url}&reference=${t.reference}&trxref=${t.reference}` }); return res.end();
  }
  if (p === "/refund") return send(res, 200, { status: true, message: "Refund has been queued for processing", data: { id: 1234, status: "pending" } });

  send(res, 404, { error: `mock: no route for ${m} ${p}` });
});

server.listen(PORT, () => console.log(`mock gateways on ${SELF} → app ${APP}`));
