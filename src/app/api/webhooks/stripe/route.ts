import type Stripe from "stripe";
import { stripeClient } from "@/lib/payments/stripe";
import { env } from "@/lib/env";
import { confirmPayment } from "@/lib/orders";
import { recordEvent, markEvent, paymentByRef } from "@/lib/webhooks";

export async function POST(req: Request) {
  const secret = env.stripe.webhookSecret;
  const sig = req.headers.get("stripe-signature");
  if (!secret || !sig) return new Response("Not configured", { status: 400 });
  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = stripeClient().webhooks.constructEvent(raw, sig, secret); // verifies HMAC + timestamp tolerance
  } catch (e) {
    console.warn("[stripe] bad signature", (e as Error).message);
    return new Response("Invalid signature", { status: 400 });
  }
  const handled = ["checkout.session.completed", "checkout.session.async_payment_succeeded", "checkout.session.async_payment_failed", "checkout.session.expired"];
  if (!handled.includes(event.type)) return Response.json({ received: true });
  const eid = await recordEvent("stripe", event.id, event.type, event as unknown as Record<string, unknown>);
  if (!eid) return Response.json({ received: true, duplicate: true });
  try {
    const session = event.data.object as Stripe.Checkout.Session;
    const payment = await paymentByRef("stripe", session.id);
    if (payment) await confirmPayment(payment.id); // re-fetches the session from Stripe before fulfilling
    await markEvent(eid);
    return Response.json({ received: true });
  } catch (e) {
    await markEvent(eid, (e as Error).message);
    return new Response("Processing error", { status: 500 }); // Stripe retries
  }
}
