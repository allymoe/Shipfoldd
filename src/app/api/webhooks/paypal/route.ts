import { verifyPaypalWebhook } from "@/lib/payments/paypal";
import { confirmPayment } from "@/lib/orders";
import { recordEvent, markEvent, paymentByRef } from "@/lib/webhooks";

type PPEvent = { id: string; event_type: string; resource?: { id?: string; supplementary_data?: { related_ids?: { order_id?: string } } } };

export async function POST(req: Request) {
  const raw = await req.text();
  let event: PPEvent;
  try { event = JSON.parse(raw); } catch { return new Response("Bad JSON", { status: 400 }); }
  if (!(await verifyPaypalWebhook(req.headers, event).catch(() => false))) return new Response("Invalid signature", { status: 400 });
  const orderRef = event.event_type === "CHECKOUT.ORDER.APPROVED" ? event.resource?.id : event.resource?.supplementary_data?.related_ids?.order_id;
  if (!orderRef) return Response.json({ received: true });
  const eid = await recordEvent("paypal", event.id, event.event_type, event as unknown as Record<string, unknown>);
  if (!eid) return Response.json({ received: true, duplicate: true });
  try {
    const payment = await paymentByRef("paypal", orderRef);
    if (payment) await confirmPayment(payment.id); // captures if approved, then verifies the capture
    await markEvent(eid);
    return Response.json({ received: true });
  } catch (e) {
    await markEvent(eid, (e as Error).message);
    return new Response("Processing error", { status: 500 });
  }
}
