import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { PendingPoller } from "@/components/checkout/PendingPoller";

export const metadata = { title: "Waiting for payment", robots: { index: false } };

export default async function PendingPage({ params, searchParams }: { params: Promise<{ orderId: string }>; searchParams: Promise<{ failed?: string }> }) {
  const user = await requireUser();
  const { orderId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(orderId)) notFound();
  const order = await db.query.orders.findFirst({ where: and(eq(schema.orders.id, orderId), eq(schema.orders.userId, user.id)) });
  if (!order) notFound();
  if (order.status === "paid") redirect(`/checkout/success/${order.id}`);
  return (
    <div className="mx-auto max-w-xl px-4 py-24">
      <PendingPoller orderId={order.id} provider={order.paymentProvider} initialFailed={Boolean((await searchParams).failed) || order.status === "failed"} />
    </div>
  );
}
