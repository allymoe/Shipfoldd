import Link from "next/link";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/text";
import { resendVerification } from "@/app/actions/auth";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default async function AccountOverview({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  const user = await requireUser("/account");
  const [[{ owned }], orders] = await Promise.all([
    db.select({ owned: sql<number>`count(*)::int` }).from(schema.entitlements).where(and(eq(schema.entitlements.userId, user.id), isNull(schema.entitlements.revokedAt))),
    db.query.orders.findMany({ where: eq(schema.orders.userId, user.id), orderBy: desc(schema.orders.createdAt), limit: 5 }),
  ]);
  const { reset } = await searchParams;
  return (
    <div className="space-y-6">
      {reset && <p className="rounded-xl bg-ok/10 p-3 text-sm">Your password was changed.</p>}
      {!user.emailVerifiedAt && (
        <form action={resendVerification} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-accent-soft p-4 text-sm">
          <span>Please confirm your e-mail address so we can reach you about your purchases.</span>
          <button className="btn btn-ink btn-sm">Resend confirmation</button>
        </form>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/account/library" className="card p-6 hover:ring-2 hover:ring-accent"><p className="font-display text-4xl font-bold">{owned}</p><p className="mt-1 text-ink-2">products in your library</p></Link>
        <Link href="/account/orders" className="card p-6 hover:ring-2 hover:ring-accent"><p className="font-display text-4xl font-bold">{orders.length}</p><p className="mt-1 text-ink-2">recent orders</p></Link>
      </div>
      <section>
        <h2 className="mb-3 text-lg font-semibold">Recent orders</h2>
        {orders.length ? (
          <ul className="divide-y divide-line rounded-2xl bg-surface hairline">
            {orders.map((o) => (
              <li key={o.id}><Link href={`/account/orders/${o.id}`} className="flex items-center justify-between gap-4 p-4 hover:bg-surface-2">
                <span><span className="font-semibold">SF-{o.number}</span><span className="ml-3 text-sm text-ink-2">{formatDate(o.createdAt)}</span></span>
                <span className="flex items-center gap-3"><StatusBadge status={o.status} /><span className="font-medium">{formatMoney(o.total, o.currency)}</span></span>
              </Link></li>
            ))}
          </ul>
        ) : <p className="text-ink-2">No orders yet. <Link className="text-accent underline" href="/products">Browse the catalogue</Link>.</p>}
      </section>
    </div>
  );
}
