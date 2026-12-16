import { listProducts } from "@/lib/catalog";
import { pricing } from "@/lib/display";
import { ProductCard } from "./ProductCard";
import { toCardData } from "./cards";

/** A short row of popular products, for places that would otherwise be a dead end. */
export async function PopularPicks({ title = "Popular right now", limit = 4 }: { title?: string; limit?: number }) {
  const [{ items }, { tag }] = await Promise.all([listProducts({ sort: "popular", perPage: 24 }), pricing()]);
  // one per category, so the row shows the range of the store
  const seen = new Set<string>(); const picks = items.filter((p) => { const k = p.categorySlug ?? p.id; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, limit);
  if (!picks.length) return null;
  return (
    <section className="mt-14" aria-labelledby="picks-h">
      <h2 id="picks-h" className="mb-5 font-display text-[1.4rem]">{title}</h2>
      <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">{picks.map((p) => <ProductCard key={p.id} p={toCardData(p, tag)} />)}</div>
    </section>
  );
}
