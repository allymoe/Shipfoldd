"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { Heart, ShieldCheck, Download, Check } from "lucide-react";
import { addToCart, buyNow, toggleFavorite } from "@/app/actions/store";
import type { PriceTag } from "@/lib/display";

export function BuyBox({ id, kind = "product", tag, owned, inCart, favorite, signedIn, refundDays, kesNote, available = true }: {
  available?: boolean; id: string; kind?: "product" | "collection"; tag: PriceTag; owned: boolean; inCart: boolean; favorite: boolean; signedIn: boolean; refundDays: number; kesNote?: string | null;
}) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [fav, setFav] = useState(favorite);
  const [added, setAdded] = useState(inCart);

  if (owned) {
    return (
      <div className="space-y-3">
        <p className="flex items-center gap-2 font-semibold text-ok"><Check size={18} />You own this</p>
        <Link href="/account/library" className="btn btn-primary h-12 w-full text-base"><Download size={18} />Download from your library</Link>
      </div>
    );
  }
  if (!available) {
    return (
      <div className="space-y-3">
        <div className="flex items-baseline gap-3"><span className="font-display text-4xl font-bold text-ink-3">{tag.price}</span></div>
        <button disabled className="btn btn-ghost h-12 w-full text-base">Coming soon</button>
        <p className="text-sm text-ink-2">The live demo is ready; the download isn&apos;t yet. Use the form below to be told when it is.</p>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <div className="flex items-baseline gap-3">
        <span className={`font-display text-4xl font-bold ${tag.off ? "text-hot" : ""}`}>{tag.price}</span>
        {tag.compareAt && <span className="text-lg text-ink-3 line-through">{tag.compareAt}</span>}
        {tag.off > 0 && <span className="rounded-full bg-hot/10 px-2 py-0.5 text-sm font-bold text-hot">−{tag.off}%</span>}
      </div>
      {kesNote && <p className="text-xs text-ink-3">{kesNote}</p>}
      <div className="flex gap-2">
        <button disabled={pending} onClick={() => start(() => buyNow(kind, id))} className="btn btn-primary h-12 flex-1 text-base">
          {tag.free ? "Get it free" : "Buy now"}
        </button>
        <button disabled={pending || added} onClick={() => start(async () => { const r = await addToCart(kind, id); setMsg(r && { ok: r.ok, text: r.message }); if (r?.ok) setAdded(true); })}
          className="btn btn-ghost h-12 flex-1 text-base">{added ? "In your cart" : "Add to cart"}</button>
        {kind === "product" && (
          <button aria-label={fav ? "Remove from favourites" : "Save to favourites"} aria-pressed={fav} disabled={pending}
            onClick={() => { if (!signedIn) { window.location.href = "/login"; return; } start(async () => { const r = await toggleFavorite(id); setFav(Boolean(r)); }); }}
            className="btn btn-ghost h-12 w-12 px-0"><Heart size={18} fill={fav ? "currentColor" : "none"} className={fav ? "text-hot" : ""} /></button>
        )}
      </div>
      {msg && <p role="status" className={`text-sm ${msg.ok ? "text-ok" : "text-hot"}`}>{msg.text} {msg.ok && <Link href="/cart" className="font-semibold underline">View cart</Link>}</p>}
      <p className="flex items-start gap-2 text-sm text-ink-2"><ShieldCheck size={17} className="mt-0.5 shrink-0 text-ok" />Full refund within {refundDays} days if it doesn&apos;t work like the demo.</p>
    </div>
  );
}
