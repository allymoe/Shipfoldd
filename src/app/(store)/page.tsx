import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Check, Search, Star } from "lucide-react";
import { db, schema } from "@/db";
import { getSettings } from "@/lib/settings";
import { categoryCovers, listCollections, listProducts } from "@/lib/catalog";
import { pricing } from "@/lib/display";
import { catColor } from "@/lib/ui";
import { ProductCard } from "@/components/product/ProductCard";
import { toCardData } from "@/components/product/cards";
import { HeroStage } from "@/components/home/HeroStage";
import { NewsletterForm } from "@/components/site/NewsletterForm";
import type { Metadata } from "next";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export const dynamic = "force-dynamic";

const POPULAR_SEARCHES: [string, string][] = [
  ["Dashboards", "/products?q=dashboard"], ["React", "/products?tech=React"], ["Landing pages", "/categories/landing-pages"],
  ["Sign-in screens", "/products?q=sign%20in"], ["Free", "/products?price=free"],
];

export default async function HomePage() {
  const [s, { tag }, featured, popular, fresh, cats, bundles, reviews] = await Promise.all([
    getSettings(), pricing(),
    listProducts({ featured: true, perPage: 6 }),
    listProducts({ sort: "popular", perPage: 60 }),
    listProducts({ sort: "newest", perPage: 24 }),
    categoryCovers(), listCollections({ featuredOnly: true }),
    db.select({ rating: schema.reviews.rating, body: schema.reviews.body, name: schema.users.name, product: schema.products.name, slug: schema.products.slug })
      .from(schema.reviews).innerJoin(schema.users, eq(schema.users.id, schema.reviews.userId)).innerJoin(schema.products, eq(schema.products.id, schema.reviews.productId))
      .where(eq(schema.reviews.hidden, false)).orderBy(desc(schema.reviews.rating), desc(schema.reviews.createdAt)).limit(3),
  ]);
  const stage = (featured.items.length ? featured.items : popular.items).filter((p) => p.hasPreview).slice(0, 4);
  const stageItems = stage.map((p) => ({
    slug: p.slug, name: p.name, tagline: p.tagline, image: p.image, previewUrl: p.previewUrl, color: catColor(p.categorySlug),
    price: tag(p.priceUsd, p.compareAtUsd, p.priceKesOverride).price,
  }));
  // popular: best sellers first, but take turns across categories so the shelf shows the range of the store
  const queues = new Map<string, typeof popular.items>();
  for (const p of popular.items) { const k = p.categorySlug ?? ""; if (!queues.has(k)) queues.set(k, []); queues.get(k)!.push(p); }
  const mixed: typeof popular.items = [];
  while (mixed.length < 8 && [...queues.values()].some((q) => q.length)) for (const q of queues.values()) { const p = q.shift(); if (p && mixed.length < 8) mixed.push(p); }
  // each shelf shows different products
  const shown = new Set(mixed.map((p) => p.id));
  const newest = fresh.items.filter((p) => !shown.has(p.id)).slice(0, 8);
  const total = cats.reduce((n, c) => n + c.count, 0);

  return (
    <>
      {/* Hero: the headline, a way in, and a product you can use right now */}
      <section className="mx-auto grid max-w-[1320px] items-start gap-10 px-4 pb-14 pt-10 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14 lg:pt-16">
        <div className="lg:pt-6">
          <h1 className="rise font-display text-[2.6rem] sm:text-[3.6rem] lg:text-[4.1rem]">{s.heroTitle}</h1>
          <p className="rise rise-2 mt-6 max-w-[34rem] text-lg leading-relaxed text-ink-2">{s.heroSubtitle}</p>
          <form action="/products" role="search" className="rise rise-3 mt-8 flex max-w-[34rem] gap-2">
            <label htmlFor="home-q" className="sr-only">What are you building?</label>
            <div className="relative flex-1">
              <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
              <input id="home-q" name="q" placeholder="What are you building?" className="input h-[3.25rem] rounded-xl pl-11 text-base" />
            </div>
            <button className="btn btn-primary btn-lg">Find</button>
          </form>
          <div className="rise rise-3 mt-3 flex max-w-[34rem] flex-wrap items-center gap-1.5 text-sm">
            <span className="mr-1 text-ink-3">Popular:</span>
            {POPULAR_SEARCHES.map(([l, h]) => <Link key={l} href={h} className="chip h-8 px-3">{l}</Link>)}
          </div>
          <ul className="rise rise-4 mt-9 grid max-w-[34rem] gap-x-6 gap-y-2.5 text-sm text-ink-2 sm:grid-cols-2">
            {s.trustPoints.map((t) => <li key={t} className="flex items-center gap-2"><Check size={16} className="shrink-0 text-accent" />{t}</li>)}
          </ul>
        </div>
        {stageItems.length > 0 && <div className="rise rise-2 min-w-0"><HeroStage items={stageItems} /></div>}
      </section>

      {/* Categories: colour-coded, each with a real cover */}
      <section className="mx-auto max-w-[1320px] px-4 pt-8 sm:px-6" aria-labelledby="cats-h">
        <ShelfHead id="cats-h" title="Shop by category" href="/products" link={`All ${total} products`} />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
          {cats.map((c) => (
            <li key={c.slug}>
              <Link href={`/categories/${c.slug}`} className="group block overflow-hidden rounded-[14px] bg-surface hairline transition-shadow hover:shadow-[var(--shadow-lift)]"
                style={{ ["--cat" as string]: catColor(c.slug) }}>
                <div className="h-1 bg-[var(--cat)]" />
                <div className="aspect-[16/9] overflow-hidden bg-surface-2">
                  {c.image && <img src={c.image} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.04]" />}
                </div>
                <div className="flex items-baseline justify-between gap-2 px-3.5 py-3">
                  <span className="text-[0.95rem] font-semibold leading-snug">{c.name}</span>
                  <span className="shrink-0 text-sm tabular-nums text-ink-3">{c.count}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <Shelf title="Popular right now" href="/products?sort=popular" link="See all popular">
        {mixed.map((p, i) => <ProductCard key={p.id} priority={i < 4} p={toCardData(p, tag)} />)}
      </Shelf>

      {bundles.length > 0 && (
        <section className="mx-auto max-w-[1320px] px-4 pt-20 sm:px-6" aria-labelledby="bundles-h">
          <ShelfHead id="bundles-h" title="Bundles" sub="Products that work together, for less than buying each one." href="/collections" link="All bundles" />
          <div className="grid gap-4 md:grid-cols-3">
            {bundles.slice(0, 3).map((b) => {
              const save = b.bundlePriceUsd != null && b.sumUsd > b.bundlePriceUsd ? Math.round((1 - b.bundlePriceUsd / b.sumUsd) * 100) : 0;
              return (
                <Link key={b.id} href={`/collections/${b.slug}`} className="group panel flex flex-col overflow-hidden transition-shadow hover:shadow-[var(--shadow-lift)]">
                  <div className="relative h-44 overflow-hidden bg-surface-2">
                    {b.images.slice(0, 3).map((src, i) => (
                      <img key={src} src={src} alt="" loading="lazy" className="absolute h-[78%] w-[62%] rounded-lg object-cover object-top shadow-md ring-1 ring-black/5 transition-transform duration-300 group-hover:-translate-y-1"
                        style={{ left: `${6 + i * 16}%`, top: `${14 + i * 6}%`, zIndex: 3 - i }} />
                    ))}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-lg font-semibold">{b.name}</h3>
                    <p className="mt-1 line-clamp-2 text-sm text-ink-2">{b.description}</p>
                    <p className="mt-auto flex items-center gap-2 pt-4 text-sm">
                      <span>{b.count} products</span>
                      {b.bundlePriceUsd != null && <span className="font-semibold">{tag(b.bundlePriceUsd).price}</span>}
                      {save > 0 && <span className="rounded-md bg-hot/10 px-1.5 py-0.5 text-xs font-bold text-hot">Save {save}%</span>}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {newest.length > 0 && (
        <Shelf title="New this month" href="/products?sort=newest" link="See all new">
          {newest.map((p) => <ProductCard key={p.id} p={toCardData(p, tag, "New")} />)}
        </Shelf>
      )}

      {/* How buying works — a real sequence, so it's numbered */}
      <section className="mx-auto max-w-[1320px] px-4 pt-24 sm:px-6" aria-labelledby="how-h">
        <div className="overflow-hidden rounded-[20px] bg-[#14172e] text-white dark:bg-[#090b18] dark:ring-1 dark:ring-white/10">
          <div className="kikoi h-1" aria-hidden="true" />
          <div className="grid gap-10 p-8 sm:p-12 lg:grid-cols-[1fr_2fr]">
            <h2 id="how-h" className="font-display text-[1.9rem] sm:text-[2.4rem]">From demo to download in a minute</h2>
            <ol className="grid gap-8 sm:grid-cols-3">
              {[
                ["Try it", "Use the live demo, switch it to phone width and read the code before you spend anything."],
                ["Pay your way", "Card, PayPal or M-Pesa, in US dollars or Kenyan shillings. One payment, no subscription."],
                ["Download", "Your files unlock as soon as the payment clears. Every future update is included."],
              ].map(([t, d], i) => (
                <li key={t} className="border-t border-white/15 pt-5">
                  <span className="font-display text-sm text-white/60">Step {i + 1}</span>
                  <h3 className="mt-2 text-lg font-semibold">{t}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/70">{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {reviews.length > 0 && (
        <section className="mx-auto max-w-[1320px] px-4 pt-20 sm:px-6" aria-labelledby="rev-h">
          <h2 id="rev-h" className="font-display text-[1.75rem] sm:text-[2.1rem]">What buyers say</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {reviews.map((r, i) => (
              <figure key={i} className="panel p-6">
                <div className="flex gap-0.5 text-saffron" aria-label={`${r.rating} out of 5`}>{Array.from({ length: r.rating }, (_, k) => <Star key={k} size={15} fill="currentColor" />)}</div>
                <blockquote className="mt-3 leading-relaxed">{r.body}</blockquote>
                <figcaption className="mt-4 text-sm text-ink-2">{r.name} on <Link className="font-medium text-ink underline underline-offset-4" href={`/products/${r.slug}`}>{r.product}</Link></figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-[1320px] px-4 pt-20 sm:px-6">
        <div className="panel grid gap-6 p-8 sm:p-10 md:grid-cols-2 md:items-center">
          <div>
            <h2 className="font-display text-[1.6rem] sm:text-[1.9rem]">Hear about new releases first</h2>
            <p className="mt-2 text-ink-2">One short e-mail when something new ships. Unsubscribe in one click.</p>
          </div>
          <NewsletterForm source="home" />
        </div>
      </section>
    </>
  );
}

function ShelfHead({ id, title, sub, href, link }: { id?: string; title: string; sub?: string; href: string; link: string }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <h2 id={id} className="font-display text-[1.75rem] sm:text-[2.1rem]">{title}</h2>
        {sub && <p className="mt-2 text-ink-2">{sub}</p>}
      </div>
      <Link href={href} className="shrink-0 text-sm font-semibold text-ink underline decoration-line-2 underline-offset-4 hover:decoration-ink">{link}</Link>
    </div>
  );
}

function Shelf({ title, href, link, children }: { title: string; href: string; link: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-[1320px] px-4 pt-20 sm:px-6">
      <ShelfHead title={title} href={href} link={link} />
      <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{children}</div>
    </section>
  );
}
