"use client";
import Link from "next/link";
import { useRef } from "react";
import { Play, Star } from "lucide-react";
import type { PriceTag } from "@/lib/display";

export type CardData = {
  slug: string; name: string; tagline: string; type: string; image: string | null; video: string | null;
  categoryName: string | null; techStack: string[]; ratingAvg: number; ratingCount: number; hasPreview: boolean; tag: PriceTag;
  badge?: string | null; available?: boolean;
};

const TYPE: Record<string, string> = { template: "Template", component: "Component", app: "App" };

export function ProductCard({ p, priority = false }: { p: CardData; priority?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  return (
    <Link
      href={`/products/${p.slug}`}
      className="group block"
      onMouseEnter={() => video.current?.play().catch(() => {})}
      onMouseLeave={() => { if (video.current) { video.current.pause(); video.current.currentTime = 0; } }}
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-surface-2 hairline">
        {p.image ? (
          <img src={p.image} alt={`${p.name} preview`} loading={priority ? "eager" : "lazy"} className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.025]" />
        ) : (
          <div className="grid h-full place-items-center font-display text-3xl text-ink-3">{p.name}</div>
        )}
        {p.video && (
          <video ref={video} src={p.video} muted loop playsInline preload="none" className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        )}
        <div className="absolute left-3 top-3 flex gap-1.5">
          {p.tag.off > 0 && <span className="rounded-full bg-hot px-2 py-0.5 text-xs font-bold text-white">−{p.tag.off}%</span>}
          {p.badge && <span className="rounded-full bg-surface/90 px-2 py-0.5 text-xs font-semibold backdrop-blur">{p.badge}</span>}
        </div>
        {p.hasPreview && (
          <span className="absolute bottom-3 right-3 flex translate-y-1 items-center gap-1 rounded-full bg-ink/85 px-2.5 py-1 text-xs font-semibold text-bg opacity-0 backdrop-blur transition-all group-hover:translate-y-0 group-hover:opacity-100">
            <Play size={11} fill="currentColor" /> Live demo
          </span>
        )}
      </div>
      <div className="mt-3 flex items-start justify-between gap-3 px-0.5">
        <div className="min-w-0">
          <h3 className="truncate font-semibold group-hover:text-accent">{p.name}</h3>
          <p className="mt-0.5 line-clamp-1 text-sm text-ink-2">{p.tagline}</p>
          <p className="mt-1.5 flex items-center gap-2 text-xs text-ink-3">
            <span>{TYPE[p.type] ?? p.type}</span>
            {p.techStack[0] && <span className="rounded bg-surface-2 px-1.5 py-0.5">{p.techStack[0]}</span>}
            {p.ratingCount > 0 && <span className="flex items-center gap-0.5"><Star size={11} fill="currentColor" />{p.ratingAvg.toFixed(1)}</span>}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className={`font-semibold ${p.tag.off ? "text-hot" : ""}`}>{p.tag.price}</p>
          {p.tag.compareAt && <p className="text-xs text-ink-3 line-through">{p.tag.compareAt}</p>}
        </div>
      </div>
    </Link>
  );
}
