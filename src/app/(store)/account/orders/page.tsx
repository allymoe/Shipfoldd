import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/text";
import { StatusBadge } from "@/components/ui/StatusBadge";

export const metadata = { title: "Orders" };

export default async function OrdersPage() {
  const user = await requireUser("/account/orders");
  const orders = await db.query.orders.findMany({ where: eq(schema.orders.userId, user.id), orderBy: desc(schema.orders.createdAt), with: undefined });
  if (!orders.length) return (
    <div className="rounded-[20px] border border-dashed border-line-2 p-12 text-center">
      <p className="text-lg font-semibold">No orders yet</p>
      <p className="mt-1 text-ink-2">Orders and their invoices appear here after you check out.</p>
      <Link href="/products" className="btn btn-primary mt-5">Browse products</Link>
    </div>
  );
  return (
    <div className="overflow-x-auto rounded-2xl bg-surface hairline">
      <table className="w-full text-sm">
        <thead className="text-left text-ink-2"><tr className="border-b border-line"><th className="p-4 font-medium">Order</th><th className="p-4 font-medium">Date</th><th className="p-4 font-medium">Status</th><th className="p-4 font-medium">Paid with</th><th className="p-4 text-right font-medium">Total</th><th className="p-4" /></tr></thead>
        <tbody className="divide-y divide-line">
          {orders.map((o) => (
            <tr key={o.id}>
              <td className="p-4 font-semibold"><Link href={`/account/orders/${o.id}`} className="hover:underline">SF-{o.number}</Link></td>
              <td className="p-4 text-ink-2">{formatDate(o.createdAt)}</td>
              <td className="p-4"><StatusBadge status={o.status} /></td>
              <td className="p-4 capitalize text-ink-2">{o.paymentProvider ?? "—"}</td>
              <td className="p-4 text-right font-medium">{formatMoney(o.total, o.currency)}</td>
              <td className="p-4 text-right">{["paid", "refunded", "partially_refunded"].includes(o.status) && <Link href={`/account/orders/${o.id}/invoice`} className="text-accent hover:underline">Invoice</Link>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
