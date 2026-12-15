import type { Metadata } from "next";
import Link from "next/link";
import { listCollections } from "@/lib/catalog";
import { pricing } from "@/lib/display";

export const metadata: Metadata = { title: "Bundles", description: "Sets of templates and components at a lower price than buying each one.", alternates: { canonical: "/collections" } };

export default async function CollectionsPage() {
  const [cols, { tag }] = await Promise.all([listCollections(), pricing()]);
  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
      <h1 className="font-display text-4xl font-bold sm:text-5xl">Bundles &amp; collections</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-2">Hand-picked sets. Buy a bundle once and every product in it lands in your library.</p>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {cols.map((c) => {
          const save = c.bundlePriceUsd != null && c.sumUsd > c.bundlePriceUsd ? Math.round((1 - c.bundlePriceUsd / c.sumUsd) * 100) : 0;
          return (
            <Link key={c.id} href={`/collections/${c.slug}`} className="group card overflow-hidden">
              <div className="grid aspect-[16/9] grid-cols-3 gap-1 bg-surface-2 p-1">
                {[0, 1, 2].map((i) => (
                  <div key={i} className={`overflow-hidden rounded-lg bg-surface ${i === 0 ? "col-span-2 row-span-2" : ""}`}>
                    {c.images[i] && <img src={c.images[i]} alt="" className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105" />}
                  </div>
                ))}
              </div>
              <div className="p-5">
                <h2 className="text-lg font-semibold group-hover:text-accent">{c.name}</h2>
                <p className="mt-1 line-clamp-2 text-sm text-ink-2">{c.description}</p>
                <p className="mt-3 text-sm"><span className="font-semibold">{c.count} products</span>
                  {c.bundlePriceUsd != null ? <> · bundle {tag(c.bundlePriceUsd).price}</> : null}
                  {save > 0 && <span className="ml-2 rounded-full bg-hot/10 px-2 py-0.5 text-xs font-bold text-hot">save {save}%</span>}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
