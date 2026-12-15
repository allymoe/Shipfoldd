import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Payment cancelled", robots: { index: false } };

export default async function CancelledPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order } = await searchParams;
  const user = await getCurrentUser();
  if (user && order && /^[0-9a-f-]{36}$/.test(order)) {
    await db.update(schema.orders).set({ status: "cancelled" })
      .where(and(eq(schema.orders.id, order), eq(schema.orders.userId, user.id), eq(schema.orders.status, "awaiting_payment")));
  }
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-display text-4xl font-bold">Payment cancelled</h1>
      <p className="mt-3 text-ink-2">Nothing was charged. Your cart is still here whenever you&apos;re ready.</p>
      <div className="mt-6 flex justify-center gap-3"><Link href="/checkout" className="btn btn-primary">Back to checkout</Link><Link href="/products" className="btn btn-ghost">Keep browsing</Link></div>
    </div>
  );
}
