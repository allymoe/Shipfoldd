"use client";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Maximize2 } from "lucide-react";

export type StageItem = { slug: string; name: string; tagline: string; previewUrl: string | null; image: string | null; price: string };

/** A browser-framed, interactive live demo — the first thing visitors can actually touch. */
export function HeroStage({ items }: { items: StageItem[] }) {
  const [i, setI] = useState(0);
  const cur = items[i];
  if (!cur) return null;
  return (
    <div className="relative">
      <div className="overflow-hidden rounded-[20px] bg-surface shadow-[0_30px_80px_-30px_rgba(20,24,33,.45)] hairline">
        <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
          <span className="flex gap-1.5" aria-hidden="true">
            <i className="h-2.5 w-2.5 rounded-full bg-[#ff6159]" /><i className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" /><i className="h-2.5 w-2.5 rounded-full bg-[#28c941]" />
          </span>
          <span className="mx-auto truncate rounded-md bg-surface-2 px-3 py-1 font-mono text-[11px] text-ink-3">{cur.slug}.demo</span>
          <Link href={`/preview/${cur.slug}`} className="text-ink-3 hover:text-ink" aria-label={`Open ${cur.name} demo full screen`}><Maximize2 size={14} /></Link>
        </div>
        <div className="relative aspect-[16/10] bg-surface-2">
          <AnimatePresence mode="wait">
            <motion.div key={cur.slug} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
              {cur.previewUrl ? (
                <iframe src={cur.previewUrl} title={`${cur.name} live demo`} sandbox="allow-scripts allow-forms" loading="lazy" className="h-full w-full border-0" />
              ) : cur.image ? (
                <img src={cur.image} alt="" className="h-full w-full object-cover object-top" />
              ) : null}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2" role="tablist" aria-label="Live demos">
        {items.map((it, idx) => (
          <button key={it.slug} role="tab" aria-selected={idx === i} onClick={() => setI(idx)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${idx === i ? "bg-ink text-bg" : "text-ink-2 hairline hover:bg-surface"}`}>
            {it.name}
          </button>
        ))}
        <Link href={`/products/${cur.slug}`} className="ml-auto text-sm font-semibold text-accent hover:underline">
          {cur.name} · {cur.price}
        </Link>
      </div>
    </div>
  );
}
