import { desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { adminOrNull } from "@/lib/auth";
import { audit } from "@/lib/audit";

const esc = (v: unknown) => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) || /^[=+\-@]/.test(s) ? `"${s.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"` : s; };
const toCsv = (rows: Record<string, unknown>[]) => rows.length ? [Object.keys(rows[0]).join(","), ...rows.map((r) => Object.values(r).map(esc).join(","))].join("\n") : "";

/** CSV exports for admins (subscribers, customers, orders). Cells are guarded against spreadsheet formula injection. */
export async function GET(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return new Response("Not authorised", { status: 401 });
  const what = new URL(req.url).searchParams.get("type");
  let rows: Record<string, unknown>[] = [];
  if (what === "subscribers") rows = await db.select({ email: schema.newsletterSubscribers.email, subscribed: schema.newsletterSubscribers.subscribed, source: schema.newsletterSubscribers.source, created: schema.newsletterSubscribers.createdAt }).from(schema.newsletterSubscribers).orderBy(desc(schema.newsletterSubscribers.createdAt));
  else if (what === "customers") rows = await db.select({ email: schema.users.email, name: schema.users.name, role: schema.users.role, country: schema.users.country, marketing: schema.users.marketingOptIn, created: schema.users.createdAt }).from(schema.users).orderBy(desc(schema.users.createdAt));
  else if (what === "orders") rows = await db.select({ number: schema.orders.number, email: schema.orders.email, status: schema.orders.status, currency: schema.orders.currency, total: schema.orders.total, totalUsdCents: schema.orders.totalUsd, provider: schema.orders.paymentProvider, discount: schema.orders.discountCode, created: schema.orders.createdAt, paid: schema.orders.paidAt }).from(schema.orders).orderBy(desc(schema.orders.createdAt));
  else return new Response("Unknown export", { status: 400 });
  await audit({ actorId: admin.id, action: "export.csv", entityType: what, metadata: { rows: rows.length } });
  return new Response(toCsv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${what}-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" } });
}
