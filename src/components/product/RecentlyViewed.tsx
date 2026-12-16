"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

type Seen = { slug: string; name: string; image: string | null; price: string };
const KEY = "sf-recent";

/** Remembers the last products this browser looked at (nothing leaves the device) and shows the others. */
export function RecentlyViewed({ current }: { current: Seen }) {
  const [items, setItems] = useState<Seen[]>([]);
  useEffect(() => {
    let list: Seen[] = [];
    try { list = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch {}
    if (!Array.isArray(list)) list = [];
    setItems(list.filter((x) => x && x.slug && x.slug !== current.slug).slice(0, 6));
    const next = [current, ...list.filter((x) => x && x.slug !== current.slug)].slice(0, 12);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  }, [current.slug]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!items.length) return null;
  return (
    <section className="mt-20" aria-labelledby="recent-h">
      <div className="mb-5 flex items-end justify-between gap-4">
        <h2 id="recent-h" className="font-display text-[1.5rem]">You looked at</h2>
        <button type="button" className="text-sm text-ink-3 underline underline-offset-4 hover:text-ink"
          onClick={() => { try { localStorage.setItem(KEY, JSON.stringify([current])); } catch {} setItems([]); }}>Clear history</button>
      </div>
      <ul className="flex gap-4 overflow-x-auto pb-2 scrollbar-none">
        {items.map((r) => (
          <li key={r.slug} className="w-56 shrink-0">
            <Link href={`/products/${r.slug}`} className="group block">
              <span className="block aspect-[16/10] overflow-hidden rounded-xl bg-surface-2 hairline">
                {r.image && <img src={r.image} alt="" loading="lazy" className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]" />}
              </span>
              <span className="mt-2 flex items-baseline justify-between gap-2 text-sm">
                <span className="truncate font-semibold">{r.name}</span><span className="shrink-0 tabular-nums text-ink-2">{r.price}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
