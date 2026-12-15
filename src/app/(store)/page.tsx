import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Check, Star } from "lucide-react";
import { db, schema } from "@/db";
import { getSettings } from "@/lib/settings";
import { listCategories, listCollections, listProducts } from "@/lib/catalog";
import { pricing } from "@/lib/display";
import { ProductCard } from "@/components/product/ProductCard";
import { toCardData } from "@/components/product/cards";
import { HeroStage } from "@/components/home/HeroStage";
import { NewsletterForm } from "@/components/site/NewsletterForm";
import { compactNumber } from "@/lib/text";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [s, { tag }, featured, popular, fresh, cats, bundles, reviews] = await Promise.all([
    getSettings(), pricing(),
    listProducts({ featured: true, perPage: 4 }),
    listProducts({ sort: "popular", perPage: 6 }),
    listProducts({ sort: "newest", perPage: 8 }),
    listCategories(), listCollections({ featuredOnly: true }),
    db.select({ rating: schema.reviews.rating, body: schema.reviews.body, name: schema.users.name, product: schema.products.name, slug: schema.products.slug })
      .from(schema.reviews).innerJoin(schema.users, eq(schema.users.id, schema.reviews.userId)).innerJoin(schema.products, eq(schema.products.id, schema.reviews.productId))
      .where(eq(schema.reviews.hidden, false)).orderBy(desc(schema.reviews.rating), desc(schema.reviews.createdAt)).limit(3),
  ]);
  const stage = (featured.items.length ? featured.items : popular.items).filter((p) => p.hasPreview).slice(0, 4);
  const stageItems = stage.map((p) => ({
    slug: p.slug, name: p.name, tagline: p.tagline, image: p.image, previewUrl: p.previewUrl,
    price: tag(p.priceUsd, p.compareAtUsd, p.priceKesOverride).price,
  }));

  return (
    <>
      {/* Hero */}
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:pt-20">
        <div>
          <h1 className="font-display text-[2.6rem] font-bold leading-[1.02] sm:text-6xl lg:text-[4.2rem]">{s.heroTitle}</h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-2">{s.heroSubtitle}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/products" className="btn btn-primary h-12 px-6 text-base">Browse the catalogue</Link>
            <Link href="/collections" className="btn btn-ghost h-12 px-6 text-base">See bundles</Link>
          </div>
          <ul className="mt-10 grid gap-x-6 gap-y-2.5 text-sm text-ink-2 sm:grid-cols-2">
            {s.trustPoints.map((t) => <li key={t} className="flex items-center gap-2"><Check size={16} className="text-ok" />{t}</li>)}
          </ul>
        </div>
        {stageItems.length > 0 && <HeroStage items={stageItems} />}
      </section>

      {/* Categories */}
      <section className="border-y border-line bg-surface">
        <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-4 scrollbar-none sm:px-6" aria-label="Categories">
          {cats.filter((c) => c.count > 0).map((c) => (
            <Link key={c.id} href={`/categories/${c.slug}`} className="flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium hairline hover:bg-surface-2">
              {c.name}<span className="text-ink-3">{c.count}</span>
            </Link>
          ))}
        </div>
      </section>

      <Shelf title="Selling well this week" href="/products?sort=popular" link="All products">
        {popular.items.map((p, i) => <ProductCard key={p.id} priority={i < 3} p={toCardData(p, tag, p.salesCount > 0 ? `${compactNumber(p.salesCount)} sold` : null)} />)}
      </Shelf>

      {bundles.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-bold sm:text-4xl">Bundles</h2>
              <p className="mt-2 text-ink-2">Everything in a set, for less than buying each one.</p>
            </div>
            <Link href="/collections" className="text-sm font-semibold text-accent hover:underline">All bundles</Link>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {bundles.slice(0, 3).map((b) => {
              const save = b.bundlePriceUsd != null && b.sumUsd > b.bundlePriceUsd ? Math.round((1 - b.bundlePriceUsd / b.sumUsd) * 100) : 0;
              return (
                <Link key={b.id} href={`/collections/${b.slug}`} className="group card overflow-hidden p-5">
                  <div className="relative h-40">
                    {b.images.slice(0, 3).map((src, i) => (
                      <img key={src} src={src} alt="" className="absolute h-32 w-[70%] rounded-xl object-cover object-top shadow-lg transition-transform duration-300 hairline group-hover:-translate-y-1"
                        style={{ left: `${i * 15}%`, top: `${i * 8}px`, zIndex: 3 - i, rotate: `${(i - 1) * 3}deg` }} />
                    ))}
                  </div>
                  <h3 className="mt-3 text-lg font-semibold">{b.name}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-ink-2">{b.description}</p>
                  <p className="mt-3 text-sm">
                    <span className="font-semibold">{b.count} products</span>
                    {b.bundlePriceUsd != null && <> for <span className="font-semibold">{tag(b.bundlePriceUsd).price}</span></>}
                    {save > 0 && <span className="ml-2 rounded-full bg-hot/10 px-2 py-0.5 text-xs font-bold text-hot">save {save}%</span>}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <Shelf title="Just released" href="/products?sort=newest" link="Newest first">
        {fresh.items.slice(0, 6).map((p) => <ProductCard key={p.id} p={toCardData(p, tag, "New")} />)}
      </Shelf>

      {/* How buying works — a real sequence */}
      <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
        <div className="grid gap-10 rounded-[28px] bg-ink p-8 text-bg sm:p-12 lg:grid-cols-[1fr_2fr]">
          <h2 className="font-display text-3xl font-bold sm:text-4xl">From demo to download in about a minute</h2>
          <ol className="grid gap-8 sm:grid-cols-3">
            {[
              ["Try it", "Open the live demo, resize it to phone width, and read the code before you spend anything."],
              ["Pay your way", "Card, PayPal or M-Pesa, in US dollars or Kenyan shillings. No subscription."],
              ["Download", "Your files unlock the moment the payment clears, and every future update is included."],
            ].map(([t, d], i) => (
              <li key={t}>
                <span className="font-display text-5xl font-bold text-[color:var(--accent)] opacity-90">{i + 1}</span>
                <h3 className="mt-3 text-lg font-semibold">{t}</h3>
                <p className="mt-1.5 text-sm leading-relaxed opacity-75">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {reviews.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
          <h2 className="font-display text-3xl font-bold sm:text-4xl">What buyers say</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {reviews.map((r, i) => (
              <figure key={i} className="card p-6">
                <div className="flex gap-0.5 text-[#f5a524]" aria-label={`${r.rating} out of 5`}>{Array.from({ length: r.rating }, (_, k) => <Star key={k} size={15} fill="currentColor" />)}</div>
                <blockquote className="mt-3 leading-relaxed">{r.body}</blockquote>
                <figcaption className="mt-4 text-sm text-ink-2">{r.name} on <Link className="font-medium text-ink hover:underline" href={`/products/${r.slug}`}>{r.product}</Link></figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
        <div className="card grid gap-6 p-8 sm:p-10 md:grid-cols-2 md:items-center">
          <div>
            <h2 className="font-display text-2xl font-bold sm:text-3xl">Hear about new releases first</h2>
            <p className="mt-2 text-ink-2">One short e-mail when something new ships. Unsubscribe in one click.</p>
          </div>
          <NewsletterForm source="home" />
        </div>
      </section>
    </>
  );
}

function Shelf({ title, href, link, children }: { title: string; href: string; link: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 className="font-display text-3xl font-bold sm:text-4xl">{title}</h2>
        <Link href={href} className="shrink-0 text-sm font-semibold text-accent hover:underline">{link}</Link>
      </div>
      <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </section>
  );
}
