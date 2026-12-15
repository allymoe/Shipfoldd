import Link from "next/link";
import { ShoppingBag, UserRound } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { findCartId, getCurrency } from "@/lib/cart";
import { getSettings } from "@/lib/settings";
import { db, schema } from "@/db";
import { eq, sql } from "drizzle-orm";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { CurrencySwitch } from "./CurrencySwitch";
import { CommandSearch } from "./CommandSearch";
import { MobileMenu } from "./MobileMenu";

export const NAV = [
  { href: "/products?type=template", label: "Templates" },
  { href: "/products?type=component", label: "Components" },
  { href: "/products?type=app", label: "Apps" },
  { href: "/collections", label: "Bundles" },
];

export async function Header() {
  const [user, s, currency, cartId] = await Promise.all([getCurrentUser(), getSettings(), getCurrency(), findCartId()]);
  const count = cartId
    ? (await db.select({ n: sql<number>`count(*)::int` }).from(schema.cartItems).where(eq(schema.cartItems.cartId, cartId)))[0].n
    : 0;
  return (
    <header className="sticky top-0 z-40 print:hidden border-b border-line bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <MobileMenu nav={NAV} signedIn={Boolean(user)} isAdmin={user?.role === "admin"} />
        <Link href="/" aria-label={`${s.siteName} home`} className="shrink-0"><Logo name={s.siteName} /></Link>
        <nav aria-label="Main" className="ml-6 hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="rounded-full px-3 py-2 text-[0.9375rem] font-medium text-ink-2 hover:bg-surface hover:text-ink">{n.label}</Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <CommandSearch />
          <CurrencySwitch currency={currency} />
          <ThemeToggle />
          <Link href="/cart" className="relative grid h-10 w-10 place-items-center rounded-full hover:bg-surface" aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`}>
            <ShoppingBag size={19} />
            {count > 0 && <span className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-accent-ink">{count}</span>}
          </Link>
          {user ? (
            <Link href={user.role === "admin" ? "/admin" : "/account"} className="hidden h-10 items-center gap-2 rounded-full pl-1 pr-3 hover:bg-surface sm:flex">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-ink text-sm font-bold text-bg">{user.name.slice(0, 1).toUpperCase()}</span>
              <span className="text-sm font-medium">{user.role === "admin" ? "Admin" : "Account"}</span>
            </Link>
          ) : (
            <Link href="/login" className="btn btn-ghost btn-sm hidden sm:inline-flex"><UserRound size={16} />Sign in</Link>
          )}
        </div>
      </div>
    </header>
  );
}
