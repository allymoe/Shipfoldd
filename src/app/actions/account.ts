"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { getCurrentUser, hashPassword, verifyPassword, destroyAllSessions, createSession } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { clientIp } from "@/lib/request";

export type FormState = { ok?: string; error?: string } | null;

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please sign in again." };
  const p = z.object({ name: z.string().trim().min(1).max(100), country: z.string().max(2).optional(), marketing: z.string().optional() }).safeParse(Object.fromEntries(form));
  if (!p.success) return { error: "Check your name and try again." };
  await db.update(schema.users).set({ name: p.data.name, country: p.data.country || null, marketingOptIn: p.data.marketing === "on" }).where(eq(schema.users.id, user.id));
  revalidatePath("/account", "layout");
  return { ok: "Saved." };
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please sign in again." };
  if (!(await rateLimit(`pwchange:${user.id}`, 5, 900)).ok) return { error: "Too many attempts. Try again later." };
  const current = String(form.get("current") ?? ""); const next = String(form.get("next") ?? "");
  if (next.length < 10 || !/[A-Za-z]/.test(next) || !/\d|[^A-Za-z]/.test(next)) return { error: "Use at least 10 characters, mixing letters with numbers or symbols." };
  const row = await db.query.users.findFirst({ where: eq(schema.users.id, user.id) });
  if (!row || !(await verifyPassword(row.passwordHash, current))) return { error: "Your current password is wrong." };
  await db.update(schema.users).set({ passwordHash: await hashPassword(next) }).where(eq(schema.users.id, user.id));
  await destroyAllSessions(user.id);
  await createSession(user.id);
  await audit({ actorId: user.id, action: "auth.password_changed", entityType: "user", entityId: user.id, ip: await clientIp() });
  return { ok: "Password changed. Other devices have been signed out." };
}
