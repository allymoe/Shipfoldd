import { env } from "@/lib/env";
import { hmac, safeEqual } from "@/lib/crypto";
import { confirmPayment } from "@/lib/orders";
import { recordEvent, markEvent, paymentByRef } from "@/lib/webhooks";

export async function POST(req: Request) {
  const key = env.paystack.secretKey;
  const sig = req.headers.get("x-paystack-signature") ?? "";
  const raw = await req.text();
  if (!key || !safeEqual(sig, hmac(key, raw, "sha512", "hex"))) return new Response("Invalid signature", { status: 400 });
  const event = JSON.parse(raw) as { event: string; data?: { reference?: string; id?: number } };
  if (!["charge.success"].includes(event.event) || !event.data?.reference) return Response.json({ received: true });
  const eid = await recordEvent("paystack", `${event.event}:${event.data.id ?? event.data.reference}`, event.event, event as unknown as Record<string, unknown>);
  if (!eid) return Response.json({ received: true, duplicate: true });
  try {
    const payment = await paymentByRef("paystack", event.data.reference);
    if (payment) await confirmPayment(payment.id);
    await markEvent(eid);
    return Response.json({ received: true });
  } catch (e) {
    await markEvent(eid, (e as Error).message);
    return new Response("Processing error", { status: 500 });
  }
}
