import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/text";
import { adminRefund, resendReceipt, recheckPayment } from "@/app/actions/admin";
import { PageHead, Panel, Table } from "@/components/admin/parts";
import { ActionForm, ActionButton } from "@/components/admin/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const o = await db.query.orders.findFirst({ where: eq(schema.orders.id, id) });
  if (!o) notFound();
  const [items, payments, refunds, ents] = await Promise.all([
    db.query.orderItems.findMany({ where: eq(schema.orderItems.orderId, id) }),
    db.query.payments.findMany({ where: eq(schema.payments.orderId, id), orderBy: desc(schema.payments.createdAt) }),
    db.query.refunds.findMany({ where: eq(schema.refunds.orderId, id), orderBy: desc(schema.refunds.createdAt) }),
    db.select({ e: schema.entitlements, name: schema.products.name }).from(schema.entitlements).innerJoin(schema.products, eq(schema.products.id, schema.entitlements.productId)).where(eq(schema.entitlements.orderId, id)),
  ]);
  const events = payments.length ? await db.query.paymentEvents.findMany({ where: inArray(schema.paymentEvents.eventId, payments.map((p) => p.providerRef)), limit: 20 }) : [];
  const fmt = (n: number) => formatMoney(n, o.currency);
  const refunded = refunds.reduce((a, r) => a + r.amount, 0);
  return (
    <>
      <PageHead title={`Order SF-${o.number}`} sub={`${o.customerName} · ${o.email}`} actions={<>
        <StatusBadge status={o.status} />
        <Link href={`/admin/customers/${o.userId}`} className="btn btn-ghost btn-sm">Customer</Link>
        {["paid", "refunded", "partially_refunded"].includes(o.status) && <Link href={`/account/orders/${o.id}/invoice`} target="_blank" className="btn btn-ghost btn-sm">Invoice</Link>}
        {o.status === "paid" && <ActionButton onClick={resendReceipt.bind(null, o.id)}>Resend receipt</ActionButton>}
      </>} />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Panel title="Items">
            <ul className="divide-y divide-line text-sm">{items.map((i) => <li key={i.id} className="flex justify-between py-2"><span>{i.productId ? <Link className="hover:underline" href={`/admin/products/${i.productId}`}>{i.name}</Link> : i.name}</span><span>{fmt(i.unitPrice)}</span></li>)}</ul>
            <dl className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
              <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd>{fmt(o.subtotal)}</dd></div>
              {o.discountTotal > 0 && <div className="flex justify-between"><dt className="text-ink-2">Discount {o.discountCode}</dt><dd>−{fmt(o.discountTotal)}</dd></div>}
              <div className="flex justify-between font-semibold"><dt>Total</dt><dd>{fmt(o.total)} <span className="font-normal text-ink-3">({formatMoney(o.totalUsd, "USD")}{o.currency === "KES" ? ` @ ${o.exchangeRate}` : ""})</span></dd></div>
              {refunded > 0 && <div className="flex justify-between text-hot"><dt>Refunded</dt><dd>−{fmt(refunded)}</dd></div>}
            </dl>
          </Panel>
          <div>
            <h2 className="mb-2 font-semibold">Payments</h2>
            <Table head={["Provider", "Reference", "Status", "Amount", "Receipt / capture", "Updated", ""]} empty="No payment attempts.">
              {payments.map((p) => (
                <tr key={p.id}><td className="capitalize">{p.provider}</td><td className="max-w-48 truncate font-mono text-xs">{p.providerRef}</td><td><StatusBadge status={p.status} />{p.failureReason && <p className="text-xs text-hot">{p.failureReason}</p>}</td>
                  <td>{formatMoney(p.amount, p.currency)}</td><td className="font-mono text-xs">{p.captureRef ?? "—"}{p.phone ? <p className="text-ink-3">{p.phone}</p> : null}</td><td className="text-ink-2">{formatDate(p.updatedAt)}</td>
                  <td>{["initiated", "pending", "failed"].includes(p.status) && <ActionButton onClick={recheckPayment.bind(null, p.id)}>Re-check with gateway</ActionButton>}</td></tr>
              ))}
            </Table>
          </div>
          {events.length > 0 && <Panel title="Gateway events"><ul className="space-y-1 font-mono text-xs">{events.map((e) => <li key={e.id}>{formatDate(e.createdAt)} · {e.type} · {e.processedAt ? "processed" : `pending ${e.error ?? ""}`}</li>)}</ul></Panel>}
          <Panel title="Access granted by this order">
            <ul className="space-y-1 text-sm">{ents.map(({ e, name }) => <li key={e.id} className="flex justify-between"><span>{name} <span className="text-ink-3">({e.source})</span></span>{e.revokedAt ? <span className="text-hot">revoked {formatDate(e.revokedAt)}</span> : <span className="text-ok">active</span>}</li>)}</ul>
            {!ents.length && <p className="text-sm text-ink-2">None — the order hasn&apos;t been paid.</p>}
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Details">
            <dl className="space-y-2 text-sm">
              {[["Created", formatDate(o.createdAt)], ["Paid", formatDate(o.paidAt)], ["Currency", o.currency], ["Method", o.paymentProvider ?? "—"], ["Country", o.billingCountry ?? "—"], ["IP", o.ip ?? "—"]].map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-ink-2">{k}</dt><dd>{v}</dd></div>)}
            </dl>
          </Panel>
          {["paid", "partially_refunded"].includes(o.status) && (
            <Panel title="Refund">
              <ActionForm action={adminRefund.bind(null, o.id)} submit="Issue refund">
                <div><label className="label" htmlFor="ra">Amount in {o.currency} (empty = everything left: {fmt(o.total - refunded)})</label><input id="ra" name="amount" type="number" step="0.01" min="0.01" className="input" /></div>
                <div><label className="label" htmlFor="rr">Reason (internal)</label><input id="rr" name="reason" className="input" /></div>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="revoke" defaultChecked className="accent-[var(--accent)]" />Remove download access</label>
              </ActionForm>
            </Panel>
          )}
          {refunds.length > 0 && <Panel title="Refund history"><ul className="space-y-2 text-sm">{refunds.map((r) => <li key={r.id}>{formatDate(r.createdAt)} · {fmt(r.amount)} · <StatusBadge status={r.status} />{r.reason && <p className="text-ink-2">{r.reason}</p>}</li>)}</ul></Panel>}
        </div>
      </div>
    </>
  );
}
