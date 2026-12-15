import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { formatDate } from "@/lib/text";

export const metadata = { title: "Changelog", alternates: { canonical: "/changelog" } };

export default async function ChangelogPage() {
  const rows = await db.select({ id: schema.productVersions.id, version: schema.productVersions.version, notes: schema.productVersions.notes, at: schema.productVersions.createdAt, name: schema.products.name, slug: schema.products.slug })
    .from(schema.productVersions).innerJoin(schema.products, eq(schema.products.id, schema.productVersions.productId))
    .where(eq(schema.products.status, "published")).orderBy(desc(schema.productVersions.createdAt)).limit(100);
  return (
    <div className="mx-auto max-w-3xl px-4 pt-12 sm:px-6">
      <h1 className="font-display text-4xl font-bold sm:text-5xl">Changelog</h1>
      <p className="mt-3 text-ink-2">Every release and update. If you own a product, your download already serves its newest version.</p>
      <ol className="mt-10 space-y-6 border-l border-line pl-6">
        {rows.map((r) => (
          <li key={r.id} className="relative">
            <span className="absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full bg-accent" />
            <p className="text-sm text-ink-3">{formatDate(r.at)}</p>
            <p className="font-semibold"><Link className="hover:underline" href={`/products/${r.slug}`}>{r.name}</Link> {r.version}</p>
            {r.notes && <p className="text-ink-2">{r.notes}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}
