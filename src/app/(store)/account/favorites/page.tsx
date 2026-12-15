import Link from "next/link";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { listProducts } from "@/lib/catalog";
import { pricing } from "@/lib/display";
import { ProductCard } from "@/components/product/ProductCard";
import { toCardData } from "@/components/product/cards";

export const metadata = { title: "Favourites" };

export default async function FavoritesPage() {
  const user = await requireUser("/account/favorites");
  const favs = await db.query.favorites.findMany({ where: eq(schema.favorites.userId, user.id) });
  const [{ items }, { tag }] = await Promise.all([listProducts({ ids: favs.map((f) => f.productId), perPage: 60 }), pricing()]);
  if (!items.length) return <p className="text-ink-2">Tap the heart on any product to save it here. <Link href="/products" className="text-accent underline">Browse products</Link></p>;
  return <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2">{items.map((p) => <ProductCard key={p.id} p={toCardData(p, tag)} />)}</div>;
}
