import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { after } from "next/server";
import { and, eq } from "drizzle-orm";
import { highlight } from "sugar-high";
import { Star, Check, Package, Monitor } from "lucide-react";
import { db, schema } from "@/db";
import { getProductBySlug, listProducts, recordView } from "@/lib/catalog";
import { getCurrentUser } from "@/lib/auth";
import { findCartId } from "@/lib/cart";
import { hasEntitlement } from "@/lib/downloads";
import { getSettings } from "@/lib/settings";
import { pricing } from "@/lib/display";
import { renderMarkdown } from "@/lib/markdown";
import { formatDate, formatBytes, TYPE_LABEL, compactNumber } from "@/lib/text";
import { PreviewStudio } from "@/components/product/PreviewStudio";
import { BuyBox } from "@/components/product/BuyBox";
import { ProductCard } from "@/components/product/ProductCard";
import { toCardData } from "@/components/product/cards";
import { InquiryForm } from "@/components/product/InquiryForm";
import { ReviewForm } from "@/components/product/ReviewForm";
import { JsonLd } from "@/components/site/JsonLd";
import { RecentlyViewed } from "@/components/product/RecentlyViewed";
import { catColor } from "@/lib/ui";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  if (!p) return { title: "Not found" };
  const title = p.metaTitle || `${p.name} — ${p.tagline}`;
  const description = p.metaDescription || p.tagline || p.description.slice(0, 155);
  const image = p.images[0]?.url;
  return {
    title, description, alternates: { canonical: `/products/${p.slug}` },
    openGraph: { title, description, type: "website", url: `/products/${p.slug}`, images: image ? [{ url: image, width: 1440, height: 900, alt: p.name }] : undefined },
    twitter: { card: "summary_large_image", title, description, images: image ? [image] : undefined },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) notFound();
  const [user, s, { tag, currency, rate }, cartId] = await Promise.all([getCurrentUser(), getSettings(), pricing(), findCartId()]);
  const [owned, inCart, fav, related] = await Promise.all([
    user ? hasEntitlement(user.id, p.id) : false,
    cartId ? db.query.cartItems.findFirst({ where: and(eq(schema.cartItems.cartId, cartId), eq(schema.cartItems.productId, p.id)) }).then(Boolean) : false,
    user ? db.query.favorites.findFirst({ where: and(eq(schema.favorites.userId, user.id), eq(schema.favorites.productId, p.id)) }).then(Boolean) : false,
    listProducts({ category: p.category?.slug, excludeId: p.id, perPage: 4 }),
  ]);

  const ua = (await headers()).get("user-agent") ?? "";
  if (!/bot|crawl|spider|preview|headless/i.test(ua)) after(() => recordView(p.id).catch(() => {}));

  const priceTag = tag(p.priceUsd, p.compareAtUsd, p.priceKesOverride);
  const latest = p.versions[0];
  const bundle = p.collections.find((c) => c.bundlePriceUsd != null);
  const base = process.env.APP_URL ?? "http://localhost:3000";
  const samples = p.samples.map((x) => ({ filename: x.filename, html: highlight(x.code) }));
  const reviewed = user ? p.reviews.length > 0 && (await db.query.reviews.findFirst({ where: and(eq(schema.reviews.productId, p.id), eq(schema.reviews.userId, user.id)) })) : null;

  const specs: [string, React.ReactNode][] = [
    ["Type", TYPE_LABEL[p.type]],
    ["Category", p.category ? <Link className="hover:underline" href={`/categories/${p.category.slug}`}>{p.category.name}</Link> : "—"],
    ["Built with", p.techStack.join(", ") || "—"],
    ["Dependencies", p.dependencies === 0 ? "None" : `${p.dependencies} from npm`],
    ...(p.codeSizeKb ? [["Code size", `${p.codeSizeKb} KB`] as [string, string]] : []),
    ["Version", latest ? `${latest.version}${latest.sizeBytes ? ` · ${formatBytes(latest.sizeBytes)} ZIP` : ""}` : "—"],
    ["Updated", formatDate(latest?.createdAt ?? p.updatedAt)],
    ["Licence", <Link key="l" className="hover:underline" href="/license">Unlimited personal & client projects</Link>],
    ["Updates", "Free, forever"],
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product", name: p.name, description: p.tagline || p.description.slice(0, 300), sku: p.slug,
        url: `${base}/products/${p.slug}`, image: p.images.map((i) => new URL(i.url, base).toString()),
        category: TYPE_LABEL[p.type], brand: { "@type": "Brand", name: s.siteName },
        ...(p.ratingCount > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.ratingAvg.toFixed(1), reviewCount: p.ratingCount } } : {}),
        offers: {
          "@type": "Offer", url: `${base}/products/${p.slug}`, price: (p.priceUsd / 100).toFixed(2), priceCurrency: "USD",
          availability: p.available ? "https://schema.org/InStock" : "https://schema.org/PreOrder",
          ...(p.compareAtUsd && p.compareAtUsd > p.priceUsd ? { priceSpecification: { "@type": "UnitPriceSpecification", priceType: "https://schema.org/StrikethroughPrice", price: (p.compareAtUsd / 100).toFixed(2), priceCurrency: "USD" } } : {}),
        },
      },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: s.siteName, item: `${base}/` },
        { "@type": "ListItem", position: 2, name: p.category?.name ?? "Products", item: p.category ? `${base}/categories/${p.category.slug}` : `${base}/products` },
        { "@type": "ListItem", position: 3, name: p.name, item: `${base}/products/${p.slug}` },
      ] },
      ...(p.video ? [{ "@type": "VideoObject", name: `${p.name} demo`, description: p.tagline, thumbnailUrl: p.poster ?? p.images[0]?.url, contentUrl: new URL(p.video, base).toString(), uploadDate: (p.publishedAt ?? p.createdAt).toISOString() }] : []),
    ],
  };

  return (
    <div className="mx-auto max-w-[1320px] px-4 pb-10 pt-6 sm:px-6">
      <JsonLd data={jsonLd} />
      <nav aria-label="Breadcrumb" className="mb-5 text-sm text-ink-3">
        <Link href="/products" className="hover:text-ink">Products</Link>
        {p.category && <> <span aria-hidden="true">/</span> <Link href={`/categories/${p.category.slug}`} className="hover:text-ink">{p.category.name}</Link></>}
        <span aria-hidden="true"> / </span><span className="text-ink-2">{p.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          <PreviewStudio name={p.name} slug={p.slug} previewUrl={p.previewUrl} video={p.video} poster={p.poster} samples={samples}
            images={p.images.map((i) => ({ url: i.url, alt: i.alt }))} />
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <p className="flex items-center gap-2 text-sm font-medium text-ink-2">
            <span className="cat-bar" style={{ ["--cat" as string]: catColor(p.category?.slug) }} />
            {p.category ? <Link href={`/categories/${p.category.slug}`} className="hover:text-ink hover:underline">{p.category.name}</Link> : TYPE_LABEL[p.type]}
          </p>
          <h1 className="mt-2 font-display text-[2.2rem] sm:text-[2.6rem]">{p.name}</h1>
          <p className="mt-2 text-lg text-ink-2">{p.tagline}</p>
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-3">
            {p.ratingCount > 0 && <a href="#reviews" className="flex items-center gap-1 text-ink hover:underline"><Star size={14} className="fill-saffron text-saffron" />{p.ratingAvg.toFixed(1)} <span className="text-ink-3">({p.ratingCount} {p.ratingCount === 1 ? "review" : "reviews"})</span></a>}
            {p.salesCount >= 5 && <span>{compactNumber(p.salesCount)} sold</span>}
            <span>Updated {formatDate(latest?.createdAt ?? p.updatedAt)}</span>
          </p>
          <ul className="mt-5 space-y-2 text-sm">
            <li className="flex items-center gap-2"><Monitor size={16} className="text-ink-3" />{p.techStack.slice(0, 3).join(" + ") || "Plain HTML, CSS & JS"}</li>
            <li className="flex items-center gap-2"><Package size={16} className="text-ink-3" />Full source, docs and a ready dev setup</li>
            <li className="flex items-center gap-2"><Check size={16} className="text-accent" />Use in unlimited client projects</li>
          </ul>
          <div className="mt-6 border-t border-line pt-6">
            <BuyBox id={p.id} available={p.available} tag={priceTag} owned={owned} inCart={inCart} favorite={fav} signedIn={Boolean(user)} refundDays={s.refundDays}
              kesNote={currency === "KES" ? `Converted at KES ${rate} per US dollar.` : null} />
          </div>
          {p.previewUrl && <Link href={`/preview/${p.slug}`} target="_blank" className="mt-4 block text-center text-sm font-semibold text-ink underline decoration-line-2 underline-offset-4 hover:decoration-ink">Open the full-screen demo</Link>}
          {bundle && (
            <Link href={`/collections/${bundle.slug}`} className="mt-5 block rounded-xl bg-saffron-soft p-4 text-sm hover:brightness-[.97]">
              <span className="font-semibold text-ink">Part of the {bundle.name} bundle</span>
              <span className="mt-0.5 block text-ink-2">Get every product in it for {tag(bundle.bundlePriceUsd!).price}.</span>
            </Link>
          )}
          <p className="mt-5 text-xs text-ink-3">Pay by card, PayPal or M-Pesa. Taxes may be added at checkout depending on your country.</p>
        </aside>
      </div>

      <nav aria-label="On this page" className="sticky top-[67px] z-30 -mx-4 mt-14 border-b border-line bg-bg/90 px-4 backdrop-blur-md sm:-mx-6 sm:px-6">
        <ul className="flex gap-1 overflow-x-auto py-2 text-sm font-medium scrollbar-none">
          {[["overview", "Overview"], p.whatsIncluded.length ? ["included", "What's included"] : null, p.installation ? ["install", "Installation"] : null,
            p.documentation ? ["docs", "Documentation"] : null, ["reviews", `Reviews${p.ratingCount ? ` (${p.ratingCount})` : ""}`], ["details", "Details"], ["ask", "Ask a question"]]
            .filter(Boolean).map((x) => { const [id, l] = x as string[]; return <li key={id}><a href={`#${id}`} className="block whitespace-nowrap rounded-lg px-3 py-1.5 text-ink-2 hover:bg-surface hover:text-ink">{l}</a></li>; })}
        </ul>
      </nav>

      <div className="mt-10 grid gap-14 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-14">
          <section id="overview" className="scroll-mt-32">
            <h2 className="font-display text-[1.5rem]">What it does</h2>
            <div className="prose-sf mt-3" dangerouslySetInnerHTML={{ __html: renderMarkdown(p.description) }} />
            {p.features.length > 0 && (
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {p.features.map((f) => <li key={f} className="flex gap-2.5 rounded-xl bg-surface p-3.5 text-sm hairline"><Check size={17} className="mt-0.5 shrink-0 text-accent" />{f}</li>)}
              </ul>
            )}
          </section>

          {p.whatsIncluded.length > 0 && (
            <section id="included" className="scroll-mt-32">
              <h2 className="font-display text-[1.5rem]">What&apos;s in the ZIP</h2>
              <ul className="mt-4 space-y-2">{p.whatsIncluded.map((w) => <li key={w} className="flex gap-2.5"><Package size={17} className="mt-0.5 shrink-0 text-ink-3" /><span className="prose-sf" dangerouslySetInnerHTML={{ __html: renderMarkdown(w).replace(/^<p>|<\/p>$/g, "") }} /></li>)}</ul>
            </section>
          )}

          {p.installation && (
            <section id="install" className="scroll-mt-32">
              <h2 className="font-display text-[1.5rem]">Installation</h2>
              <div className="prose-sf mt-3" dangerouslySetInnerHTML={{ __html: renderMarkdown(p.installation) }} />
            </section>
          )}

          {p.documentation && (
            <section id="docs" className="scroll-mt-32">
              <h2 className="font-display text-[1.5rem]">Documentation</h2>
              <div className="prose-sf mt-3" dangerouslySetInnerHTML={{ __html: renderMarkdown(p.documentation) }} />
            </section>
          )}

          <section id="reviews" className="scroll-mt-32">
            <h2 className="font-display text-[1.5rem]">Reviews</h2>
            {owned && !reviewed && <div className="mt-4"><ReviewForm productId={p.id} /></div>}
            {p.reviews.length ? (
              <ul className="mt-4 space-y-4">
                {p.reviews.map((r) => (
                  <li key={r.id} className="card p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex gap-0.5 text-saffron" aria-label={`${r.rating} out of 5`}>{Array.from({ length: 5 }, (_, k) => <Star key={k} size={14} fill={k < r.rating ? "currentColor" : "none"} />)}</span>
                      <span className="text-xs text-ink-3">{formatDate(r.createdAt)}</span>
                    </div>
                    {r.body && <p className="mt-2 leading-relaxed">{r.body}</p>}
                    <p className="mt-2 text-sm text-ink-2">{r.name}</p>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 text-ink-2">No reviews yet. Customers who buy {p.name} can leave one from this page.</p>}
          </section>
        </div>

        <aside className="space-y-10">
          <section id="details" className="scroll-mt-32">
            <h2 className="text-lg font-semibold">Details</h2>
            <dl className="mt-3 divide-y divide-line rounded-[14px] bg-surface hairline">
              {specs.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-4 py-3 text-sm"><dt className="text-ink-2">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
              ))}
            </dl>
          </section>
          {p.versions.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold">Changelog</h2>
              <ol className="mt-3 space-y-3 border-l border-line pl-4">
                {p.versions.slice(0, 5).map((v) => (
                  <li key={v.id}><p className="text-sm font-semibold">{v.version} <span className="font-normal text-ink-3">· {formatDate(v.createdAt)}</span></p>{v.notes && <p className="text-sm text-ink-2">{v.notes}</p>}</li>
                ))}
              </ol>
            </section>
          )}
          <section id="ask" className="scroll-mt-32">
            <h2 className="text-lg font-semibold">Ask before you buy</h2>
            <p className="mb-4 mt-1 text-sm text-ink-2">The author reads every message and usually replies within a day.</p>
            <InquiryForm productId={p.id} email={user?.email} />
          </section>
        </aside>
      </div>

      {related.items.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-6 font-display text-[1.75rem]">More like {p.name}</h2>
          <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{related.items.map((r) => <ProductCard key={r.id} p={toCardData(r, tag)} />)}</div>
        </section>
      )}
      <RecentlyViewed current={{ slug: p.slug, name: p.name, image: p.images[0]?.url ?? null, price: priceTag.price }} />
    </div>
  );
}
