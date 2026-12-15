import { notFound } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/text";
import { getSettings } from "@/lib/settings";
import { PrintButton } from "@/components/ui/PrintButton";

export const metadata = { title: "Invoice", robots: { index: false } };

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser("/account/orders");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const isAdmin = (await getCurrentUser())?.role === "admin";
  const o = await db.query.orders.findFirst({
    where: and(eq(schema.orders.id, id), inArray(schema.orders.status, ["paid", "refunded", "partially_refunded"]), ...(isAdmin ? [] : [eq(schema.orders.userId, me.id)])),
  });
  if (!o) notFound();
  const [items, s, payment] = await Promise.all([
    db.query.orderItems.findMany({ where: eq(schema.orderItems.orderId, o.id) }), getSettings(),
    db.query.payments.findFirst({ where: and(eq(schema.payments.orderId, o.id), inArray(schema.payments.status, ["succeeded", "refunded"])) }),
  ]);
  const fmt = (n: number) => formatMoney(n, o.currency);
  return (
    <div className="card mx-auto max-w-3xl p-8 print:shadow-none sm:p-12">
      <div className="flex items-start justify-between gap-6">
        <div><p className="font-display text-2xl font-bold">{s.siteName}</p><p className="text-sm text-ink-2">{s.supportEmail}</p></div>
        <div className="text-right"><p className="text-2xl font-semibold">Invoice</p><p className="text-sm text-ink-2">INV-SF-{o.number}</p></div>
      </div>
      <div className="mt-10 grid gap-6 text-sm sm:grid-cols-2">
        <div><p className="font-semibold">Billed to</p><p>{o.customerName}</p><p className="text-ink-2">{o.email}</p>{o.billingCountry && <p className="text-ink-2">{o.billingCountry}</p>}</div>
        <div className="sm:text-right"><p><span className="text-ink-2">Issued </span>{formatDate(o.paidAt ?? o.createdAt)}</p><p><span className="text-ink-2">Order </span>SF-{o.number}</p>
          <p><span className="text-ink-2">Payment </span>{o.paymentProvider}{payment?.captureRef ? ` · ${payment.captureRef}` : ""}</p><p><span className="text-ink-2">Status </span>{o.status.replace("_", " ")}</p></div>
      </div>
      <table className="mt-10 w-full text-sm">
        <thead><tr className="border-b border-line text-left text-ink-2"><th className="py-2 font-medium">Item</th><th className="py-2 text-right font-medium">Amount</th></tr></thead>
        <tbody>{items.map((i) => <tr key={i.id} className="border-b border-line"><td className="py-3">{i.name}<span className="block text-xs text-ink-3">Digital download · standard licence</span></td><td className="py-3 text-right">{fmt(i.unitPrice)}</td></tr>)}</tbody>
      </table>
      <dl className="ml-auto mt-6 max-w-xs space-y-1 text-sm">
        <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd>{fmt(o.subtotal)}</dd></div>
        {o.discountTotal > 0 && <div className="flex justify-between"><dt className="text-ink-2">Discount</dt><dd>−{fmt(o.discountTotal)}</dd></div>}
        <div className="flex justify-between border-t border-line pt-2 text-base font-semibold"><dt>Total paid</dt><dd>{fmt(o.total)}</dd></div>
      </dl>
      <p className="mt-10 text-xs text-ink-3">Digital goods delivered electronically. Amounts in {o.currency}{o.currency === "KES" ? ` (rate ${o.exchangeRate} KES/USD)` : ""}.</p>
      <div className="mt-6 print:hidden"><PrintButton /></div>
    </div>
  );
}
