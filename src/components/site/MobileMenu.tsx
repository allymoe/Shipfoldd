"use client";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import type { NavGroup } from "./BrowseMenu";

export function MobileMenu({ groups, signedIn, isAdmin }: { groups: NavGroup[]; signedIn: boolean; isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <div className="lg:hidden">
      <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} className="grid h-10 w-10 place-items-center rounded-[10px] hover:bg-surface"><Menu size={20} /></button>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 bg-ink/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}>
            <motion.nav aria-label="Mobile" onClick={(e) => e.stopPropagation()} initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 38 }} className="flex h-full w-[86%] max-w-sm flex-col overflow-y-auto bg-bg">
              <div className="kikoi h-[3px]" aria-hidden="true" />
              <div className="flex items-center justify-between px-5 pt-4">
                <span className="font-display text-lg">Browse</span>
                <button onClick={close} aria-label="Close menu" className="grid h-10 w-10 place-items-center rounded-[10px] hover:bg-surface"><X size={20} /></button>
              </div>
              <div className="grid grid-cols-3 gap-2 px-5 pt-4">
                {[["/products?type=template", "Templates"], ["/products?type=component", "Components"], ["/products?type=app", "Apps"]].map(([h, l]) => (
                  <Link key={h} href={h} onClick={close} className="card px-2 py-3 text-center text-sm font-semibold">{l}</Link>
                ))}
              </div>
              {groups.map((g) => (
                <div key={g.title} className="px-5 pt-6">
                  <p className="mb-1 text-[0.8125rem] font-semibold text-ink-3">{g.title}</p>
                  <ul>
                    {g.cats.map((c) => (
                      <li key={c.slug}>
                        <Link onClick={close} href={`/categories/${c.slug}`} className="flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-surface">
                          <span className="cat-bar" style={{ ["--cat" as string]: c.color }} />
                          <span className="flex-1 font-medium">{c.name}</span>
                          <span className="text-sm tabular-nums text-ink-3">{c.count}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div className="mt-auto space-y-2 px-5 pb-6 pt-8">
                <div className="flex gap-2 text-sm">
                  <Link onClick={close} href="/collections" className="chip">Bundles</Link>
                  <Link onClick={close} href="/products?price=free" className="chip">Free</Link>
                  <Link onClick={close} href="/faq" className="chip">FAQ</Link>
                </div>
                <Link onClick={close} href={signedIn ? (isAdmin ? "/admin" : "/account") : "/login"} className="btn btn-ink w-full">{signedIn ? (isAdmin ? "Admin" : "Your account") : "Sign in"}</Link>
              </div>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
