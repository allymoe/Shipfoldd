import Link from "next/link";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { Download, FileText } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { signDownload } from "@/lib/downloads";
import { mediaUrl } from "@/lib/storage";
import { formatDate, formatBytes } from "@/lib/text";

export const metadata = { title: "Your library" };
export const dynamic = "force-dynamic";

export default async function LibraryPage() {
  const user = await requireUser("/account/library");
  const rows = await db.select({
    id: schema.products.id, slug: schema.products.slug, name: schema.products.name, tagline: schema.products.tagline, since: schema.entitlements.createdAt,
    image: sql<string | null>`(select storage_key from product_images pi where pi.product_id = ${schema.products.id} order by sort_order, created_at limit 1)`,
    version: sql<string | null>`(select version from product_versions v where v.product_id = ${schema.products.id} order by created_at desc limit 1)`,
    size: sql<number | null>`(select size_bytes from product_versions v where v.product_id = ${schema.products.id} order by created_at desc limit 1)`,
    updated: sql<Date | null>`(select created_at from product_versions v where v.product_id = ${schema.products.id} order by created_at desc limit 1)`,
  }).from(schema.entitlements).innerJoin(schema.products, eq(schema.products.id, schema.entitlements.productId))
    .where(and(eq(schema.entitlements.userId, user.id), isNull(schema.entitlements.revokedAt))).orderBy(desc(schema.entitlements.createdAt));

  if (!rows.length) return (
    <div className="rounded-[20px] border border-dashed border-line-2 p-12 text-center">
      <p className="text-lg font-semibold">Your library is empty</p>
      <p className="mt-1 text-ink-2">Products you buy show up here, ready to download.</p>
      <Link href="/products" className="btn btn-primary mt-5">Browse products</Link>
    </div>
  );
  return (
    <ul className="grid gap-4">
      {rows.map((r) => (
        <li key={r.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
          <Link href={`/products/${r.slug}`} className="h-24 w-full shrink-0 overflow-hidden rounded-xl bg-surface-2 sm:w-36">
            {r.image && <img src={mediaUrl(r.image)!} alt="" className="h-full w-full object-cover object-top" />}
          </Link>
          <div className="min-w-0 flex-1">
            <Link href={`/products/${r.slug}`} className="font-semibold hover:underline">{r.name}</Link>
            <p className="truncate text-sm text-ink-2">{r.tagline}</p>
            <p className="mt-1 text-xs text-ink-3">{r.version ? `Version ${r.version} · ${r.size ? formatBytes(Number(r.size)) : ""} · updated ${formatDate(r.updated)}` : "File coming soon"} · yours since {formatDate(r.since)}</p>
          </div>
          <div className="flex gap-2">
            <Link href={`/products/${r.slug}#reviews`} className="btn btn-ghost btn-sm"><FileText size={15} />Docs &amp; review</Link>
            {r.version ? (
              <a href={`/download/${r.id}?t=${encodeURIComponent(signDownload(user.id, r.id))}`} className="btn btn-primary btn-sm" download><Download size={15} />Download</a>
            ) : <span className="btn btn-ghost btn-sm opacity-60">Not available yet</span>}
          </div>
        </li>
      ))}
    </ul>
  );
}
