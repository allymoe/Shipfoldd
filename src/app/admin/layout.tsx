import Link from "next/link";
import { eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { AdminNav } from "@/components/admin/AdminNav";
import { LogoMark } from "@/components/site/Logo";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { logout } from "@/app/actions/auth";

export const metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const s = await getSettings();
  const [[{ open }]] = await Promise.all([db.select({ open: sql<number>`count(*)::int` }).from(schema.inquiries).where(eq(schema.inquiries.status, "open"))]);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="border-b border-line bg-bg p-4 lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/admin" className="flex items-center gap-2 font-display text-lg font-bold"><LogoMark className="h-6 w-6" />{s.siteName}</Link>
          <ThemeToggle />
        </div>
        <details className="lg:hidden"><summary className="btn btn-ghost btn-sm w-full">Menu</summary><div className="pt-4"><AdminNav badges={{ "/admin/inquiries": open }} /></div></details>
        <div className="hidden lg:block"><AdminNav badges={{ "/admin/inquiries": open }} /></div>
        <div className="mt-8 hidden border-t border-line pt-4 text-sm lg:block">
          <p className="truncate font-medium">{admin.name}</p>
          <p className="truncate text-xs text-ink-3">{admin.email}</p>
          <div className="mt-3 flex gap-2"><Link href="/" className="btn btn-ghost btn-sm">View store</Link><form action={logout}><button className="btn btn-ghost btn-sm">Sign out</button></form></div>
        </div>
      </aside>
      <main id="main" className="min-w-0 p-4 sm:p-8">{children}</main>
    </div>
  );
}
