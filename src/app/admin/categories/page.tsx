import { asc, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { saveCategory, deleteCategory } from "@/app/actions/admin";
import { PageHead, Panel } from "@/components/admin/parts";
import { ActionForm, ConfirmButton } from "@/components/admin/ui";

export const metadata = { title: "Categories" };

export default async function Categories() {
  const cats = await db.select({ c: schema.categories, n: sql<number>`(select count(*)::int from products p where p.category_id = "categories"."id")` })
    .from(schema.categories).orderBy(asc(schema.categories.sortOrder), asc(schema.categories.name));
  return (
    <>
      <PageHead title="Categories" sub="Shown in navigation, filters and the footer." />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-3">
          {cats.map(({ c, n }) => (
            <details key={c.id} className="card p-4">
              <summary className="flex cursor-pointer items-center justify-between gap-3"><span className="font-semibold">{c.name}</span><span className="text-sm text-ink-2">{n} products · /{c.slug}</span></summary>
              <div className="mt-4">
                <ActionForm action={saveCategory.bind(null, c.id)}>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <input name="name" defaultValue={c.name} className="input" aria-label="Name" />
                    <input name="slug" defaultValue={c.slug} className="input font-mono" aria-label="Slug" />
                    <input name="sortOrder" type="number" defaultValue={c.sortOrder} className="input" aria-label="Sort order" />
                  </div>
                  <textarea name="description" defaultValue={c.description} rows={2} className="input" aria-label="Description" />
                </ActionForm>
                <div className="mt-3"><ConfirmButton onConfirm={deleteCategory.bind(null, c.id)} confirmLabel={n ? `Delete? ${n} products become uncategorised` : "Delete?"}>Delete category</ConfirmButton></div>
              </div>
            </details>
          ))}
        </div>
        <Panel title="Add category">
          <ActionForm action={saveCategory.bind(null, null)} submit="Add category" resetOnOk>
            <div><label className="label" htmlFor="cn">Name</label><input id="cn" name="name" required className="input" /></div>
            <div><label className="label" htmlFor="cs">Slug (optional)</label><input id="cs" name="slug" className="input font-mono" /></div>
            <div><label className="label" htmlFor="cd">Description</label><textarea id="cd" name="description" rows={3} className="input" /></div>
            <div><label className="label" htmlFor="co">Sort order</label><input id="co" name="sortOrder" type="number" defaultValue={0} className="input" /></div>
          </ActionForm>
        </Panel>
      </div>
    </>
  );
}
