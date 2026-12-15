"use server";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import {
  burnPasswordCheck, consumeAuthToken, createAuthToken, createSession, destroyAllSessions, destroySession,
  findUserByEmail, getCurrentUser, hashPassword, verifyPassword,
} from "@/lib/auth";
import { mergeAnonymousCart } from "@/lib/cart";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { emails } from "@/lib/email";
import { audit } from "@/lib/audit";

export type AuthState = { error?: string; ok?: string; fields?: Record<string, string> } | null;

const safeNext = (n: FormDataEntryValue | null) => {
  const s = typeof n === "string" ? n : "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : "/account";
};

const password = z.string().min(10, "Use at least 10 characters.").max(200)
  .refine((p) => /[A-Za-z]/.test(p) && /\d|[^A-Za-z]/.test(p), "Mix letters with numbers or symbols.");

const registerSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(100),
  email: z.email("Enter a valid e-mail address.").max(254),
  password,
  marketing: z.string().optional(),
});

export async function register(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(form));
  const fields = { name: String(form.get("name") ?? ""), email: String(form.get("email") ?? "") };
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  const ip = await clientIp();
  if (!(await rateLimit(`register:${ip}`, 8, 3600)).ok) return { error: "Too many sign-ups from this network. Try again later.", fields };
  const email = parsed.data.email.toLowerCase();
  if (await findUserByEmail(email)) return { error: "An account with this e-mail already exists. Sign in instead.", fields };
  const [user] = await db.insert(schema.users).values({
    email, name: parsed.data.name, passwordHash: await hashPassword(parsed.data.password), marketingOptIn: parsed.data.marketing === "on",
  }).returning();
  await createSession(user.id);
  await mergeAnonymousCart(user.id);
  const token = await createAuthToken(user.id, "verify_email", 60 * 24 * 3);
  await emails.welcome(user.email, user.name, token);
  await audit({ actorId: user.id, action: "user.registered", entityType: "user", entityId: user.id, ip });
  redirect(safeNext(form.get("next")));
}

export async function login(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 254);
  const pw = String(form.get("password") ?? "").slice(0, 200);
  const fields = { email };
  const ip = await clientIp();
  const byIp = await rateLimit(`login-ip:${ip}`, 20, 900);
  const byEmail = await rateLimit(`login-email:${email}`, 8, 900);
  if (!byIp.ok || !byEmail.ok) return { error: `Too many sign-in attempts. Try again in ${Math.ceil(Math.max(byIp.retryAfter, byEmail.retryAfter) / 60)} minutes.`, fields };
  const user = await findUserByEmail(email);
  if (!user) { await burnPasswordCheck(pw); return { error: "That e-mail and password don't match.", fields }; }
  if (!(await verifyPassword(user.passwordHash, pw))) {
    await audit({ actorId: user.id, action: "auth.login_failed", entityType: "user", entityId: user.id, ip });
    return { error: "That e-mail and password don't match.", fields };
  }
  if (user.disabledAt) return { error: "This account has been disabled. Contact support if you think this is a mistake.", fields };
  await createSession(user.id);
  await mergeAnonymousCart(user.id);
  await audit({ actorId: user.id, action: "auth.login", entityType: "user", entityId: user.id, ip });
  const next = safeNext(form.get("next"));
  redirect(user.role === "admin" && next === "/account" ? "/admin" : next);
}

export async function logout() {
  await destroySession();
  redirect("/");
}

export async function forgotPassword(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 254);
  const ip = await clientIp();
  if (!(await rateLimit(`forgot:${ip}`, 5, 3600)).ok || !(await rateLimit(`forgot-email:${email}`, 3, 3600)).ok) {
    return { error: "Too many requests. Try again later." };
  }
  const user = await findUserByEmail(email);
  if (user && !user.disabledAt) {
    const token = await createAuthToken(user.id, "password_reset", 60);
    await emails.passwordReset(user.email, token);
    await audit({ actorId: user.id, action: "auth.password_reset_requested", entityType: "user", entityId: user.id, ip });
  }
  // same answer whether or not the account exists
  return { ok: "If an account exists for that address, a reset link is on its way. It works for 60 minutes." };
}

export async function resetPassword(_: AuthState, form: FormData): Promise<AuthState> {
  const token = String(form.get("token") ?? "");
  const pw = password.safeParse(String(form.get("password") ?? ""));
  if (!pw.success) return { error: pw.error.issues[0].message };
  const row = await consumeAuthToken(token, "password_reset");
  if (!row) return { error: "This reset link is invalid or has expired. Request a new one." };
  await db.update(schema.users).set({ passwordHash: await hashPassword(pw.data), emailVerifiedAt: new Date() }).where(eq(schema.users.id, row.userId));
  await destroyAllSessions(row.userId);
  await createSession(row.userId);
  await audit({ actorId: row.userId, action: "auth.password_reset", entityType: "user", entityId: row.userId, ip: await clientIp() });
  redirect("/account?reset=1");
}

export async function verifyEmail(token: string) {
  const row = await consumeAuthToken(token, "verify_email");
  if (!row) return false;
  await db.update(schema.users).set({ emailVerifiedAt: new Date() }).where(eq(schema.users.id, row.userId));
  return true;
}

export async function resendVerification() {
  const user = await getCurrentUser();
  if (!user || user.emailVerifiedAt) return;
  if (!(await rateLimit(`verify:${user.id}`, 3, 3600)).ok) return;
  const token = await createAuthToken(user.id, "verify_email", 60 * 24 * 3);
  await emails.welcome(user.email, user.name, token);
}
