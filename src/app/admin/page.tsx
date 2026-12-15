import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { kpis, revenueByDay, topProducts } from "@/lib/analytics";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/text";
import { PageHead, Panel, Stat, BarChart, Table } from "@/components/admin/parts";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { availableProviders } from "@/lib/payments";

export default async function AdminHome() {
  const [k, days, top, recent, [noFile], [noImage], failedMail, providers] = await Promise.all([
    kpis(30), revenueByDay(30), topProducts(30, 5),
    db.query.orders.findMany({ orderBy: desc(schema.orders.createdAt), limit: 8 }),
    db.execute<{ n: number }>(sql`select count(*)::int n from products p where p.status = 'published' and not exists (select 1 from product_versions v where v.product_id = p.id)`).then((r) => r.rows),
    db.execute<{ n: number }>(sql`select count(*)::int n from products p where p.status = 'published' and not exists (select 1 from product_images i where i.product_id = p.id)`).then((r) => r.rows),
    db.select({ n: sql<number>`count(*)::int` }).from(schema.emailLog).where(sql`${schema.emailLog.status} = 'failed' and ${schema.emailLog.createdAt} > now() - interval '7 days'`).then((r) => r[0].n),
    availableProviders(),
  ]);
  const usd = (n: number) => formatMoney(n, "USD");
  const alerts = [
    providers.length === 0 && { text: "No payment gateway is configured and switched on — customers can't pay.", href: "/admin/settings" },
    noFile.n > 0 && { text: `${noFile.n} published product${noFile.n > 1 ? "s have" : " has"} no downloadable file.`, href: "/admin/products?issue=nofile" },
    noImage.n > 0 && { text: `${noImage.n} published product${noImage.n > 1 ? "s have" : " has"} no screenshot.`, href: "/admin/products?issue=noimage" },
    failedMail > 0 && { text: `${failedMail} e-mail${failedMail > 1 ? "s" : ""} failed to send this week.`, href: "/admin/settings#email" },
  ].filter(Boolean) as { text: string; href: string }[];
  return (
    <>
      <PageHead title="Overview" sub="The last 30 days" actions={<Link href="/admin/products/new" className="btn btn-primary btn-sm">Add product</Link>} />
      {alerts.length > 0 && (
        <ul className="mb-6 space-y-2">{alerts.map((a) => <li key={a.text}><Link href={a.href} className="block rounded-xl bg-hot/10 px-4 py-3 text-sm font-medium text-hot hover:bg-hot/15">{a.text}</Link></li>)}</ul>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Revenue (USD equivalent)" value={usd(k.revenue)} hint={`${k.orders} paid orders · avg ${usd(k.aov)}`} href="/admin/analytics" />
        <Stat label="Product views" value={k.views.toLocaleString()} hint={k.views ? `${((k.orders / k.views) * 100).toFixed(1)}% converted to orders` : undefined} />
        <Stat label="Customers" value={k.customers.toLocaleString()} hint={`${k.new_customers} new this month`} href="/admin/customers" />
        <Stat label="Downloads" value={k.downloads.toLocaleString()} hint={`${k.refunds} refunds`} href="/admin/downloads" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Panel title="Revenue per day"><BarChart data={days.map((d) => ({ label: d.day.slice(5), value: d.usd }))} format={usd} /></Panel>
        <Panel title="Top products">
          <ol className="space-y-3 text-sm">{top.map((p) => <li key={p.id} className="flex justify-between gap-3"><Link href={`/admin/products/${p.id}`} className="truncate font-medium hover:underline">{p.name}</Link><span className="shrink-0 text-ink-2">{p.units} sold · {usd(p.usd)}</span></li>)}</ol>
        </Panel>
      </div>
      <div className="mt-6">
        <h2 className="mb-3 font-semibold">Latest orders</h2>
        <Table head={["Order", "Customer", "Status", "Method", "Total", "Date"]} empty="No orders yet.">
          {recent.map((o) => (
            <tr key={o.id}>
              <td><Link href={`/admin/orders/${o.id}`} className="font-semibold hover:underline">SF-{o.number}</Link></td>
              <td className="text-ink-2">{o.email}</td><td><StatusBadge status={o.status} /></td><td className="capitalize">{o.paymentProvider ?? "—"}</td>
              <td>{formatMoney(o.total, o.currency)}</td><td className="text-ink-2">{formatDate(o.createdAt)}</td>
            </tr>
          ))}
        </Table>
      </div>
    </>
  );
}
