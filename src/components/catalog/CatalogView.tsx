import Link from "next/link";
import { Check, SlidersHorizontal, X } from "lucide-react";
import { listProducts, listCategories, allTech, type CatalogFilters } from "@/lib/catalog";
import { pricing } from "@/lib/display";
import { catColor } from "@/lib/ui";
import { ProductCard } from "@/components/product/ProductCard";
import { toCardData } from "@/components/product/cards";
import { SortSelect } from "./SortSelect";
import { PopularPicks } from "@/components/product/PopularPicks";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export function filtersFrom(sp: SP, fixed: Partial<CatalogFilters> = {}): CatalogFilters {
  return {
    q: one(sp.q), type: one(sp.type), availability: one(sp.availability) as CatalogFilters["availability"], category: one(sp.category), tech: one(sp.tech),
    price: one(sp.price) as CatalogFilters["price"], sort: one(sp.sort) as CatalogFilters["sort"],
    page: Number(one(sp.page) ?? 1) || 1, ...fixed,
  };
}

const TYPES: [string, string][] = [["", "Everything"], ["template", "Templates"], ["component", "Components"], ["app", "Apps"]];
const PRICES: [string, string][] = [["", "Any price"], ["free", "Free"], ["under25", "Under $25"], ["25to75", "$25–75"], ["over75", "Over $75"]];

export async function CatalogView({ basePath, filters, title, intro, accent }: { basePath: string; filters: CatalogFilters; title: string; intro?: string; accent?: string }) {
  const [{ items, total, page, pages }, cats, techs, { tag }] = await Promise.all([listProducts(filters), listCategories(), allTech(), pricing()]);
  const onCategoryPage = basePath.startsWith("/categories");
  const href = (patch: Partial<Record<keyof CatalogFilters, string | number | undefined>>) => {
    const merged: Record<string, string> = {};
    for (const k of ["q", "type", "category", "tech", "price", "sort", "availability"] as const) {
      const v = k in patch ? patch[k] : filters[k];
      if (v !== undefined && v !== "" && !(onCategoryPage && k === "category")) merged[k] = String(v);
    }
    if (patch.page && Number(patch.page) > 1) merged.page = String(patch.page);
    const qs = new URLSearchParams(merged).toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const chosenTech = (filters.tech ?? "").split(",").filter(Boolean);
  const toggleTech = (t: string) => {
    const next = chosenTech.includes(t) ? chosenTech.filter((x) => x !== t) : [...chosenTech, t];
    return href({ tech: next.join(",") || undefined, page: 1 });
  };

  // what's applied, each removable on its own
  const active: { label: string; href: string }[] = [];
  if (filters.q) active.push({ label: `“${filters.q}”`, href: href({ q: undefined, page: 1 }) });
  if (filters.type) active.push({ label: TYPES.find(([v]) => v === filters.type)?.[1] ?? filters.type, href: href({ type: undefined, page: 1 }) });
  if (filters.category && !onCategoryPage) active.push({ label: cats.find((c) => c.slug === filters.category)?.name ?? filters.category, href: href({ category: undefined, page: 1 }) });
  if (filters.price) active.push({ label: PRICES.find(([v]) => v === filters.price)?.[1] ?? filters.price, href: href({ price: undefined, page: 1 }) });
  for (const t of chosenTech) active.push({ label: t, href: toggleTech(t) });
  if (filters.availability === "now") active.push({ label: "Available now", href: href({ availability: undefined, page: 1 }) });

  const facets = (
    <div className="space-y-7">
      <Facet title="Type">
        {TYPES.map(([v, l]) => <FacetLink key={l} href={href({ type: v || undefined, page: 1 })} on={(filters.type ?? "") === v}>{l}</FacetLink>)}
      </Facet>
      {!onCategoryPage && (
        <Facet title="Category">
          <FacetLink href={href({ category: undefined, page: 1 })} on={!filters.category}>All categories</FacetLink>
          {cats.filter((c) => c.count > 0).map((c) => (
            <FacetLink key={c.id} href={href({ category: c.slug, page: 1 })} on={filters.category === c.slug} color={catColor(c.slug)} count={c.count}>{c.name}</FacetLink>
          ))}
        </Facet>
      )}
      <Facet title="Price">
        {PRICES.map(([v, l]) => <FacetLink key={l} href={href({ price: v || undefined, page: 1 })} on={(filters.price ?? "") === v}>{l}</FacetLink>)}
      </Facet>
      {techs.length > 0 && (
        <Facet title="Built with" note="Pick several to narrow down">
          <div className="flex flex-wrap gap-1.5">
            {techs.map((t) => (
              <Link key={t} href={toggleTech(t)} aria-current={chosenTech.includes(t) ? "true" : undefined} className="chip h-8 px-3">
                {chosenTech.includes(t) && <><Check size={13} aria-hidden="true" /><span className="sr-only">Selected: </span></>}{t}
              </Link>
            ))}
          </div>
        </Facet>
      )}
      <Facet title="Availability">
        <FacetLink href={href({ availability: filters.availability === "now" ? undefined : "now", page: 1 })} on={filters.availability === "now"}>Available now</FacetLink>
      </Facet>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1320px] px-4 pb-10 pt-8 sm:px-6 lg:pt-12">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          {accent && <span className="mb-4 block h-1.5 w-14 rounded-full" style={{ background: accent }} />}
          <h1 className="font-display text-[2.3rem] sm:text-[3rem]">{title}</h1>
          {intro && <p className="mt-3 text-lg text-ink-2">{intro}</p>}
        </div>
        <form action={basePath} className="flex w-full gap-2 lg:max-w-md" role="search">
          {(["type", "category", "tech", "price", "sort", "availability"] as const).map((k) => filters[k] && !(onCategoryPage && k === "category") ? <input key={k} type="hidden" name={k} value={String(filters[k])} /> : null)}
          <label htmlFor="catalog-q" className="sr-only">Search</label>
          <input id="catalog-q" name="q" defaultValue={filters.q} placeholder="Search by name, use case or technology" className="input h-12 flex-1" />
          <button className="btn btn-ink h-12">Search</button>
        </form>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-10">
        <aside aria-label="Filters" className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto pb-6 pr-2">{facets}</div>
        </aside>

        <div className="min-w-0">
          <details className="group mb-4 lg:hidden">
            <summary className="btn btn-ghost w-full cursor-pointer list-none [&::-webkit-details-marker]:hidden">
              <SlidersHorizontal size={16} /> Filters{active.length ? ` (${active.length})` : ""}
            </summary>
            <div className="panel mt-2 p-5">{facets}</div>
          </details>

          <h2 className="sr-only">Results</h2>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <p className="text-sm text-ink-2" aria-live="polite">{total} {total === 1 ? "product" : "products"}{filters.q ? ` for “${filters.q}”` : ""}</p>
            <SortSelect value={filters.sort ?? "popular"} />
          </div>
          {active.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-4" aria-label="Active filters">
              {active.map((a) => (
                <Link key={a.label} href={a.href} className="chip is-on h-8 gap-1.5 pl-3 pr-2" aria-label={`Remove filter ${a.label}`}>{a.label}<X size={13} /></Link>
              ))}
              <Link href={basePath} className="ml-1 text-sm font-medium text-ink-2 underline underline-offset-4 hover:text-ink">Clear all</Link>
            </div>
          )}

          {items.length ? (
            <div className="mt-6 grid gap-x-5 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((p, i) => <ProductCard key={p.id} p={toCardData(p, tag)} priority={i < 3} />)}
            </div>
          ) : (
            <div className="mt-8 rounded-[20px] border border-dashed border-line-2 p-12 text-center">
              <p className="text-lg font-semibold">Nothing matches those filters</p>
              <p className="mt-1 text-ink-2">Remove a filter or search for something broader.</p>
              <Link href={basePath} className="btn btn-ghost mt-5">Clear filters</Link>
            </div>
          )}
          {!items.length && <PopularPicks title="Or start with something popular" limit={3} />}

          {pages > 1 && <Pager page={page} pages={pages} href={(n) => href({ page: n })} />}
        </div>
      </div>
    </div>
  );
}

