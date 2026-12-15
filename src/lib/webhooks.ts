import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";

/** Store each gateway event once. Returns false when the event was already processed (replay / retry). */
export async function recordEvent(provider: string, eventId: string, type: string, payload: Record<string, unknown>) {
  const inserted = await db.insert(schema.paymentEvents).values({ provider, eventId, type, payload }).onConflictDoNothing().returning({ id: schema.paymentEvents.id });
  if (inserted.length) return inserted[0].id;
  const existing = await db.query.paymentEvents.findFirst({ where: and(eq(schema.paymentEvents.provider, provider), eq(schema.paymentEvents.eventId, eventId)) });
  return existing && !existing.processedAt ? existing.id : null; // retry unprocessed events
}

export async function markEvent(id: string, error?: string) {
  await db.update(schema.paymentEvents).set({ processedAt: error ? null : new Date(), error: error ?? null }).where(eq(schema.paymentEvents.id, id));
}

export async function paymentByRef(provider: string, ref: string) {
  return db.query.payments.findFirst({ where: and(eq(schema.payments.provider, provider), eq(schema.payments.providerRef, ref)) });
}
