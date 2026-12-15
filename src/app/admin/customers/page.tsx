import Link from "next/link";
import { desc, ilike, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/text";
import { PageHead, Table } from "@/components/admin/parts";
import { StatusBadge } from "@/components/ui/StatusBadge";

export const metadata = { title: "Customers" };

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const rows = await db.select({
    u: schema.users,
    orders: sql<number>`(select count(*)::int from orders o where o.user_id = "users"."id" and o.status in ('paid','partially_refunded'))`,
    spent: sql<number>`(select coalesce(sum(total_usd),0)::int from orders o where o.user_id = "users"."id" and o.status in ('paid','partially_refunded'))`,
  }).from(schema.users)
    .where(q ? or(ilike(schema.users.email, `%${q.replace(/[%_]/g, "")}%`), ilike(schema.users.name, `%${q.replace(/[%_]/g, "")}%`)) : undefined)
    .orderBy(desc(schema.users.createdAt)).limit(200);
  return (
    <>
      <PageHead title="Customers" actions={<a href="/api/admin/export?type=customers" className="btn btn-ghost btn-sm">Export CSV</a>} />
      <form className="mb-4"><input name="q" defaultValue={q} placeholder="Search by name or e-mail" className="input h-10 max-w-sm" /></form>
      <Table head={["Name", "E-mail", "Role", "Paid orders", "Spent (USD)", "Joined", "Last sign-in"]} empty="No customers found.">
        {rows.map(({ u, orders, spent }) => (
          <tr key={u.id} className="hover:bg-surface-2">
            <td><Link href={`/admin/customers/${u.id}`} className="font-semibold hover:underline">{u.name}</Link>{u.disabledAt && <span className="ml-2"><StatusBadge status="disabled" /></span>}</td>
            <td className="text-ink-2">{u.email}{!u.emailVerifiedAt && <span className="ml-1 text-xs text-ink-3">(unverified)</span>}</td>
            <td className="capitalize">{u.role}</td><td>{orders}</td><td>{formatMoney(spent, "USD")}</td><td className="text-ink-2">{formatDate(u.createdAt)}</td><td className="text-ink-2">{formatDate(u.lastLoginAt)}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
