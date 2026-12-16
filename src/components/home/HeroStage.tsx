"use client";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Maximize2, MousePointerClick } from "lucide-react";

export type StageItem = { slug: string; name: string; tagline: string; previewUrl: string | null; image: string | null; price: string; color?: string };

/** The real product, running — the first thing visitors can actually touch. */
export function HeroStage({ items }: { items: StageItem[] }) {
  const [i, setI] = useState(0);
  const cur = items[i];
  if (!cur) return null;
  return (
    <div className="relative">
      <div className="panel lift overflow-hidden">
        <div className="flex items-center gap-3 border-b border-line px-4 py-2.5">
          <span className="flex items-center gap-1.5 text-[0.8125rem] font-semibold text-accent"><MousePointerClick size={15} />Live — click around</span>
          <span className="mx-auto hidden truncate text-[0.8125rem] text-ink-3 sm:block">{cur.tagline}</span>
          <Link href={`/preview/${cur.slug}`} className="ml-auto grid h-7 w-7 place-items-center rounded-md text-ink-3 hover:bg-surface-2 hover:text-ink sm:ml-0" aria-label={`Open ${cur.name} demo full screen`}><Maximize2 size={14} /></Link>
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
      <div className="mt-3 flex flex-wrap items-center gap-2" role="tablist" aria-label="Live demos">
        {items.map((it, idx) => (
          <button key={it.slug} role="tab" aria-selected={idx === i} onClick={() => setI(idx)} className={`chip ${idx === i ? "is-on" : ""}`}>
            <span className="cat-bar w-2.5" style={{ ["--cat" as string]: it.color }} />{it.name}
          </button>
        ))}
        <Link href={`/products/${cur.slug}`} className="ml-auto text-sm font-semibold text-ink underline decoration-line-2 underline-offset-4 hover:decoration-ink">
          {cur.name}, {cur.price}
        </Link>
      </div>
    </div>
  );
}
