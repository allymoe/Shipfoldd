import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { env } from "@/lib/env";
import { safeEqual } from "@/lib/crypto";
import { confirmPayment } from "@/lib/orders";
import { recordEvent, markEvent, paymentByRef } from "@/lib/webhooks";

type Item = { Name: string; Value?: string | number };
type Callback = { Body?: { stkCallback?: { MerchantRequestID: string; CheckoutRequestID: string; ResultCode: number; ResultDesc: string; CallbackMetadata?: { Item: Item[] } } } };

/**
 * Daraja STK callback. Daraja does not sign callbacks, so: (1) the URL carries a long secret,
 * (2) we never trust the body — we confirm the result with the STK Push Query API before fulfilling.
 */
export async function POST(req: Request, ctx: { params: Promise<{ secret: string }> }) {
  const { secret } = await ctx.params;
  if (!env.mpesa.callbackSecret || !safeEqual(secret, env.mpesa.callbackSecret)) return new Response("Not found", { status: 404 });
  let body: Callback;
  try { body = await req.json(); } catch { return Response.json({ ResultCode: 1, ResultDesc: "Bad JSON" }, { status: 400 }); }
  const cb = body.Body?.stkCallback;
  if (!cb?.CheckoutRequestID) return Response.json({ ResultCode: 1, ResultDesc: "Rejected" }, { status: 400 });
  const eid = await recordEvent("mpesa", cb.CheckoutRequestID, `stk.${cb.ResultCode}`, body as Record<string, unknown>);
  if (!eid) return Response.json({ ResultCode: 0, ResultDesc: "Accepted" });
  try {
    const payment = await paymentByRef("mpesa", cb.CheckoutRequestID);
    if (payment) {
      const receipt = cb.CallbackMetadata?.Item.find((i) => i.Name === "MpesaReceiptNumber")?.Value;
      if (receipt) await db.update(schema.payments).set({ captureRef: String(receipt) }).where(eq(schema.payments.id, payment.id));
      await confirmPayment(payment.id, { captureRef: receipt ? String(receipt) : undefined });
    }
    await markEvent(eid);
  } catch (e) {
    await markEvent(eid, (e as Error).message);
  }
  return Response.json({ ResultCode: 0, ResultDesc: "Accepted" });
}
