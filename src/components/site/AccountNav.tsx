"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  ["/account", "Overview"], ["/account/library", "Library"], ["/account/orders", "Orders & invoices"],
  ["/account/favorites", "Favourites"], ["/account/settings", "Settings"],
];

export function AccountNav() {
  const path = usePathname();
  return (
    <nav aria-label="Account" className="flex gap-1 overflow-x-auto md:flex-col scrollbar-none">
      {ITEMS.map(([href, label]) => {
        const active = href === "/account" ? path === href : path.startsWith(href);
        return <Link key={href} href={href} aria-current={active ? "page" : undefined}
          className={`shrink-0 rounded-xl px-3 py-2 text-sm font-medium ${active ? "bg-ink text-bg" : "text-ink-2 hover:bg-surface"}`}>{label}</Link>;
      })}
    </nav>
  );
}
