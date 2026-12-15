import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/text";
import { setUserDisabled, setUserRole, grantProduct, revokeEntitlement, sendResetLink } from "@/app/actions/admin";
import { PageHead, Panel, Table } from "@/components/admin/parts";
import { ActionForm, ActionButton, ConfirmButton } from "@/components/admin/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default async function Customer({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const u = await db.query.users.findFirst({ where: eq(schema.users.id, id) });
  if (!u) notFound();
  const [orders, ents, products, dls] = await Promise.all([
    db.query.orders.findMany({ where: eq(schema.orders.userId, id), orderBy: desc(schema.orders.createdAt) }),
    db.select({ e: schema.entitlements, name: schema.products.name }).from(schema.entitlements).innerJoin(schema.products, eq(schema.products.id, schema.entitlements.productId))
      .where(eq(schema.entitlements.userId, id)).orderBy(desc(schema.entitlements.createdAt)),
    db.select({ id: schema.products.id, name: schema.products.name }).from(schema.products).orderBy(asc(schema.products.name)),
    db.select({ d: schema.downloads, name: schema.products.name }).from(schema.downloads).leftJoin(schema.products, eq(schema.products.id, schema.downloads.productId)).where(eq(schema.downloads.userId, id)).orderBy(desc(schema.downloads.createdAt)).limit(20),
  ]);
  const self = me.id === u.id;
  return (
    <>
      <PageHead title={u.name} sub={`${u.email} · joined ${formatDate(u.createdAt)}`} actions={<>
        {u.disabledAt && <StatusBadge status="disabled" />}
        <ActionButton onClick={sendResetLink.bind(null, u.id)}>Send password reset</ActionButton>
        {!self && <ConfirmButton onConfirm={setUserRole.bind(null, u.id, u.role === "admin" ? "customer" : "admin")} confirmLabel="Confirm role change">{u.role === "admin" ? "Remove admin" : "Make admin"}</ConfirmButton>}
        {!self && <ConfirmButton onConfirm={setUserDisabled.bind(null, u.id, !u.disabledAt)} confirmLabel={u.disabledAt ? "Enable account?" : "Disable account?"}>{u.disabledAt ? "Enable" : "Disable"}</ConfirmButton>}
      </>} />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <div><h2 className="mb-2 font-semibold">Orders</h2>
            <Table head={["Order", "Status", "Total", "Date"]} empty="No orders.">{orders.map((o) => <tr key={o.id}><td><Link href={`/admin/orders/${o.id}`} className="font-semibold hover:underline">SF-{o.number}</Link></td><td><StatusBadge status={o.status} /></td><td>{formatMoney(o.total, o.currency)}</td><td className="text-ink-2">{formatDate(o.createdAt)}</td></tr>)}</Table>
          </div>
          <div><h2 className="mb-2 font-semibold">Library access</h2>
            <Table head={["Product", "Source", "Since", ""]} empty="No products.">{ents.map(({ e, name }) => <tr key={e.id}><td>{name}</td><td>{e.source}</td><td className="text-ink-2">{formatDate(e.createdAt)}</td>
              <td>{e.revokedAt ? <span className="text-hot">revoked</span> : <ConfirmButton onConfirm={revokeEntitlement.bind(null, e.id)} confirmLabel="Revoke?">Revoke</ConfirmButton>}</td></tr>)}</Table>
          </div>
          <div><h2 className="mb-2 font-semibold">Recent downloads</h2>
            <Table head={["Product", "IP", "When"]} empty="No downloads.">{dls.map(({ d, name }) => <tr key={d.id}><td>{name ?? "—"}</td><td className="font-mono text-xs">{d.ip}</td><td className="text-ink-2">{formatDate(d.createdAt)}</td></tr>)}</Table>
          </div>
        </div>
        <div className="space-y-6">
          <Panel title="Profile"><dl className="space-y-2 text-sm">{[["Role", u.role], ["E-mail verified", u.emailVerifiedAt ? formatDate(u.emailVerifiedAt) : "No"], ["Country", u.country ?? "—"], ["Currency", u.preferredCurrency], ["Marketing e-mails", u.marketingOptIn ? "Yes" : "No"], ["Last sign-in", formatDate(u.lastLoginAt)]].map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-ink-2">{k}</dt><dd className="capitalize">{v}</dd></div>)}</dl></Panel>
          <Panel title="Give access to a product">
            <ActionForm action={grantProduct.bind(null, u.id)} submit="Grant access">
              <select name="productId" className="input" aria-label="Product"><option value="">Choose a product…</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            </ActionForm>
          </Panel>
        </div>
      </div>
    </>
  );
}
