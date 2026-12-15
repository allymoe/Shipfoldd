import { test, expect } from "@playwright/test";
import { register, login, lastEmail, q, resetLimits, uid, PASSWORD } from "./helpers";

test.describe("Accounts & authentication", () => {
  test("register → verify e-mail → sign out → sign in", async ({ page }) => {
    const email = await register(page);
    await expect(page.getByText(/confirm your e-mail/)).toBeVisible();
    const hash = (await q<{ password_hash: string }>("select password_hash from users where email = $1", [email]))[0].password_hash;
    expect(hash.startsWith("$argon2id$")).toBe(true);

    const mail = await lastEmail(email);
    expect(mail.subject).toContain("Welcome");
    const token = mail.body.match(/token=([\w-]+)/)![1];
    await page.goto(`/verify-email?token=${token}`);
    await expect(page.getByRole("heading", { name: "E-mail confirmed" })).toBeVisible();
    await page.goto(`/verify-email?token=${token}`); // single use
    await expect(page.getByRole("heading", { name: "That link didn't work" })).toBeVisible();

    await page.goto("/account");
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.goto("/account");
    await expect(page).toHaveURL(/\/login\?next=%2Faccount/);
    await login(page, email);
    await expect(page.getByRole("heading", { name: /Hi, Test/ })).toBeVisible();
  });

  test("rejects weak passwords and duplicate e-mails; session cookie is httpOnly", async ({ page, context }) => {
    await resetLimits();
    await page.goto("/register");
    await page.fill("#name", "Weak");
    await page.fill("#email", `weak-${uid()}@test.local`);
    await page.fill("#password", "abcdefghij");
    await page.click("button:has-text('Create account')");
    await expect(page.locator("p[role=alert]")).toContainText("Mix letters with numbers or symbols");

    const email = await register(page);
    const cookie = (await context.cookies()).find((c) => c.name === "sf_session")!;
    expect(cookie.httpOnly).toBe(true);
    expect(cookie.sameSite).toBe("Lax");
    await context.clearCookies();
    await page.goto("/register");
    await page.fill("#name", "Dup"); await page.fill("#email", email); await page.fill("#password", PASSWORD);
    await page.click("button:has-text('Create account')");
    await expect(page.locator("p[role=alert]")).toContainText("already exists");
  });

  test("wrong password is rejected and brute force is rate limited", async ({ page }) => {
    const email = await register(page);
    await page.context().clearCookies();
    await resetLimits();
    for (let i = 0; i < 8; i++) {
      await page.goto("/login");
      await page.fill("#email", email); await page.fill("#password", "wrong-password-1");
      await page.click("button:has-text('Sign in')");
      await expect(page.locator("p[role=alert]")).toContainText("don't match");
    }
    await page.goto("/login");
    await page.fill("#email", email); await page.fill("#password", PASSWORD);
    await page.click("button:has-text('Sign in')");
    await expect(page.locator("p[role=alert]")).toContainText("Too many sign-in attempts");
    expect((await q("select 1 from audit_logs where action = 'auth.login_failed'")).length).toBeGreaterThanOrEqual(8);
  });

  test("password reset by e-mail signs out other sessions", async ({ page, browser }) => {
    const email = await register(page);
    const other = await browser.newContext();
    const otherPage = await other.newPage();
    await login(otherPage, email);
    await page.context().clearCookies();
    await resetLimits();
    await page.goto("/forgot-password");
    await page.fill("#email", email);
    await page.click("button:has-text('Send reset link')");
    await expect(page.getByRole("status")).toContainText("If an account exists");
    const token = (await lastEmail(email)).body.match(/token=([\w-]+)/)![1];
    await page.goto(`/reset-password?token=${token}`);
    await page.fill("#password", "Brand-new-pass-77");
    await page.click("button:has-text('Save new password')");
    await page.waitForURL("**/account?reset=1");
    await otherPage.goto("/account");
    await expect(otherPage).toHaveURL(/\/login/);
    await other.close();
    // the unknown-address path gives the same answer
    await page.context().clearCookies();
    await page.goto("/forgot-password");
    await page.fill("#email", "nobody@test.local");
    await page.click("button:has-text('Send reset link')");
    await expect(page.getByRole("status")).toContainText("If an account exists");
  });

  test("customers can't open the admin", async ({ page, request }) => {
    await register(page);
    await page.goto("/admin");
    await expect(page).toHaveURL("http://localhost:3100/");
    const r = await page.request.post("/api/admin/upload", { multipart: { kind: "image", productId: "00000000-0000-0000-0000-000000000000" }, headers: { origin: "http://localhost:3100" } });
    expect(r.status()).toBe(401);
    expect((await request.get("/api/admin/export?type=customers")).status()).toBe(401);
  });
});
