import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { confirmPayment } from "@/lib/orders";

/** Polled by the "waiting for payment" page. Re-checks pending payments with the gateway at most every 5 s. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return Response.json({ error: "not found" }, { status: 404 });
  const order = await db.query.orders.findFirst({ where: and(eq(schema.orders.id, id), eq(schema.orders.userId, user.id)) });
  if (!order) return Response.json({ error: "not found" }, { status: 404 });
  if (order.status === "awaiting_payment") {
    const p = await db.query.payments.findFirst({ where: and(eq(schema.payments.orderId, id), inArray(schema.payments.status, ["initiated", "pending"])), orderBy: desc(schema.payments.createdAt) });
    if (p && Date.now() - p.updatedAt.getTime() > 5000) {
      await db.update(schema.payments).set({ updatedAt: new Date() }).where(eq(schema.payments.id, p.id));
      await confirmPayment(p.id);
    }
  }
  const fresh = await db.query.orders.findFirst({ where: eq(schema.orders.id, id), columns: { status: true } });
  const lastPayment = await db.query.payments.findFirst({ where: eq(schema.payments.orderId, id), orderBy: desc(schema.payments.createdAt), columns: { status: true, failureReason: true } });
  return Response.json({ status: fresh?.status, payment: lastPayment?.status, reason: lastPayment?.failureReason ?? null }, { headers: { "Cache-Control": "no-store" } });
}
