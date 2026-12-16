"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Maximize2, Monitor, Smartphone, X } from "lucide-react";
import type { CardData } from "./ProductCard";

/** Live demo in a dialog, so shoppers can try several products without leaving the grid. */
export function QuickPreview({ p, url, onClose }: { p: CardData; url: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const d = ref.current; if (!d) return;
    d.showModal();
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-label={`${p.name} live demo`}
      className="m-auto h-[min(860px,92dvh)] w-[min(1180px,96vw)] max-w-none overflow-hidden rounded-[20px] bg-surface p-0 text-ink shadow-2xl backdrop:bg-ink/55 backdrop:backdrop-blur-sm">
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{p.name} <span className="font-normal text-ink-3">{p.tag.price}</span></p>
            <p className="truncate text-sm text-ink-2">{p.tagline}</p>
          </div>
          <div className="hidden rounded-lg bg-surface-2 p-0.5 sm:flex" role="group" aria-label="Preview width">
            <button type="button" onClick={() => setPhone(false)} aria-pressed={!phone} aria-label="Desktop width" className={`grid h-8 w-8 place-items-center rounded-md ${!phone ? "bg-surface shadow-sm" : "text-ink-3"}`}><Monitor size={15} /></button>
            <button type="button" onClick={() => setPhone(true)} aria-pressed={phone} aria-label="Phone width" className={`grid h-8 w-8 place-items-center rounded-md ${phone ? "bg-surface shadow-sm" : "text-ink-3"}`}><Smartphone size={15} /></button>
          </div>
          <Link href={`/preview/${p.slug}`} className="hidden h-9 w-9 place-items-center rounded-lg text-ink-2 hover:bg-surface-2 sm:grid" aria-label="Open the full-screen demo"><Maximize2 size={15} /></Link>
          <Link href={`/products/${p.slug}`} className="btn btn-primary btn-sm">View details</Link>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Close preview" className="grid h-9 w-9 place-items-center rounded-lg hover:bg-surface-2"><X size={18} /></button>
        </div>
        <div className="flex flex-1 justify-center overflow-hidden bg-surface-2">
          <iframe src={url} title={`${p.name} live demo`} sandbox="allow-scripts allow-forms" className={`h-full border-0 bg-white transition-[width] duration-300 ${phone ? "w-[390px] max-w-full border-x border-line" : "w-full"}`} />
        </div>
      </div>
    </dialog>
  );
}
