import Link from "next/link";
import { ShoppingBag, UserRound } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { findCartId, getCurrency } from "@/lib/cart";
import { getSettings } from "@/lib/settings";
import { listCategories } from "@/lib/catalog";
import { catColor, NAV_GROUPS } from "@/lib/ui";
import { db, schema } from "@/db";
import { eq, sql } from "drizzle-orm";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { CurrencySwitch } from "./CurrencySwitch";
import { CommandSearch } from "./CommandSearch";
import { MobileMenu } from "./MobileMenu";
import { BrowseMenu, type NavGroup } from "./BrowseMenu";

export const NAV = [
  { href: "/products?type=template", label: "Templates" },
  { href: "/products?type=component", label: "Components" },
  { href: "/products?type=app", label: "Apps" },
  { href: "/collections", label: "Bundles" },
];

export async function Header() {
  const [user, s, currency, cartId, cats] = await Promise.all([getCurrentUser(), getSettings(), getCurrency(), findCartId(), listCategories()]);
  const count = cartId
    ? (await db.select({ n: sql<number>`count(*)::int` }).from(schema.cartItems).where(eq(schema.cartItems.cartId, cartId)))[0].n
    : 0;
  const bySlug = new Map(cats.map((c) => [c.slug, c]));
  const groups: NavGroup[] = NAV_GROUPS.map((g) => ({
    title: g.title,
    cats: g.slugs.map((slug) => bySlug.get(slug)).filter((c) => c && c.count > 0).map((c) => ({ slug: c!.slug, name: c!.name, count: c!.count, color: catColor(c!.slug) })),
  })).filter((g) => g.cats.length);
  const total = cats.reduce((n, c) => n + c.count, 0);

  return (
    <header className="sticky top-0 z-40 print:hidden bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-2 px-4 sm:px-6 lg:gap-4">
        <MobileMenu groups={groups} signedIn={Boolean(user)} isAdmin={user?.role === "admin"} />
        <Link href="/" aria-label={`${s.siteName} home`} className="shrink-0"><Logo name={s.siteName} /></Link>
        <nav aria-label="Main" className="ml-2 hidden items-center gap-0.5 lg:flex">
          <BrowseMenu groups={groups} total={total} />
          <Link href="/products?type=component" className="rounded-[10px] px-3 py-2 text-[0.9375rem] font-medium text-ink-2 hover:text-ink">Components</Link>
          <Link href="/collections" className="rounded-[10px] px-3 py-2 text-[0.9375rem] font-medium text-ink-2 hover:text-ink">Bundles</Link>
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-1 sm:gap-1.5 md:flex-1 md:justify-end">
          <CommandSearch total={total} />
          <CurrencySwitch currency={currency} />
          <ThemeToggle />
          <Link href="/cart" className="relative grid h-10 w-10 shrink-0 place-items-center rounded-[10px] hover:bg-surface" aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`}>
            <ShoppingBag size={19} />
            {count > 0 && <span className="absolute right-0 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-accent-ink">{count}</span>}
          </Link>
          {user ? (
            <Link href={user.role === "admin" ? "/admin" : "/account"} className="hidden h-10 items-center gap-2 rounded-[10px] pl-1 pr-3 hover:bg-surface sm:flex">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink text-sm font-bold text-bg">{user.name.slice(0, 1).toUpperCase()}</span>
              <span className="text-sm font-medium">{user.role === "admin" ? "Admin" : "Account"}</span>
            </Link>
          ) : (
            <Link href="/login" className="btn btn-ghost btn-sm hidden shrink-0 sm:inline-flex"><UserRound size={16} />Sign in</Link>
          )}
        </div>
      </div>
      <div className="kikoi h-[3px] opacity-90" aria-hidden="true" />
    </header>
  );
}
