"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Search, CornerDownLeft } from "lucide-react";

type Hit = { slug: string; name: string; tagline: string; type: string; image: string | null; price: string };

export function CommandSearch() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [active, setActive] = useState(0);
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => { if (open) setTimeout(() => input.current?.focus(), 30); }, [open]);

  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        if (r.ok) { setHits((await r.json()).items); setActive(0); }
      } catch {}
    }, q ? 140 : 0);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q, open]);

  const go = (href: string) => { setOpen(false); setQ(""); router.push(href); };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="flex h-10 items-center gap-2 rounded-full px-3 text-sm text-ink-2 hover:bg-surface md:w-56 md:hairline" aria-label="Search products">
        <Search size={17} />
        <span className="hidden md:inline">Search products</span>
        <kbd className="ml-auto hidden rounded-md bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] md:inline">⌘K</kbd>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 p-4 pt-[12vh] backdrop-blur-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.div role="dialog" aria-modal="true" aria-label="Search" onClick={(e) => e.stopPropagation()}
              initial={{ y: -12, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: -8, opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className="w-full max-w-xl overflow-hidden rounded-2xl bg-surface shadow-2xl hairline">
              <form onSubmit={(e) => { e.preventDefault(); const h = hits[active]; go(h ? `/products/${h.slug}` : `/products?q=${encodeURIComponent(q)}`); }}
                className="flex items-center gap-3 border-b border-line px-4">
                <Search size={18} className="text-ink-3" />
                <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search templates, components, tech…"
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, hits.length - 1)); }
                    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
                  }}
                  className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-ink-3" aria-label="Search query" />
                <kbd className="rounded-md bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-ink-3">esc</kbd>
              </form>
              <ul className="max-h-[50vh] overflow-y-auto p-2" role="listbox">
                {hits.map((h, i) => (
                  <li key={h.slug} role="option" aria-selected={i === active}>
                    <button type="button" onMouseEnter={() => setActive(i)} onClick={() => go(`/products/${h.slug}`)}
                      className={`flex w-full items-center gap-3 rounded-xl p-2 text-left ${i === active ? "bg-surface-2" : ""}`}>
                      <span className="h-11 w-16 shrink-0 overflow-hidden rounded-lg bg-surface-2">
                        {h.image && <img src={h.image} alt="" className="h-full w-full object-cover object-top" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{h.name}</span>
                        <span className="block truncate text-sm text-ink-2">{h.tagline}</span>
                      </span>
                      <span className="text-sm font-semibold">{h.price}</span>
                      {i === active && <CornerDownLeft size={14} className="text-ink-3" />}
                    </button>
                  </li>
                ))}
                {hits.length === 0 && <li className="p-6 text-center text-sm text-ink-2">No matches. Press Enter to search the whole catalogue.</li>}
              </ul>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
