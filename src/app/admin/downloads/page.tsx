import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { downloadsByDay } from "@/lib/analytics";
import { PageHead, Panel, Table, BarChart } from "@/components/admin/parts";

export const metadata = { title: "Downloads" };

export default async function Downloads() {
  const [rows, byDay] = await Promise.all([
    db.select({ d: schema.downloads, product: schema.products.name, pid: schema.products.id, email: schema.users.email, uid: schema.users.id, version: schema.productVersions.version })
      .from(schema.downloads).leftJoin(schema.products, eq(schema.products.id, schema.downloads.productId)).leftJoin(schema.users, eq(schema.users.id, schema.downloads.userId))
      .leftJoin(schema.productVersions, eq(schema.productVersions.id, schema.downloads.versionId)).orderBy(desc(schema.downloads.createdAt)).limit(200),
    downloadsByDay(30),
  ]);
  return (
    <>
      <PageHead title="Downloads" sub="Every file delivered, with who and from where." />
      <Panel title="Downloads per day (30 days)" className="mb-6"><BarChart data={byDay.map((d) => ({ label: d.day.slice(5), value: d.n }))} format={(n) => String(n)} height={120} /></Panel>
      <Table head={["When", "Product", "Version", "Customer", "IP", "Browser"]} empty="No downloads yet.">
        {rows.map(({ d, product, pid, email, uid, version }) => (
          <tr key={d.id}><td className="whitespace-nowrap text-ink-2">{d.createdAt.toISOString().replace("T", " ").slice(0, 16)}</td>
            <td>{pid ? <Link className="hover:underline" href={`/admin/products/${pid}`}>{product}</Link> : "—"}</td><td>{version ?? "—"}</td>
            <td>{uid ? <Link className="hover:underline" href={`/admin/customers/${uid}`}>{email}</Link> : "—"}</td><td className="font-mono text-xs">{d.ip}</td><td className="max-w-64 truncate text-xs text-ink-3">{d.userAgent}</td></tr>
        ))}
      </Table>
    </>
  );
}
