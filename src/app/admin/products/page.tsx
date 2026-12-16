import Link from "next/link";
import { and, desc, eq, ilike, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { mediaUrl } from "@/lib/storage";
import { formatMoney } from "@/lib/money";
import { PageHead, Table } from "@/components/admin/parts";
import { StatusBadge } from "@/components/ui/StatusBadge";

export const metadata = { title: "Products" };

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; issue?: string; page?: string }> }) {
  const sp = await searchParams;
  const where: SQL[] = [];
  if (sp.q) where.push(ilike(schema.products.name, `%${sp.q.replace(/[%_]/g, "")}%`));
  if (sp.status && ["draft", "published", "archived"].includes(sp.status)) where.push(eq(schema.products.status, sp.status as "draft"));
  if (sp.issue === "nofile") where.push(sql`not exists (select 1 from product_versions v where v.product_id = ${schema.products.id})`);
  if (sp.issue === "noimage") where.push(sql`not exists (select 1 from product_images i where i.product_id = ${schema.products.id})`);
  const PER = 50;
  const cond = where.length ? and(...where) : undefined;
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(schema.products).where(cond);
  const pages = Math.max(1, Math.ceil(total / PER));
  const page = Math.min(pages, Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1));
  const rows = await db.select({
    id: schema.products.id, name: schema.products.name, slug: schema.products.slug, status: schema.products.status, type: schema.products.type,
    price: schema.products.priceUsd, sales: schema.products.salesCount, views: schema.products.viewsCount, cat: schema.categories.name,
    img: sql<string | null>`(select storage_key from product_images i where i.product_id = ${schema.products.id} order by sort_order limit 1)`,
    files: sql<number>`(select count(*)::int from product_versions v where v.product_id = ${schema.products.id})`,
  }).from(schema.products).leftJoin(schema.categories, eq(schema.categories.id, schema.products.categoryId))
    .where(cond).orderBy(desc(schema.products.updatedAt), desc(schema.products.id)).limit(PER).offset((page - 1) * PER);
  const href = (n: number) => { const q = new URLSearchParams(); for (const k of ["q", "status", "issue"] as const) if (sp[k]) q.set(k, sp[k]!); if (n > 1) q.set("page", String(n)); const qs = q.toString(); return qs ? `/admin/products?${qs}` : "/admin/products"; };
  const chip = (v: string | undefined, l: string) => <Link href={v ? `/admin/products?status=${v}` : "/admin/products"} className={`rounded-full px-3 py-1.5 text-sm ${sp.status === v ? "bg-ink text-bg" : "hairline text-ink-2"}`}>{l}</Link>;
  return (
    <>
      <PageHead title="Products" sub={total ? `${total} product${total === 1 ? "" : "s"} · showing ${(page - 1) * PER + 1}–${(page - 1) * PER + rows.length}` : "No products"} actions={<Link href="/admin/products/new" className="btn btn-primary btn-sm">Add product</Link>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {chip(undefined, "All")}{chip("published", "Published")}{chip("draft", "Drafts")}{chip("archived", "Archived")}
        <form className="ml-auto">{sp.status && <input type="hidden" name="status" value={sp.status} />}<label htmlFor="admin-q" className="sr-only">Search products</label><input id="admin-q" name="q" defaultValue={sp.q} placeholder="Search products" className="input h-9 w-56" /></form>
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
      {pages > 1 && (
        <nav aria-label="Product pages" className="mt-5 flex items-center justify-between text-sm">
          {page > 1 ? <Link href={href(page - 1)} className="btn btn-ghost btn-sm">Previous</Link> : <span />}
          <span className="text-ink-2">Page {page} of {pages}</span>
          {page < pages ? <Link href={href(page + 1)} className="btn btn-ghost btn-sm">Next</Link> : <span />}
        </nav>
      )}
    </>
  );
}
