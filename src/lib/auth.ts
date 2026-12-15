import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt, isNull, lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { User } from "@/db/schema";
import { randomToken, sha256 } from "./crypto";
import { env } from "./env";
import { clientIp, userAgent } from "./request";

export const SESSION_COOKIE = "sf_session";
const SESSION_DAYS = 30;

import { hashPassword, verifyPassword } from "./password";
export { hashPassword, verifyPassword };

// A fixed dummy hash so that unknown e-mails take as long as wrong passwords (no user enumeration by timing).
let dummyHash: string | null = null;
export async function burnPasswordCheck(password: string) {
  dummyHash ??= await hashPassword("dummy-password-for-timing");
  await verifyPassword(dummyHash, password);
}

export async function createSession(userId: string) {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 864e5);
  await db.insert(schema.sessions).values({
    id: sha256(token), userId, expiresAt, ip: await clientIp(), userAgent: await userAgent(),
  });
  await db.update(schema.users).set({ lastLoginAt: new Date() }).where(eq(schema.users.id, userId));
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, secure: env.isProd, sameSite: "lax", path: "/", expires: expiresAt,
  });
  // opportunistic cleanup of expired sessions
  void db.delete(schema.sessions).where(lt(schema.sessions.expiresAt, new Date())).catch(() => {});
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(schema.sessions).where(eq(schema.sessions.id, sha256(token)));
  jar.delete(SESSION_COOKIE);
}

export async function destroyAllSessions(userId: string) {
  await db.delete(schema.sessions).where(eq(schema.sessions.userId, userId));
}

export type SessionUser = Pick<User, "id" | "email" | "name" | "role" | "emailVerifiedAt" | "preferredCurrency">;

/** Current user for this request (memoised per request). Disabled accounts are treated as signed out. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const rows = await db
    .select({
      id: schema.users.id, email: schema.users.email, name: schema.users.name, role: schema.users.role,
      emailVerifiedAt: schema.users.emailVerifiedAt, preferredCurrency: schema.users.preferredCurrency,
    })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(and(eq(schema.sessions.id, sha256(token)), gt(schema.sessions.expiresAt, new Date()), isNull(schema.users.disabledAt)))
    .limit(1);
  return rows[0] ?? null;
});

export async function requireUser(next?: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin") redirect("/");
  return user;
}

/** For route handlers: returns the admin or null (caller responds 401/403). */
export async function adminOrNull() {
  const user = await getCurrentUser();
  return user?.role === "admin" ? user : null;
}

export async function findUserByEmail(email: string) {
  return db.query.users.findFirst({ where: sql`lower(${schema.users.email}) = ${email.trim().toLowerCase()}` });
}

/* One-time tokens for e-mail verification and password reset (stored hashed). */
export async function createAuthToken(userId: string, type: "verify_email" | "password_reset", ttlMinutes: number) {
  const token = randomToken(32);
  await db.insert(schema.authTokens).values({
    userId, type, tokenHash: sha256(token), expiresAt: new Date(Date.now() + ttlMinutes * 60_000),
  });
  return token;
}

export async function consumeAuthToken(token: string, type: "verify_email" | "password_reset") {
  const [row] = await db.update(schema.authTokens).set({ usedAt: new Date() })
    .where(and(
      eq(schema.authTokens.tokenHash, sha256(token)), eq(schema.authTokens.type, type),
      isNull(schema.authTokens.usedAt), gt(schema.authTokens.expiresAt, new Date()),
    ))
    .returning();
  return row ?? null;
}
