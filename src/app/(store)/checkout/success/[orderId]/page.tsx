import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { CheckCircle2 } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";

export const metadata = { title: "Thank you", robots: { index: false } };

export default async function SuccessPage({ params }: { params: Promise<{ orderId: string }> }) {
  const user = await requireUser();
  const { orderId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(orderId)) notFound();
  const order = await db.query.orders.findFirst({ where: and(eq(schema.orders.id, orderId), eq(schema.orders.userId, user.id)) });
  if (!order) notFound();
  if (order.status !== "paid") redirect(`/checkout/pending/${order.id}`);
  const items = await db.query.orderItems.findMany({ where: eq(schema.orderItems.orderId, order.id) });
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <CheckCircle2 size={52} className="mx-auto text-ok" />
      <h1 className="mt-5 font-display text-4xl font-bold">You&apos;re all set</h1>
      <p className="mt-3 text-ink-2">Order SF-{order.number} · {formatMoney(order.total, order.currency)}. A receipt is on its way to {order.email}.</p>
      <ul className="mx-auto mt-6 max-w-sm space-y-1 text-left text-sm">{items.map((i) => <li key={i.id} className="rounded-lg bg-surface px-3 py-2 hairline">{i.name}</li>)}</ul>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/account/library" className="btn btn-primary h-12 px-6 text-base">Download your files</Link>
        <Link href={`/account/orders/${order.id}/invoice`} className="btn btn-ghost h-12 px-6 text-base">View invoice</Link>
      </div>
    </div>
  );
}
