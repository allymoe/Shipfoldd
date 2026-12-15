"use client";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";

export function MobileMenu({ nav, signedIn, isAdmin }: { nav: { href: string; label: string }[]; signedIn: boolean; isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:hidden">
      <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="grid h-10 w-10 place-items-center rounded-full hover:bg-surface"><Menu size={20} /></button>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 bg-ink/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.nav aria-label="Mobile" onClick={(e) => e.stopPropagation()} initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 38 }} className="h-full w-[82%] max-w-sm bg-bg p-5">
              <div className="mb-6 flex justify-end"><button onClick={() => setOpen(false)} aria-label="Close menu" className="grid h-10 w-10 place-items-center rounded-full hover:bg-surface"><X size={20} /></button></div>
              <ul className="space-y-1 text-lg font-semibold">
                {[{ href: "/products", label: "Everything" }, ...nav, { href: "/faq", label: "FAQ" }].map((n) => (
                  <li key={n.href}><Link onClick={() => setOpen(false)} href={n.href} className="block rounded-xl px-3 py-3 hover:bg-surface">{n.label}</Link></li>
                ))}
                <li className="pt-4"><Link onClick={() => setOpen(false)} href={signedIn ? (isAdmin ? "/admin" : "/account") : "/login"} className="btn btn-ink w-full">{signedIn ? (isAdmin ? "Admin" : "Your account") : "Sign in"}</Link></li>
              </ul>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
