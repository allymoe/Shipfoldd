import Link from "next/link";
import { kpis, revenueByDay, topProducts, revenueByProvider } from "@/lib/analytics";
import { formatMoney } from "@/lib/money";
import { PageHead, Panel, Stat, BarChart, Table } from "@/components/admin/parts";

export const metadata = { title: "Analytics" };

export default async function Analytics({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const days = [7, 30, 90, 365].includes(Number((await searchParams).days)) ? Number((await searchParams).days) : 30;
  const [k, series, top, providers] = await Promise.all([kpis(days), revenueByDay(days), topProducts(days, 15), revenueByProvider(days)]);
  const usd = (n: number) => formatMoney(n, "USD");
  return (
    <>
      <PageHead title="Analytics" sub="Revenue is shown in US dollars; KES orders use the rate at the time of purchase." actions={[7, 30, 90, 365].map((d) => <Link key={d} href={`/admin/analytics?days=${d}`} className={`btn btn-sm ${d === days ? "btn-ink" : "btn-ghost"}`}>{d === 365 ? "1 year" : `${d} days`}</Link>)} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Revenue" value={usd(k.revenue)} hint={`${k.orders} orders`} />
        <Stat label="Average order" value={usd(k.aov)} />
        <Stat label="Conversion (orders ÷ product views)" value={k.views ? `${((k.orders / k.views) * 100).toFixed(2)}%` : "—"} hint={`${k.views.toLocaleString()} views`} />
        <Stat label="New customers" value={k.new_customers.toLocaleString()} hint={`${k.refunds} refunds`} />
      </div>
      <Panel title="Revenue per day" className="mt-6"><BarChart data={series.map((d) => ({ label: d.day.slice(5), value: d.usd }))} format={usd} height={220} /></Panel>
      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div><h2 className="mb-2 font-semibold">Products</h2>
          <Table head={["Product", "Views", "Units", "Revenue", "Conversion"]}>
            {top.map((p) => <tr key={p.id}><td><Link href={`/admin/products/${p.id}`} className="hover:underline">{p.name}</Link></td><td>{p.views}</td><td>{p.units}</td><td>{usd(p.usd)}</td><td>{p.views ? `${((p.units / p.views) * 100).toFixed(1)}%` : "—"}</td></tr>)}
          </Table>
        </div>
        <div><h2 className="mb-2 font-semibold">By payment method</h2>
          <Table head={["Method", "Currency", "Orders", "Total"]} empty="No sales in this period.">
            {providers.map((p) => <tr key={p.provider + p.currency}><td className="capitalize">{p.provider}</td><td>{p.currency}</td><td>{p.orders}</td><td>{formatMoney(p.total, p.currency as "USD")}</td></tr>)}
          </Table>
        </div>
      </div>
    </>
  );
}
