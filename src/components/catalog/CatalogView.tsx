import Link from "next/link";
import { listProducts, listCategories, allTech, type CatalogFilters } from "@/lib/catalog";
import { pricing } from "@/lib/display";
import { ProductCard } from "@/components/product/ProductCard";
import { toCardData } from "@/components/product/cards";
import { SortSelect } from "./SortSelect";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export function filtersFrom(sp: SP, fixed: Partial<CatalogFilters> = {}): CatalogFilters {
  return {
    q: one(sp.q), type: one(sp.type), availability: one(sp.availability) as CatalogFilters["availability"], category: one(sp.category), tech: one(sp.tech),
    price: one(sp.price) as CatalogFilters["price"], sort: one(sp.sort) as CatalogFilters["sort"],
    page: Number(one(sp.page) ?? 1) || 1, ...fixed,
  };
}

export async function CatalogView({ basePath, filters, title, intro }: { basePath: string; filters: CatalogFilters; title: string; intro?: string }) {
  const [{ items, total, page, pages }, cats, techs, { tag }] = await Promise.all([listProducts(filters), listCategories(), allTech(), pricing()]);
  const href = (patch: Partial<Record<keyof CatalogFilters, string | number | undefined>>) => {
    const merged: Record<string, string> = {};
    for (const k of ["q", "type", "category", "tech", "price", "sort", "availability"] as const) {
      const v = k in patch ? patch[k] : filters[k];
      if (v !== undefined && v !== "" && !(basePath.startsWith("/categories") && k === "category")) merged[k] = String(v);
    }
    if (patch.page && Number(patch.page) > 1) merged.page = String(patch.page);
    const qs = new URLSearchParams(merged).toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const chip = (active: boolean) => `whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${active ? "bg-ink text-bg" : "text-ink-2 hairline hover:bg-surface"}`;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-10 sm:px-6">
      <div className="max-w-2xl">
        <h1 className="font-display text-4xl font-bold sm:text-5xl">{title}</h1>
        {intro && <p className="mt-3 text-lg text-ink-2">{intro}</p>}
      </div>

      <form action={basePath} className="mt-8 flex flex-col gap-3 sm:flex-row" role="search">
        {(["type", "category", "tech", "price", "sort", "availability"] as const).map((k) => filters[k] && !(basePath.startsWith("/categories") && k === "category") ? <input key={k} type="hidden" name={k} value={String(filters[k])} /> : null)}
        <label htmlFor="catalog-q" className="sr-only">Search</label>
        <input id="catalog-q" name="q" defaultValue={filters.q} placeholder="Search by name, use case or technology" className="input h-12 flex-1" />
        <button className="btn btn-ink h-12">Search</button>
      </form>

      <div className="mt-6 flex flex-col gap-3">
        <div className="flex flex-wrap gap-2" aria-label="Product type">
          {[["", "Everything"], ["template", "Templates"], ["component", "Components"], ["app", "Apps"]].map(([v, l]) => (
            <Link key={l} href={href({ type: v || undefined, page: 1 })} className={chip((filters.type ?? "") === v)}>{l}</Link>
          ))}
          <span className="mx-1 hidden w-px bg-line sm:block" />
          {[["", "Any price"], ["free", "Free"], ["under25", "Under $25"], ["25to75", "$25–75"], ["over75", "Over $75"]].map(([v, l]) => (
            <Link key={l} href={href({ price: v || undefined, page: 1 })} className={chip((filters.price ?? "") === v)}>{l}</Link>
          ))}
          <span className="mx-1 hidden w-px bg-line sm:block" />
          <Link href={href({ availability: filters.availability === "now" ? undefined : "now", page: 1 })} className={chip(filters.availability === "now")}>Available now</Link>
        </div>
        {!basePath.startsWith("/categories") && (
          <div className="flex gap-2 overflow-x-auto scrollbar-none" aria-label="Category">
            <Link href={href({ category: undefined, page: 1 })} className={chip(!filters.category)}>All categories</Link>
            {cats.filter((c) => c.count > 0).map((c) => <Link key={c.id} href={href({ category: c.slug, page: 1 })} className={`shrink-0 ${chip(filters.category === c.slug)}`}>{c.name}</Link>)}
          </div>
        )}
        {techs.length > 0 && (
          <div className="flex gap-2 overflow-x-auto scrollbar-none" aria-label="Technology">
            <Link href={href({ tech: undefined, page: 1 })} className={chip(!filters.tech)}>Any tech</Link>
            {techs.map((t) => <Link key={t} href={href({ tech: t, page: 1 })} className={`shrink-0 ${chip(filters.tech === t)}`}>{t}</Link>)}
          </div>
        )}
      </div>

      <div className="mt-8 flex items-center justify-between gap-4 border-t border-line pt-5">
        <p className="text-sm text-ink-2" aria-live="polite">{total} {total === 1 ? "product" : "products"}{filters.q ? ` for “${filters.q}”` : ""}</p>
        <SortSelect value={filters.sort ?? "popular"} />
      </div>

      {items.length ? (
        <div className="mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p, i) => <ProductCard key={p.id} p={toCardData(p, tag)} priority={i < 3} />)}
        </div>
      ) : (
        <div className="mt-10 rounded-2xl border border-dashed border-line p-12 text-center">
          <p className="text-lg font-semibold">Nothing matches those filters</p>
          <p className="mt-1 text-ink-2">Try a broader search or remove a filter.</p>
          <Link href={basePath} className="btn btn-ghost mt-5">Clear filters</Link>
        </div>
      )}

      {pages > 1 && (
        <nav className="mt-12 flex items-center justify-center gap-2" aria-label="Pagination">
          {page > 1 && <Link className="btn btn-ghost btn-sm" href={href({ page: page - 1 })}>Previous</Link>}
          <span className="px-3 text-sm text-ink-2">Page {page} of {pages}</span>
          {page < pages && <Link className="btn btn-ghost btn-sm" href={href({ page: page + 1 })}>Next</Link>}
        </nav>
      )}
    </div>
  );
}
