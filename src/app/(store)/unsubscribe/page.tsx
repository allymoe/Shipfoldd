import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

export const metadata = { title: "Unsubscribe", robots: { index: false } };

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  let ok = false;
  if (token && token.length > 10 && token.length < 64) {
    const r = await db.update(schema.newsletterSubscribers).set({ subscribed: false }).where(eq(schema.newsletterSubscribers.unsubscribeToken, token)).returning({ id: schema.newsletterSubscribers.id });
    ok = r.length > 0;
  }
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="font-display text-3xl font-bold">{ok ? "You're unsubscribed" : "Link not recognised"}</h1>
      <p className="mt-2 text-ink-2">{ok ? "You won't get any more release e-mails from us." : "This unsubscribe link is invalid. If you keep receiving e-mails, reply to one and we'll remove you."}</p>
    </div>
  );
}
