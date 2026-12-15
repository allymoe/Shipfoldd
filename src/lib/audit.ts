import "server-only";
import { db, schema } from "@/db";

export async function audit(entry: {
  actorId?: string | null; action: string; entityType?: string; entityId?: string; ip?: string | null;
  metadata?: Record<string, unknown>;
}) {
  try {
    await db.insert(schema.auditLogs).values({
      actorId: entry.actorId ?? null, action: entry.action, entityType: entry.entityType, entityId: entry.entityId,
      ip: entry.ip ?? null, metadata: entry.metadata ?? {},
    });
  } catch (e) {
    console.error("[audit] failed to write", entry.action, e);
  }
}
