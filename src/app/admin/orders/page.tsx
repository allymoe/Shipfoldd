import Link from "next/link";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/text";
import { PageHead, Table } from "@/components/admin/parts";
import { StatusBadge } from "@/components/ui/StatusBadge";

export const metadata = { title: "Orders" };
const STATUSES = ["paid", "awaiting_payment", "failed", "cancelled", "refunded", "partially_refunded", "pending"];

export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where: SQL[] = [];
  if (sp.status && STATUSES.includes(sp.status)) where.push(eq(schema.orders.status, sp.status as "paid"));
  if (sp.q) { const q = sp.q.replace(/[%_]/g, "").replace(/^SF-/i, ""); where.push(or(ilike(schema.orders.email, `%${q}%`), /^\d+$/.test(q) ? eq(schema.orders.number, Number(q)) : sql`false`)!); }
  const rows = await db.query.orders.findMany({ where: where.length ? and(...where) : undefined, orderBy: desc(schema.orders.createdAt), limit: 50, offset: (page - 1) * 50 });
  return (
    <>
      <PageHead title="Orders" actions={<a href="/api/admin/export?type=orders" className="btn btn-ghost btn-sm">Export CSV</a>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link href="/admin/orders" className={`rounded-full px-3 py-1.5 text-sm ${!sp.status ? "bg-ink text-bg" : "hairline text-ink-2"}`}>All</Link>
        {STATUSES.map((s) => <Link key={s} href={`/admin/orders?status=${s}`} className={`rounded-full px-3 py-1.5 text-sm ${sp.status === s ? "bg-ink text-bg" : "hairline text-ink-2"}`}>{s.replace("_", " ")}</Link>)}
        <form className="ml-auto"><input name="q" defaultValue={sp.q} placeholder="E-mail or SF-number" className="input h-9 w-56" /></form>
      </div>
      <Table head={["Order", "Customer", "Status", "Method", "Total", "USD", "Created"]} empty="No orders match.">
        {rows.map((o) => (
          <tr key={o.id} className="hover:bg-surface-2">
            <td><Link href={`/admin/orders/${o.id}`} className="font-semibold hover:underline">SF-{o.number}</Link></td>
            <td>{o.customerName}<p className="text-xs text-ink-3">{o.email}</p></td>
            <td><StatusBadge status={o.status} /></td><td className="capitalize">{o.paymentProvider ?? "—"}</td>
            <td>{formatMoney(o.total, o.currency)}</td><td className="text-ink-2">{formatMoney(o.totalUsd, "USD")}</td><td className="text-ink-2">{formatDate(o.createdAt)}</td>
          </tr>
        ))}
      </Table>
      <div className="mt-4 flex justify-center gap-2">
        {page > 1 && <Link className="btn btn-ghost btn-sm" href={`/admin/orders?${new URLSearchParams({ ...(sp.status ? { status: sp.status } : {}), page: String(page - 1) })}`}>Previous</Link>}
        {rows.length === 50 && <Link className="btn btn-ghost btn-sm" href={`/admin/orders?${new URLSearchParams({ ...(sp.status ? { status: sp.status } : {}), page: String(page + 1) })}`}>Next</Link>}
      </div>
    </>
  );
}
