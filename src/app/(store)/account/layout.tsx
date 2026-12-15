import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { AccountNav } from "@/components/site/AccountNav";

export const metadata = { robots: { index: false } };

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/account");
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div>
          <p className="text-sm text-ink-2">Signed in as {user.email}</p>
          <h1 className="font-display text-4xl font-bold">Hi, {user.name.split(" ")[0]}</h1>
        </div>
        <div className="flex gap-2">
          {user.role === "admin" && <Link href="/admin" className="btn btn-ink btn-sm">Admin dashboard</Link>}
          <form action={logout}><button className="btn btn-ghost btn-sm">Sign out</button></form>
        </div>
      </div>
      <div className="mt-8 grid gap-8 md:grid-cols-[200px_1fr]">
        <div className="print:hidden"><AccountNav /></div>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
