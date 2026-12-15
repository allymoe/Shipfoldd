import { asc, desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { saveDiscount, deleteDiscount } from "@/app/actions/admin";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/text";
import { PageHead, Panel } from "@/components/admin/parts";
import { DiscountForm } from "@/components/admin/DiscountForm";
import { ConfirmButton } from "@/components/admin/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";

export const metadata = { title: "Discounts" };

export default async function Discounts() {
  const [codes, products] = await Promise.all([
    db.query.discountCodes.findMany({ orderBy: desc(schema.discountCodes.createdAt) }),
    db.select({ id: schema.products.id, name: schema.products.name }).from(schema.products).orderBy(asc(schema.products.name)),
  ]);
  const now = new Date();
  return (
    <>
      <PageHead title="Discounts & campaigns" sub="Codes shoppers type at checkout, and automatic sale campaigns." />
      <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
        <div className="space-y-3">
          {codes.map((d) => {
            const live = d.active && (!d.startsAt || d.startsAt <= now) && (!d.endsAt || d.endsAt >= now) && (d.maxRedemptions == null || d.redemptions < d.maxRedemptions);
            return (
              <details key={d.id} className="card p-4">
                <summary className="flex cursor-pointer flex-wrap items-center gap-3">
                  <span className="font-mono font-semibold">{d.code}</span>
                  <span className="text-sm">{d.type === "percent" ? `${d.value}% off` : `${formatMoney(d.value, "USD")} off`}</span>
                  {d.automatic && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">automatic</span>}
                  <StatusBadge status={live ? "active" : "draft"} />
                  <span className="ml-auto text-xs text-ink-3">{d.redemptions}{d.maxRedemptions ? `/${d.maxRedemptions}` : ""} used{d.endsAt ? ` · ends ${formatDate(d.endsAt)}` : ""}</span>
                </summary>
                <div className="mt-4"><DiscountForm action={saveDiscount.bind(null, d.id)} d={d} products={products} /></div>
                <div className="mt-3"><ConfirmButton onConfirm={deleteDiscount.bind(null, d.id)} confirmLabel={d.redemptions ? "Deactivate (it has been used)?" : "Delete?"}>Delete</ConfirmButton></div>
              </details>
            );
          })}
          {!codes.length && <p className="text-ink-2">No discounts yet.</p>}
        </div>
        <Panel title="New discount"><DiscountForm action={saveDiscount.bind(null, null)} products={products} /></Panel>
      </div>
    </>
  );
}
