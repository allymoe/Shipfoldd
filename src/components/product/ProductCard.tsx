"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { Eye, Star } from "lucide-react";
import type { PriceTag } from "@/lib/display";
import { QuickPreview } from "./QuickPreview";

export type CardData = {
  slug: string; name: string; tagline: string; type: string; image: string | null; video: string | null;
  categoryName: string | null; categoryColor?: string; techStack: string[]; ratingAvg: number; ratingCount: number;
  hasPreview: boolean; previewUrl?: string | null; tag: PriceTag; badge?: string | null; available?: boolean;
};

export function ProductCard({ p, priority = false }: { p: CardData; priority?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [preview, setPreview] = useState(false);
  const href = `/products/${p.slug}`;
  return (
    <article className="group relative"
      onMouseEnter={() => video.current?.play().catch(() => {})}
      onMouseLeave={() => { if (video.current) { video.current.pause(); video.current.currentTime = 0; } }}>
      <div className="relative aspect-[16/10] overflow-hidden rounded-[14px] bg-surface-2 hairline">
        <Link href={href} tabIndex={-1} aria-hidden="true" className="absolute inset-0">
          {p.image ? (
            <img src={p.image} alt="" loading={priority ? "eager" : "lazy"} decoding="async" width={1200} height={750}
              className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]" />
          ) : (
            <span className="grid h-full place-items-center font-display text-2xl text-ink-3">{p.name}</span>
          )}
          {p.video && <video ref={video} src={p.video} muted loop playsInline preload="none" className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100" />}
        </Link>
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex gap-1.5">
          {p.tag.off > 0 && <span className="rounded-md bg-hot px-1.5 py-0.5 text-xs font-bold text-white">−{p.tag.off}%</span>}
          {p.badge && <span className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ${p.badge === "New" ? "bg-saffron text-[#14172e]" : "bg-surface/95 text-ink"}`}>{p.badge}</span>}
        </div>
        {p.hasPreview && p.previewUrl && (
          <button type="button" onClick={() => setPreview(true)} aria-label={`Quick preview of ${p.name}`}
            className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5 rounded-lg bg-ink/90 px-2.5 py-1.5 text-xs font-semibold text-bg opacity-0 backdrop-blur transition-opacity focus-visible:opacity-100 group-hover:opacity-100 max-md:opacity-100">
            <Eye size={13} /> Quick preview
          </button>
        )}
      </div>
      <div className="mt-3 px-0.5">
        {p.categoryName && (
          <p className="mb-1 flex items-center gap-2 text-[0.8125rem] text-ink-3">
            <span className="cat-bar w-3" style={{ ["--cat" as string]: p.categoryColor }} />{p.categoryName}
          </p>
        )}
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="min-w-0 truncate text-[1.02rem] font-semibold">
            <Link href={href} className="outline-none after:absolute after:inset-0 after:rounded-[14px] focus-visible:underline">{p.name}</Link>
          </h3>
          <p className="shrink-0 text-right">
            {p.tag.compareAt && <span className="mr-1.5 text-xs text-ink-3 line-through">{p.tag.compareAt}</span>}
            <span className={`font-semibold tabular-nums ${p.tag.off ? "text-hot" : ""}`}>{p.tag.price}</span>
          </p>
        </div>
        <p className="mt-0.5 line-clamp-1 text-sm text-ink-2">{p.tagline}</p>
        <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-ink-3">
          {p.techStack.slice(0, 2).map((t) => <span key={t} className="rounded-md bg-surface-2 px-1.5 py-0.5 text-ink-2">{t}</span>)}
          {p.ratingCount > 0 && <span className="ml-1 flex items-center gap-0.5"><Star size={11} fill="currentColor" className="text-saffron" />{p.ratingAvg.toFixed(1)} ({p.ratingCount})</span>}
        </p>
      </div>
      {preview && p.previewUrl && <QuickPreview p={p} url={p.previewUrl} onClose={() => setPreview(false)} />}
    </article>
  );
}
