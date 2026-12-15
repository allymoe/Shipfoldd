import { asc, desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { formatDate } from "@/lib/text";
import { sendBroadcast } from "@/app/actions/admin";
import { PageHead, Panel, Table } from "@/components/admin/parts";
import { ActionForm } from "@/components/admin/ui";

export const metadata = { title: "Notifications" };

export default async function Notifications() {
  const [history, products, [counts]] = await Promise.all([
    db.query.broadcasts.findMany({ orderBy: desc(schema.broadcasts.createdAt), limit: 50 }),
    db.select({ id: schema.products.id, name: schema.products.name }).from(schema.products).where(eq(schema.products.status, "published")).orderBy(asc(schema.products.name)),
    db.execute<{ nl: number; opt: number; buyers: number }>(sql`select (select count(*)::int from newsletter_subscribers where subscribed) nl,
      (select count(*)::int from users where marketing_opt_in and disabled_at is null) opt,
      (select count(distinct user_id)::int from orders where status in ('paid','partially_refunded')) buyers`).then((r) => r.rows),
  ]);
  return (
    <>
      <PageHead title="Notifications" sub="E-mail your customers about releases, updates and sales." />
      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <Panel title="New message">
          <ActionForm action={sendBroadcast} submit="Send" resetOnOk>
            <div><label className="label" htmlFor="aud">Send to</label>
              <select id="aud" name="audience" className="input" required>
                <option value="newsletter">Newsletter subscribers ({counts.nl})</option>
                <option value="opted_in">Customers who opted in to e-mails ({counts.opt})</option>
                <option value="buyers">Everyone who has bought something ({counts.buyers}) — use for service messages only</option>
                <optgroup label="Owners of a product (e.g. for an update)">{products.map((p) => <option key={p.id} value={`product:${p.id}`}>{p.name}</option>)}</optgroup>
              </select></div>
            <div><label className="label" htmlFor="subj">Subject</label><input id="subj" name="subject" required className="input" /></div>
            <div><label className="label" htmlFor="body">Message (plain text; blank lines make paragraphs)</label><textarea id="body" name="body" rows={10} required className="input" /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="test" defaultChecked className="accent-[var(--accent)]" />Send a test to me only</label>
          </ActionForm>
        </Panel>
        <div><h2 className="mb-2 font-semibold">Sent</h2>
          <Table head={["Subject", "Audience", "Recipients", "Date"]} empty="Nothing sent yet.">
            {history.map((b) => <tr key={b.id}><td>{b.subject}</td><td className="text-ink-2">{b.audience.startsWith("product:") ? "product owners" : b.audience.replace("_", " ")}</td><td>{b.sentCount}</td><td className="text-ink-2">{formatDate(b.createdAt)}</td></tr>)}
          </Table>
        </div>
      </div>
    </>
  );
}
