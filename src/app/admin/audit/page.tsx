import Link from "next/link";
import { desc, eq, like } from "drizzle-orm";
import { db, schema } from "@/db";
import { PageHead, Table } from "@/components/admin/parts";

export const metadata = { title: "Audit log" };

export default async function Audit({ searchParams }: { searchParams: Promise<{ action?: string }> }) {
  const { action } = await searchParams;
  const rows = await db.select({ a: schema.auditLogs, email: schema.users.email }).from(schema.auditLogs).leftJoin(schema.users, eq(schema.users.id, schema.auditLogs.actorId))
    .where(action ? like(schema.auditLogs.action, `${action.replace(/[%_]/g, "")}%`) : undefined).orderBy(desc(schema.auditLogs.createdAt)).limit(300);
  const groups = ["auth", "order", "payment", "product", "upload", "user", "entitlement", "download", "settings", "discount", "broadcast"];
  return (
    <>
      <PageHead title="Audit log" sub="Security events and every change made in the admin." />
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/admin/audit" className={`rounded-full px-3 py-1.5 text-sm ${!action ? "bg-ink text-bg" : "hairline text-ink-2"}`}>All</Link>
        {groups.map((g) => <Link key={g} href={`/admin/audit?action=${g}`} className={`rounded-full px-3 py-1.5 text-sm ${action === g ? "bg-ink text-bg" : "hairline text-ink-2"}`}>{g}</Link>)}
      </div>
      <Table head={["When", "Who", "Action", "Target", "IP", "Details"]} empty="No events.">
        {rows.map(({ a, email }) => (
          <tr key={a.id}><td className="whitespace-nowrap text-ink-2">{a.createdAt.toISOString().replace("T", " ").slice(0, 19)}</td><td>{email ?? "system"}</td>
            <td className="font-mono text-xs">{a.action}</td><td className="font-mono text-xs">{a.entityType ? `${a.entityType}:${(a.entityId ?? "").slice(0, 8)}` : "—"}</td>
            <td className="font-mono text-xs">{a.ip ?? "—"}</td><td className="max-w-sm truncate font-mono text-xs text-ink-3">{Object.keys(a.metadata).length ? JSON.stringify(a.metadata) : ""}</td></tr>
        ))}
      </Table>
    </>
  );
}
