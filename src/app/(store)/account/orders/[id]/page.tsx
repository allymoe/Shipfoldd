import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/text";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("/account/orders");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const o = await db.query.orders.findFirst({ where: and(eq(schema.orders.id, id), eq(schema.orders.userId, user.id)) });
  if (!o) notFound();
  const items = await db.query.orderItems.findMany({ where: eq(schema.orderItems.orderId, o.id) });
  const fmt = (n: number) => formatMoney(n, o.currency);
  return (
    <div className="card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold">Order SF-{o.number}</h2>
        <StatusBadge status={o.status} />
      </div>
      <p className="mt-1 text-sm text-ink-2">Placed {formatDate(o.createdAt)}{o.paidAt ? ` · paid ${formatDate(o.paidAt)}` : ""} · {o.paymentProvider}</p>
      <ul className="mt-5 divide-y divide-line border-y border-line text-sm">{items.map((i) => <li key={i.id} className="flex justify-between py-3"><span>{i.name}</span><span>{fmt(i.unitPrice)}</span></li>)}</ul>
      <dl className="mt-4 space-y-1 text-sm">
        <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd>{fmt(o.subtotal)}</dd></div>
        {o.discountTotal > 0 && <div className="flex justify-between"><dt className="text-ink-2">Discount {o.discountCode ? `(${o.discountCode})` : ""}</dt><dd>−{fmt(o.discountTotal)}</dd></div>}
        <div className="flex justify-between text-base font-semibold"><dt>Total</dt><dd>{fmt(o.total)}</dd></div>
      </dl>
      <div className="mt-6 flex flex-wrap gap-2">
        {["paid", "partially_refunded"].includes(o.status) && <Link href="/account/library" className="btn btn-primary btn-sm">Go to downloads</Link>}
        {["paid", "refunded", "partially_refunded"].includes(o.status) && <Link href={`/account/orders/${o.id}/invoice`} className="btn btn-ghost btn-sm">Invoice</Link>}
        {["awaiting_payment"].includes(o.status) && <Link href={`/checkout/pending/${o.id}`} className="btn btn-ghost btn-sm">Check payment status</Link>}
      </div>
    </div>
  );
}
