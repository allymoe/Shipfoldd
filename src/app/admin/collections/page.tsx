import Link from "next/link";
import { asc, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { formatMoney } from "@/lib/money";
import { PageHead, Table } from "@/components/admin/parts";

export const metadata = { title: "Collections" };

export default async function Collections() {
  const rows = await db.select({ c: schema.collections, n: sql<number>`(select count(*)::int from collection_products cp where cp.collection_id = "collections"."id")` })
    .from(schema.collections).orderBy(asc(schema.collections.sortOrder));
  return (
    <>
      <PageHead title="Collections & bundles" sub="Group products. Give a collection a bundle price to sell everything in it at once." actions={<Link href="/admin/collections/new" className="btn btn-primary btn-sm">New collection</Link>} />
      <Table head={["Name", "Products", "Bundle price", "Published", "Featured"]} empty="No collections yet.">
        {rows.map(({ c, n }) => (
          <tr key={c.id}><td><Link href={`/admin/collections/${c.id}`} className="font-semibold hover:underline">{c.name}</Link><p className="text-xs text-ink-3">/{c.slug}</p></td>
            <td>{n}</td><td>{c.bundlePriceUsd != null ? formatMoney(c.bundlePriceUsd, "USD") : "—"}</td><td>{c.published ? "Yes" : "No"}</td><td>{c.featured ? "Yes" : "No"}</td></tr>
        ))}
      </Table>
    </>
  );
}