function Facet({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{title}</legend>
      {note && <p className="-mt-1 mb-2 text-xs text-ink-3">{note}</p>}
      <div className="space-y-0.5">{children}</div>
    </fieldset>
  );
}

function FacetLink({ href, on, color, count, children }: { href: string; on: boolean; color?: string; count?: number; children: React.ReactNode }) {
  return (
    <Link href={href} aria-current={on ? "true" : undefined}
      className={`flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[0.9375rem] transition-colors ${on ? "bg-surface font-semibold text-ink hairline" : "text-ink-2 hover:bg-surface hover:text-ink"}`}>
      {color && <span className="cat-bar w-2.5" style={{ ["--cat" as string]: color }} />}
      <span className="flex-1">{children}</span>
      {count !== undefined && <span className="text-xs tabular-nums text-ink-3">{count}</span>}
    </Link>
  );
}

function Pager({ page, pages, href }: { page: number; pages: number; href: (n: number) => string }) {
  const nums = [...new Set([1, page - 1, page, page + 1, pages].filter((n) => n >= 1 && n <= pages))].sort((a, b) => a - b);
  return (
    <nav className="mt-14 flex flex-wrap items-center justify-center gap-1.5" aria-label="Pagination">
      {page > 1 && <Link className="btn btn-ghost btn-sm" href={href(page - 1)}>Previous</Link>}
      {nums.map((n, i) => (
        <span key={n} className="contents">
          {i > 0 && n - nums[i - 1] > 1 && <span className="px-1 text-ink-3" aria-hidden="true">…</span>}
          <Link href={href(n)} aria-label={`Page ${n}`} aria-current={n === page ? "page" : undefined}
            className={`grid h-9 min-w-9 place-items-center rounded-lg px-2 text-sm font-medium tabular-nums ${n === page ? "bg-ink text-bg" : "hairline hover:bg-surface"}`}>{n}</Link>
        </span>
      ))}
      {page < pages && <Link className="btn btn-ghost btn-sm" href={href(page + 1)}>Next</Link>}
      <span className="w-full pt-2 text-center text-sm text-ink-3">Page {page} of {pages}</span>
    </nav>
  );
}
