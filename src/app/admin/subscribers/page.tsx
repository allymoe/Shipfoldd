import { desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { formatDate } from "@/lib/text";
import { PageHead, Table } from "@/components/admin/parts";

export const metadata = { title: "Subscribers" };

export default async function Subscribers() {
  const [rows, [{ n }]] = await Promise.all([
    db.query.newsletterSubscribers.findMany({ orderBy: desc(schema.newsletterSubscribers.createdAt), limit: 500 }),
    db.select({ n: sql<number>`count(*)::int` }).from(schema.newsletterSubscribers).where(eq(schema.newsletterSubscribers.subscribed, true)),
  ]);
  return (
    <>
      <PageHead title="Newsletter subscribers" sub={`${n} currently subscribed`} actions={<a href="/api/admin/export?type=subscribers" className="btn btn-ghost btn-sm">Export CSV</a>} />
      <Table head={["E-mail", "Status", "Signed up from", "Date"]} empty="No subscribers yet.">
        {rows.map((s) => <tr key={s.id}><td>{s.email}</td><td>{s.subscribed ? "Subscribed" : <span className="text-ink-3">Unsubscribed</span>}</td><td className="text-ink-2">{s.source}</td><td className="text-ink-2">{formatDate(s.createdAt)}</td></tr>)}
      </Table>
    </>
  );
}
