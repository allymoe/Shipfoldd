import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import JSZip from "jszip";
import { register, buyNow, expectOwned, q, lastEmail, productId } from "./helpers";

async function downloadFromLibrary(page: Page, name: string) {
  await page.goto("/account/library");
  const row = page.locator("li", { hasText: name });
  const [dl] = await Promise.all([page.waitForEvent("download"), row.getByRole("link", { name: "Download", exact: true }).click()]);
  const file = await dl.path();
  const zip = await JSZip.loadAsync(fs.readFileSync(file!));
  return { name: dl.suggestedFilename(), files: Object.keys(zip.files) };
}

const order = async (email: string) =>
  (await q<{ id: string; status: string; total: number; currency: string; discount_total: number; payment_provider: string }>(
    "select o.* from orders o where o.email = $1 order by created_at desc limit 1", [email]))[0];

test.describe("Buying and delivery", () => {
  test("card (Stripe): discount code, pay, webhook + return verification, download, invoice, receipt", async ({ page }) => {
    const email = await register(page);
    await page.goto("/products/ledgerline");
    await page.getByRole("button", { name: "Add to cart" }).click();
    await expect(page.getByRole("status")).toContainText("Added to your cart");
    await page.goto("/cart");
    await page.fill("#code", "nope");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.locator("p[role=alert]")).toContainText("isn't valid");
    await page.fill("#code", "welcome10");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByText("WELCOME10").first()).toBeVisible();
    await expect(page.getByText("$35.10")).toBeVisible();
    await page.getByRole("link", { name: "Continue to checkout" }).click();
    await page.getByRole("button", { name: /Pay \$35\.10/ }).click();

    await page.waitForURL(/localhost:4010\/stripe\/pay/);
    await expect(page.getByText("Pay 35.10 USD")).toBeVisible();
    await page.getByRole("button", { name: "Pay" }).click();
    await page.waitForURL(/\/checkout\/success\//);
    await expect(page.getByRole("heading", { name: "You're all set" })).toBeVisible();

    const o = await order(email);
    expect(o.status).toBe("paid");
    expect(o.total).toBe(3510);
    expect(o.discount_total).toBe(390);
    await expectOwned(email, "ledgerline");
    const ev = await q("select processed_at from payment_events where provider = 'stripe' and type = 'checkout.session.completed' order by created_at desc limit 1");
    expect(ev[0].processed_at).not.toBeNull();
    expect((await q("select redemptions from discount_codes where code = 'WELCOME10'"))[0].redemptions).toBeGreaterThanOrEqual(1);
    expect((await q("select status from payments where order_id = $1", [o.id]))[0].status).toBe("succeeded");

    const { name, files } = await downloadFromLibrary(page, "Ledgerline");
    expect(name).toBe("ledgerline-1.0.0.zip");
    expect(files).toContain("ledgerline/index.html");
    expect(files).toContain("ledgerline/README.md");
    expect((await q("select 1 from downloads d join users u on u.id = d.user_id where u.email = $1", [email])).length).toBe(1);

    await page.goto(`/account/orders/${o.id}/invoice`);
    await expect(page.getByText(`INV-SF-`)).toBeVisible();
    await expect(page.getByText("$35.10").last()).toBeVisible();
    expect((await lastEmail(email)).subject).toMatch(/is ready to download/);

    // per-customer limit: the code can't be used twice
    await page.goto("/cart");
    await page.goto("/products/pipewise");
    await page.getByRole("button", { name: "Add to cart" }).click();
    await page.goto("/cart");
    await page.fill("#code", "WELCOME10");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.locator("p[role=alert]")).toContainText("already used");
  });

  test("owned products can't be bought twice", async ({ page }) => {
    const email = await register(page);
    await buyNow(page, "signal-login");
    await page.getByRole("button", { name: /Get it now/ }).click();
    await page.waitForURL(/\/checkout\/success\//);
    await expectOwned(email, "signal-login");
    expect((await order(email)).payment_provider).toBe("free");
    await page.goto("/products/signal-login");
    await expect(page.getByText("You own this")).toBeVisible();
  });

  test("PayPal: approve, capture on return, charged in USD even when browsing in KES", async ({ page }) => {
    const email = await register(page);
    await page.goto("/products/pipewise");
    await page.getByLabel("Currency").selectOption("KES");
    await expect(page.getByText("KES 6,321").first()).toBeVisible();
    await page.getByRole("button", { name: "Buy now" }).click();
    await page.waitForURL("**/checkout");
    await page.getByText("PayPal", { exact: true }).click();
    await expect(page.getByText("Charged in USD.")).toBeVisible();
    await page.getByRole("button", { name: /Pay \$49/ }).click();
    await page.waitForURL(/paypal\/approve/);
    await page.getByRole("button", { name: "Approve payment" }).click();
    await page.waitForURL(/\/checkout\/success\//);
    const o = await order(email);
    expect(o).toMatchObject({ status: "paid", currency: "USD", total: 4900, payment_provider: "paypal" });
    expect((await q<{ capture_ref: string }>("select capture_ref from payments where order_id = $1", [o.id]))[0].capture_ref).toMatch(/^CAP/);
    await expectOwned(email, "pipewise");
    await page.getByLabel("Currency").selectOption("USD");
  });

  test("M-Pesa: STK push in KES, callback + query confirm, page updates itself", async ({ page }) => {
    const email = await register(page);
    await page.goto("/products/orbit-metrics");
    await page.getByLabel("Currency").selectOption("KES");
    await page.getByRole("button", { name: "Buy now" }).click();
    await page.waitForURL("**/checkout");
    await page.getByText("M-Pesa", { exact: true }).click();
    await page.fill("#phone", "12345");
    await page.getByRole("button", { name: /Pay KES/ }).click();
    await expect(page.locator("p[role=alert]")).toContainText("valid Safaricom number");
    await page.fill("#phone", "0712 345 678");
    await page.getByRole("button", { name: /Pay KES 5,805/ }).click();
    await page.waitForURL(/\/checkout\/pending\//);
    await expect(page.getByRole("heading", { name: "Check your phone" })).toBeVisible();
    await page.waitForURL(/\/checkout\/success\//, { timeout: 30_000 });
    const o = await order(email);
    expect(o).toMatchObject({ status: "paid", currency: "KES", total: 580500, payment_provider: "mpesa" });
    const pay = (await q<{ phone: string; capture_ref: string }>("select phone, capture_ref from payments where order_id = $1", [o.id]))[0];
    expect(pay.phone).toBe("254712345678");
    expect(pay.capture_ref).toMatch(/^S[0-9A-F]{8}$/);
    await expectOwned(email, "orbit-metrics");
    await page.getByLabel("Currency").selectOption("USD");
  });

  test("M-Pesa: cancelled on the phone → order fails, nothing granted", async ({ page }) => {
    const email = await register(page);
    await page.goto("/products/bookly");
    await page.getByLabel("Currency").selectOption("KES");
    await page.getByRole("button", { name: "Buy now" }).click();
    await page.waitForURL("**/checkout");
    await page.getByText("M-Pesa", { exact: true }).click();
    await page.fill("#phone", "0700000001"); // emulator: numbers ending in 1 cancel
    await page.getByRole("button", { name: /Pay KES/ }).click();
    await expect(page.getByRole("heading", { name: "The payment didn't go through" })).toBeVisible({ timeout: 30_000 });
    expect((await order(email)).status).toBe("failed");
    await expectOwned(email, "bookly", false);
    await page.getByLabel("Currency").selectOption("USD");
  });

  test("Paystack: redirect, signed webhook, verify", async ({ page }) => {
    const email = await register(page);
    await buyNow(page, "basketry");
    await page.getByText("Paystack", { exact: true }).click();
    await page.getByRole("button", { name: /Pay \$35/ }).click();
    await page.waitForURL(/paystack\/pay/);
    await page.getByRole("button", { name: "Pay" }).click();
    await page.waitForURL(/\/checkout\/success\//);
    expect((await order(email)).status).toBe("paid");
    await expectOwned(email, "basketry");
  });

  test("bundle purchase grants every product in the collection", async ({ page }) => {
    const email = await register(page);
    await page.goto("/collections/dashboard-essentials");
    await page.getByRole("button", { name: "Buy now" }).click();
    await page.waitForURL("**/checkout");
    await page.getByRole("button", { name: /Pay \$119/ }).click();
    await page.waitForURL(/stripe\/pay/);
    await page.getByRole("button", { name: "Pay" }).click();
    await page.waitForURL(/\/checkout\/success\//);
    for (const s of ["ledgerline", "orbit-metrics", "pipewise", "stockroom"]) await expectOwned(email, s);
    await page.goto("/account/library");
    await expect(page.getByRole("link", { name: "Download", exact: true })).toHaveCount(4);
  });

  test("cancelling on the gateway leaves the cart intact and grants nothing", async ({ page }) => {
    const email = await register(page);
    await buyNow(page, "launchpad");
    await page.getByRole("button", { name: /Pay \$19/ }).click();
    await page.waitForURL(/stripe\/pay/);
    await page.getByRole("link", { name: "Cancel" }).click();
    await expect(page.getByRole("heading", { name: "Payment cancelled" })).toBeVisible();
    expect((await order(email)).status).toBe("cancelled");
    await expectOwned(email, "launchpad", false);
    await page.goto("/cart");
    await expect(page.getByRole("link", { name: "Launchpad" })).toBeVisible();
  });

  test("anonymous cart merges into the account at sign-up", async ({ page }) => {
    await page.goto("/products/studio-folio");
    await page.getByRole("button", { name: "Add to cart" }).click();
    await expect(page.getByRole("status")).toContainText("Added");
    await register(page);
    await page.goto("/cart");
    await expect(page.getByRole("link", { name: "Studio Folio" })).toBeVisible();
    await expect(page.getByLabel(/Cart, 1 item/)).toBeVisible();
  });

  test("buy-now while signed out asks to sign in, then returns to checkout", async ({ page }) => {
    await buyNow(page, "tiered").catch(() => {});
    await expect(page).toHaveURL(/\/login\?next=%2Fcheckout/);
    expect(await productId("tiered")).toBeTruthy();
  });
});
