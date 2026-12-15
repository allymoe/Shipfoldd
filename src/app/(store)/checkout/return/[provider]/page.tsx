import { redirect, notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { confirmPayment } from "@/lib/orders";

type Props = { params: Promise<{ provider: string }>; searchParams: Promise<Record<string, string | undefined>> };

/** Customers land here after paying on the gateway's page. We never trust the URL — we ask the gateway. */
export default async function ReturnPage({ params, searchParams }: Props) {
  const { provider } = await params;
  const sp = await searchParams;
  const user = await requireUser();
  if (!sp.order || !/^[0-9a-f-]{36}$/.test(sp.order)) notFound();
  const order = await db.query.orders.findFirst({ where: and(eq(schema.orders.id, sp.order), eq(schema.orders.userId, user.id)) });
  if (!order) notFound();
  const payment = await db.query.payments.findFirst({
    where: and(eq(schema.payments.orderId, order.id), eq(schema.payments.provider, provider)), orderBy: desc(schema.payments.createdAt),
  });
  if (!payment) redirect(`/checkout/pending/${order.id}`);
  const r = await confirmPayment(payment.id);
  if (r.status === "succeeded") redirect(`/checkout/success/${order.id}`);
  redirect(`/checkout/pending/${order.id}${r.status === "failed" ? "?failed=1" : ""}`);
}
