/**
 * Create (or promote) an administrator.
 *   npm run admin:create -- --email you@example.com --name "Your Name"
 * The password is read from ADMIN_PASSWORD or prompted for (never pass it as an argument — it would end up in shell history).
 */
import readline from "node:readline";
import { loadEnv } from "./load-env";
loadEnv();
const { db, schema, pool } = await import("../src/db");
const { hashPassword } = await import("../src/lib/password");
const { sql } = await import("drizzle-orm");

const arg = (k: string) => { const i = process.argv.indexOf(`--${k}`); return i > -1 ? process.argv[i + 1] : undefined; };
const email = (arg("email") ?? "").trim().toLowerCase();
const name = arg("name") ?? "Administrator";
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { console.error("Usage: npm run admin:create -- --email you@example.com [--name \"Name\"]"); process.exit(1); }

async function ask(q: string) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise<string>((res) => rl.question(q, (a) => { rl.close(); res(a); }));
}
const password = process.env.ADMIN_PASSWORD ?? (await ask("Password (min 12 chars): "));
if (password.length < 12) { console.error("Password must be at least 12 characters."); process.exit(1); }

const existing = await db.query.users.findFirst({ where: sql`lower(${schema.users.email}) = ${email}` });
if (existing) {
  await db.update(schema.users).set({ role: "admin", passwordHash: await hashPassword(password), disabledAt: null }).where(sql`id = ${existing.id}`);
  console.log(`✔ ${email} is now an admin (password updated).`);
} else {
  await db.insert(schema.users).values({ email, name, role: "admin", passwordHash: await hashPassword(password), emailVerifiedAt: new Date() });
  console.log(`✔ admin ${email} created.`);
}
await pool.end();
