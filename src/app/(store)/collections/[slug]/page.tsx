import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { listProducts } from "@/lib/catalog";
import { pricing } from "@/lib/display";
import { getCurrentUser } from "@/lib/auth";
import { findCartId, ownedProductIds } from "@/lib/cart";
import { getSettings } from "@/lib/settings";
import { ProductCard } from "@/components/product/ProductCard";
import { toCardData } from "@/components/product/cards";
import { BuyBox } from "@/components/product/BuyBox";

type Props = { params: Promise<{ slug: string }> };
const getCol = (slug: string) => db.query.collections.findFirst({ where: and(eq(schema.collections.slug, slug), eq(schema.collections.published, true)) });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getCol((await params).slug);
  return c ? { title: c.name, description: c.description, alternates: { canonical: `/collections/${c.slug}` } } : {};
}

export default async function CollectionPage({ params }: Props) {
  const c = await getCol((await params).slug);
  if (!c) notFound();
  const [{ items }, { tag, currency, rate }, user, s, cartId] = await Promise.all([listProducts({ collectionId: c.id, perPage: 60, sort: "popular" }), pricing(), getCurrentUser(), getSettings(), findCartId()]);
  const owned = await ownedProductIds(user?.id);
  const sum = items.reduce((a, p) => a + p.priceUsd, 0);
  const inCart = cartId ? Boolean(await db.query.cartItems.findFirst({ where: and(eq(schema.cartItems.cartId, cartId), eq(schema.cartItems.collectionId, c.id)) })) : false;
  const allOwned = items.length > 0 && items.every((p) => owned.has(p.id));
  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
      <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
        <div>
          <p className="text-sm font-medium text-accent">Bundle · {items.length} products</p>
          <h1 className="mt-1 font-display text-4xl font-bold sm:text-5xl">{c.name}</h1>
          <p className="mt-3 max-w-2xl text-lg text-ink-2">{c.description}</p>
        </div>
        {c.bundlePriceUsd != null && (
          <div className="card p-6">
            <p className="text-sm text-ink-2">Bought one by one: <span className="line-through">{tag(sum).price}</span></p>
            <div className="mt-3">
              <BuyBox id={c.id} kind="collection" tag={{ ...tag(c.bundlePriceUsd, sum > c.bundlePriceUsd ? sum : null) }} owned={allOwned} inCart={inCart}
                favorite={false} signedIn={Boolean(user)} refundDays={s.refundDays} kesNote={currency === "KES" ? `Converted at KES ${rate} per US dollar.` : null} />
            </div>
            <p className="mt-3 text-xs text-ink-3">Includes every product listed here.</p>
          </div>
        )}
      </div>
      <div className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((p) => <ProductCard key={p.id} p={toCardData(p, tag, owned.has(p.id) ? "Owned" : null)} />)}
      </div>
    </div>
  );
}
