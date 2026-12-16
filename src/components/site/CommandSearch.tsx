"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Search, CornerDownLeft } from "lucide-react";

type Hit = { slug: string; name: string; tagline: string; type: string; image: string | null; price: string };

export function CommandSearch({ total }: { total?: number }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [hitsFor, setHitsFor] = useState<string | null>(null); // the query the listed hits belong to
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
        if (r.ok) { setHits((await r.json()).items); setHitsFor(q); setActive(0); }
      } catch {}
    }, q ? 140 : 0);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q, open]);

  const go = (href: string) => { setOpen(false); setQ(""); router.push(href); };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-keyshortcuts="Control+K Meta+K"
        className="flex h-10 min-w-0 shrink items-center gap-2.5 rounded-[10px] px-2.5 text-sm text-ink-3 hover:text-ink md:w-full md:max-w-[440px] md:bg-surface md:px-3.5 md:hairline md:hover:shadow-[inset_0_0_0_1px_var(--line-2)]">
        <Search size={17} className="shrink-0 text-ink-2" />
        <span className="sr-only md:hidden">Search products</span>
        <span className="hidden truncate md:inline">Search products{total ? <span className="text-ink-3">, all {total} of them</span> : null}</span>
        <kbd aria-hidden="true" className="ml-auto hidden rounded-md bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-ink-3 lg:inline">⌘K</kbd>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 p-4 pt-[12vh] backdrop-blur-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.div role="dialog" aria-modal="true" aria-label="Search" onClick={(e) => e.stopPropagation()}
              initial={{ y: -12, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: -8, opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className="panel lift w-full max-w-xl overflow-hidden">
              <form onSubmit={(e) => {
                  e.preventDefault();
                  // results still loading for what was just typed → run the full search instead of opening a stale hit
                  const h = hitsFor === q ? hits[active] : undefined;
                  if (h) go(`/products/${h.slug}`); else if (q.trim()) go(`/products?q=${encodeURIComponent(q.trim())}`);
                }}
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
              <ul className={`max-h-[50vh] overflow-y-auto p-2 transition-opacity ${hitsFor === q ? "" : "opacity-60"}`} role="listbox" aria-busy={hitsFor !== q}>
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
                {hits.length === 0 && (
                  <li className="p-5 text-sm text-ink-2">
                    <p>{q ? <>No product names match “{q}”. Press Enter to search descriptions and tech too.</> : "Start typing a product, use case or technology."}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {["React", "Dashboard", "Landing page", "Sign in", "Kanban", "M-Pesa"].map((t) => (
                        <button key={t} type="button" className="chip" onClick={() => setQ(t)}>{t}</button>
                      ))}
                    </div>
                  </li>
                )}
              </ul>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
