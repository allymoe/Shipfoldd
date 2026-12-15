import { expect, type Page } from "@playwright/test";
import pg from "pg";

export const pool = new pg.Pool({ connectionString: "postgres://shipfold:shipfold@localhost:5432/shipfold_test", max: 3 });
export const q = async <T = Record<string, unknown>>(text: string, params: unknown[] = []) => (await pool.query(text, params)).rows as T[];
export const resetLimits = () => q("delete from rate_limits");
export const uid = () => Math.random().toString(36).slice(2, 8);
export const PASSWORD = "Correct-horse-42";

export async function register(page: Page, email = `buyer-${uid()}@test.local`, name = "Test Buyer") {
  await resetLimits();
  await page.goto("/register");
  await page.fill("#name", name);
  await page.fill("#email", email);
  await page.fill("#password", PASSWORD);
  await page.click("button:has-text('Create account')");
  await page.waitForURL("**/account");
  return email;
}

export async function login(page: Page, email: string, password = PASSWORD) {
  await resetLimits();
  await page.goto("/login");
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click("button:has-text('Sign in')");
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

export const loginAdmin = (page: Page) => login(page, "admin@test.local", "Admin-password-123");

export async function productId(slug: string) {
  return (await q<{ id: string }>("select id from products where slug = $1", [slug]))[0].id;
}

export async function lastEmail(to: string) {
  return (await q<{ subject: string; body: string }>("select subject, body from email_log where \"to\" = $1 order by created_at desc limit 1", [to]))[0];
}

/** Click "Buy now" on a product page and land on checkout. */
export async function buyNow(page: Page, slug: string) {
  await page.goto(`/products/${slug}`);
  await page.getByRole("button", { name: /Buy now|Get it free/ }).first().click();
  await page.waitForURL("**/checkout");
}

export async function expectOwned(email: string, slug: string, owned = true) {
  const r = await q("select 1 from entitlements e join users u on u.id = e.user_id join products p on p.id = e.product_id where u.email = $1 and p.slug = $2 and e.revoked_at is null", [email, slug]);
  expect(r.length > 0).toBe(owned);
}
