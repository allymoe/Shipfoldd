"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";

export type NavCat = { slug: string; name: string; count: number; color: string };
export type NavGroup = { title: string; cats: NavCat[] };

/** Desktop "Browse" disclosure: every category grouped by what it's for, with its colour band and count. */
export function BrowseMenu({ groups, total }: { groups: NavGroup[]; total: number }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown); document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <div ref={ref} className="relative hidden lg:block">
      <button type="button" aria-expanded={open} aria-controls="browse-panel" onClick={() => setOpen((o) => !o)}
        className={`flex h-10 items-center gap-1.5 rounded-[10px] px-3 text-[0.9375rem] font-medium transition-colors ${open ? "bg-surface text-ink hairline" : "text-ink-2 hover:text-ink"}`}>
        Browse <ChevronDown size={15} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div id="browse-panel" className="panel lift absolute left-0 top-12 z-50 grid w-[760px] grid-cols-3 gap-6 p-6">
          {groups.map((g) => (
            <div key={g.title}>
              <p className="mb-2 text-[0.8125rem] font-semibold text-ink-3">{g.title}</p>
              <ul className="space-y-0.5">
                {g.cats.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/categories/${c.slug}`} className="group flex items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-surface-2">
                      <span className="cat-bar" style={{ ["--cat" as string]: c.color }} />
                      <span className="flex-1 text-[0.9375rem] font-medium text-ink">{c.name}</span>
                      <span className="text-sm tabular-nums text-ink-3">{c.count}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="col-span-3 flex flex-wrap items-center gap-2 border-t border-line pt-4">
            <Link href="/products" className="btn btn-ink btn-sm">All {total} products</Link>
            <Link href="/products?type=template" className="chip">Templates</Link>
            <Link href="/products?type=component" className="chip">Components</Link>
            <Link href="/products?type=app" className="chip">Apps</Link>
            <Link href="/products?price=free" className="chip">Free</Link>
            <Link href="/collections" className="chip">Bundles</Link>
          </div>
        </div>
      )}
    </div>
  );
}
