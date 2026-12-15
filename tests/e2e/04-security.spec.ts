import { test, expect } from "@playwright/test";
import { createHmac } from "node:crypto";
import { register, buyNow, q, productId, expectOwned } from "./helpers";

const STRIPE_WH = "whsec_test_emulator";
const signStripe = (payload: string) => { const t = Math.floor(Date.now() / 1000); return `t=${t},v1=${createHmac("sha256", STRIPE_WH).update(`${t}.${payload}`).digest("hex")}`; };

test.describe("Security", () => {
  test("security headers on pages", async ({ request }) => {
    const h = (await request.get("/")).headers();
    expect(h["content-security-policy"]).toContain("frame-ancestors 'self'");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["x-powered-by"]).toBeUndefined();
  });

  test("downloads need a session, a matching signed link and an active entitlement", async ({ page, browser, request }) => {
    const pid = await productId("signal-login");
    const anon = await request.get(`/download/${pid}?t=x`, { maxRedirects: 0 });
    expect(anon.status()).toBe(303);

    const email = await register(page);
    await buyNow(page, "signal-login");
    await page.getByRole("button", { name: /Get it now/ }).click();
    await page.waitForURL(/success/);
    await page.goto("/account/library");
    const href = await page.getByRole("link", { name: "Download", exact: true }).getAttribute("href");

    // a different signed-in customer can't use the link
    const other = await browser.newContext({ baseURL: "http://localhost:3100" });
    const op = await other.newPage();
    await register(op);
    expect((await op.request.get(href!)).status()).toBe(403);
    // …and can't mint their own access to a product they don't own
    expect((await op.request.get(`/download/${pid}?t=forged.token`)).status()).toBe(403);
    await other.close();

    // owner works, until the entitlement is revoked
    expect((await page.request.get(href!)).status()).toBe(200);
    await q("update entitlements set revoked_at = now() where user_id = (select id from users where email = $1)", [email]);
    expect((await page.request.get(href!)).status()).toBe(403);
  });

  test("forged or unsigned webhooks are rejected", async ({ request }) => {
    const body = JSON.stringify({ id: "evt_forged", type: "checkout.session.completed", data: { object: { id: "cs_x" } } });
    expect((await request.post("/api/webhooks/stripe", { data: body, headers: { "Stripe-Signature": "t=1,v1=deadbeef", "Content-Type": "application/json" } })).status()).toBe(400);
    expect((await request.post("/api/webhooks/paystack", { data: { event: "charge.success", data: { reference: "x" } }, headers: { "x-paystack-signature": "bad" } })).status()).toBe(400);
    expect((await request.post("/api/webhooks/mpesa/wrong-secret", { data: {} })).status()).toBe(404);
  });

  test("a validly signed webhook replayed twice is processed once", async ({ page, request }) => {
    const email = await register(page);
    await buyNow(page, "toggle-garden");
    await page.getByRole("button", { name: /Pay \$7/ }).click();
    await page.waitForURL(/stripe\/pay/);
    await page.getByRole("button", { name: "Pay" }).click();
    await page.waitForURL(/success/);
    const sales = (await q<{ sales_count: number }>("select sales_count from products where slug = 'toggle-garden'"))[0].sales_count;
    const { provider_ref } = (await q<{ provider_ref: string }>("select p.provider_ref from payments p join orders o on o.id = p.order_id where o.email = $1", [email]))[0];
    const ev = (await q<{ event_id: string; payload: unknown }>("select event_id, payload from payment_events where payload->'data'->'object'->>'id' = $1", [provider_ref]))[0];
    const payload = JSON.stringify(ev.payload);
    const r = await request.post("/api/webhooks/stripe", { data: payload, headers: { "Stripe-Signature": signStripe(payload), "Content-Type": "application/json" } });
    expect(await r.json()).toMatchObject({ duplicate: true });
    expect((await q<{ sales_count: number }>("select sales_count from products where slug = 'toggle-garden'"))[0].sales_count).toBe(sales);
    expect((await q("select 1 from entitlements e join users u on u.id = e.user_id where u.email = $1", [email])).length).toBe(1);
  });

  test("an amount mismatch reported by the gateway is never fulfilled", async ({ page }) => {
    const email = await register(page);
    await buyNow(page, "stockroom");
    await page.getByRole("button", { name: /Pay \$59/ }).click();
    await page.waitForURL(/stripe\/pay/);
    // simulate tampering: our record says a different amount than the gateway session
    await q("update payments set amount = 100 where order_id = (select id from orders where email = $1)", [email]);
    await page.getByRole("button", { name: "Pay" }).click();
    await expect(page.getByRole("heading", { name: "The payment didn't go through" })).toBeVisible();
    await expectOwned(email, "stockroom", false);
    expect((await q("select 1 from audit_logs where action = 'payment.amount_mismatch'")).length).toBeGreaterThan(0);
  });

  test("a forged M-Pesa success callback can't unlock a cancelled payment", async ({ page, request }) => {
    const email = await register(page);
    await page.goto("/products/studio-folio");
    await page.getByLabel("Currency").selectOption("KES");
    await page.getByRole("button", { name: "Buy now" }).click();
    await page.waitForURL("**/checkout");
    await page.getByText("M-Pesa", { exact: true }).click();
    await page.fill("#phone", "0711111111"); // the emulator will report "cancelled by user"
    await page.getByRole("button", { name: /Pay KES/ }).click();
    await page.waitForURL(/pending/);
    const ref = (await q<{ provider_ref: string }>("select p.provider_ref from payments p join orders o on o.id = p.order_id where o.email = $1", [email]))[0].provider_ref;
    const forged = { Body: { stkCallback: { MerchantRequestID: "x", CheckoutRequestID: ref, ResultCode: 0, ResultDesc: "ok", CallbackMetadata: { Item: [{ Name: "Amount", Value: 3225 }, { Name: "MpesaReceiptNumber", Value: "FAKE123" }] } } } };
    await request.post("/api/webhooks/mpesa/cb-secret-0123456789abcdef0123456789", { data: forged });
    await expect(page.getByRole("heading", { name: "The payment didn't go through" })).toBeVisible({ timeout: 30_000 });
    await expectOwned(email, "studio-folio", false);
    await page.getByLabel("Currency").selectOption("USD");
  });

  test("hostile input is handled safely", async ({ request, page }) => {
    expect((await request.get("/products?q=%27%3B%20drop%20table%20users%3B--")).status()).toBe(200);
    expect((await request.get("/api/search?q=" + encodeURIComponent("<script>alert(1)</script>"))).status()).toBe(200);
    expect((await request.get("/media/..%2F..%2Fprivate%2Fproducts")).status()).toBe(404);
    const r = await page.goto("/login?next=//evil.example.com");
    expect(r?.status()).toBe(200);
    expect((await q("select 1 from users")).length).toBeGreaterThan(0);
  });
});
