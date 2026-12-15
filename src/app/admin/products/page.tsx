import Link from "next/link";
import { and, desc, eq, ilike, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { mediaUrl } from "@/lib/storage";
import { formatMoney } from "@/lib/money";
import { PageHead, Table } from "@/components/admin/parts";
import { StatusBadge } from "@/components/ui/StatusBadge";

export const metadata = { title: "Products" };

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; issue?: string }> }) {
  const sp = await searchParams;
  const where: SQL[] = [];
  if (sp.q) where.push(ilike(schema.products.name, `%${sp.q.replace(/[%_]/g, "")}%`));
  if (sp.status && ["draft", "published", "archived"].includes(sp.status)) where.push(eq(schema.products.status, sp.status as "draft"));
  if (sp.issue === "nofile") where.push(sql`not exists (select 1 from product_versions v where v.product_id = ${schema.products.id})`);
  if (sp.issue === "noimage") where.push(sql`not exists (select 1 from product_images i where i.product_id = ${schema.products.id})`);
  const rows = await db.select({
    id: schema.products.id, name: schema.products.name, slug: schema.products.slug, status: schema.products.status, type: schema.products.type,
    price: schema.products.priceUsd, sales: schema.products.salesCount, views: schema.products.viewsCount, cat: schema.categories.name,
    img: sql<string | null>`(select storage_key from product_images i where i.product_id = ${schema.products.id} order by sort_order limit 1)`,
    files: sql<number>`(select count(*)::int from product_versions v where v.product_id = ${schema.products.id})`,
  }).from(schema.products).leftJoin(schema.categories, eq(schema.categories.id, schema.products.categoryId))
    .where(where.length ? and(...where) : undefined).orderBy(desc(schema.products.updatedAt)).limit(300);
  const chip = (v: string | undefined, l: string) => <Link href={v ? `/admin/products?status=${v}` : "/admin/products"} className={`rounded-full px-3 py-1.5 text-sm ${sp.status === v ? "bg-ink text-bg" : "hairline text-ink-2"}`}>{l}</Link>;
  return (
    <>
      <PageHead title="Products" sub={`${rows.length} shown`} actions={<Link href="/admin/products/new" className="btn btn-primary btn-sm">Add product</Link>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {chip(undefined, "All")}{chip("published", "Published")}{chip("draft", "Drafts")}{chip("archived", "Archived")}
        <form className="ml-auto"><input name="q" defaultValue={sp.q} placeholder="Search products" className="input h-9 w-56" /></form>
      </div>
      <Table head={["", "Name", "Status", "Type", "Category", "Price", "Files", "Sales", "Views"]} empty="No products match.">
        {rows.map((p) => (
          <tr key={p.id} className="hover:bg-surface-2">
            <td className="w-20"><div className="h-10 w-16 overflow-hidden rounded-md bg-surface-2">{p.img && <img src={mediaUrl(p.img)!} alt="" className="h-full w-full object-cover object-top" />}</div></td>
            <td><Link href={`/admin/products/${p.id}`} className="font-semibold hover:underline">{p.name}</Link><p className="text-xs text-ink-3">/{p.slug}</p></td>
            <td><StatusBadge status={p.status} /></td><td className="capitalize">{p.type}</td><td className="text-ink-2">{p.cat ?? "—"}</td>
            <td>{p.price === 0 ? "Free" : formatMoney(p.price, "USD")}</td>
            <td>{p.files ? p.files : <span className="text-hot">none</span>}</td><td>{p.sales}</td><td>{p.views}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
