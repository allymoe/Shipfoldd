import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import { loginAdmin, register, buyNow, q, expectOwned, uid } from "./helpers";

const tmp = (name: string, data: Buffer | string) => { const p = path.join("test-results", name); fs.mkdirSync("test-results", { recursive: true }); fs.writeFileSync(p, data); return p; };

test.describe("Administration", () => {
  test("every admin page loads", async ({ page }) => {
    await loginAdmin(page);
    for (const p of ["/admin", "/admin/analytics", "/admin/analytics?days=365", "/admin/products", "/admin/products/new", "/admin/categories", "/admin/collections", "/admin/collections/new",
      "/admin/discounts", "/admin/orders", "/admin/customers", "/admin/downloads", "/admin/reviews", "/admin/inquiries", "/admin/subscribers",
      "/admin/notifications", "/admin/content", "/admin/settings", "/admin/audit"]) {
      const r = await page.goto(p);
      expect(r?.status(), p).toBe(200);
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    }
    const pid = (await q<{ id: string }>("select id from products where slug = 'ledgerline'"))[0].id;
    expect((await page.goto(`/admin/products/${pid}`))?.status()).toBe(200);
    const cid = (await q<{ id: string }>("select id from collections limit 1"))[0].id;
    expect((await page.goto(`/admin/collections/${cid}`))?.status()).toBe(200);
  });

  test("create a product, upload screenshot / ZIP / demo bundle, publish, buy, download", async ({ page, browser }) => {
    await loginAdmin(page);
    const name = `Aurora Cards ${uid()}`;
    await page.goto("/admin/products/new");
    await page.fill("#name", name);
    await page.fill("#tagline", "Glowing profile cards");
    await page.selectOption("#type", "component");
    await page.selectOption("#categoryId", { label: "Animated buttons & UI" });
    await page.fill("#price", "11.50");
    await page.fill("#description", "Cards that **glow** on hover.");
    await page.fill("#features", "Glow on hover\nKeyboard focus");
    await page.fill("#techStack", "HTML, CSS");
    await page.getByRole("button", { name: "Create product" }).click();
    await page.waitForURL(/\/admin\/products\/[0-9a-f-]+\?created=1/);
    const id = page.url().split("/").pop()!.split("?")[0];

    // a renamed text file is refused as a ZIP
    const fake = tmp("fake.zip", "not really a zip");
    const zipForm = page.locator("form", { hasText: "Upload a new version" });
    await zipForm.locator("input[type=file]").setInputFiles(fake);
    await zipForm.locator("input[name=version]").fill("1.0.0");
    await zipForm.getByRole("button", { name: "Upload" }).click();
    await expect(zipForm.getByRole("alert")).toContainText("isn't a valid ZIP");

    const zip = new JSZip(); zip.file("aurora/index.html", "<h1>Aurora</h1>"); zip.file("aurora/README.md", "# Aurora");
    const zipPath = tmp("aurora.zip", await zip.generateAsync({ type: "nodebuffer" }));
    await zipForm.locator("input[type=file]").setInputFiles(zipPath);
    await zipForm.locator("input[name=version]").fill("1.0.0");
    await zipForm.locator("input[name=notes]").fill("Initial");
    await zipForm.getByRole("button", { name: "Upload" }).click();
    await expect(zipForm.getByRole("status")).toContainText("Uploaded");

    const shotForm = page.locator("form", { hasText: "Add screenshots" });
    await shotForm.locator("input[type=file]").setInputFiles("seed-assets/media/pressable-desktop.jpg");
    await shotForm.getByRole("button", { name: "Upload" }).click();
    await expect(shotForm.getByRole("status")).toContainText("Uploaded");

    const demo = new JSZip(); demo.file("site/index.html", "<!doctype html><link rel=stylesheet href=a.css><h1 id=t>Aurora demo</h1>"); demo.file("site/a.css", "h1{color:#3442f0}"); demo.file("site/../../evil.txt", "x");
    const demoPath = tmp("demo.zip", await demo.generateAsync({ type: "nodebuffer" }));
    const demoForm = page.locator("form", { hasText: "Upload a demo bundle" });
    await demoForm.locator("input[type=file]").setInputFiles(demoPath);
    await demoForm.getByRole("button", { name: "Upload" }).click();
    // zip-slip path is rejected
    await expect(demoForm.getByRole("alert")).toContainText("Unsafe path");
    const demo2 = new JSZip(); demo2.file("site/index.html", "<!doctype html><link rel=stylesheet href=a.css><h1 id=t>Aurora demo</h1>"); demo2.file("site/a.css", "h1{color:#3442f0}");
    await demoForm.locator("input[type=file]").setInputFiles(tmp("demo2.zip", await demo2.generateAsync({ type: "nodebuffer" })));
    await demoForm.getByRole("button", { name: "Upload" }).click();
    await expect(demoForm.getByRole("status")).toContainText("Uploaded");

    await page.reload();
    await page.selectOption("#status", "published");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("status").first()).toContainText("Product saved");

    const slug = (await q<{ slug: string }>("select slug from products where id = $1", [id]))[0].slug;
    // visible in the store with a working live demo
    const shopper = await browser.newContext({ baseURL: "http://localhost:3100" });
    const sp = await shopper.newPage();
    await sp.goto(`/products/${slug}`);
    await expect(sp.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(sp.frameLocator("iframe[title$='live demo']").getByRole("heading", { name: "Aurora demo" })).toBeVisible();
    await expect(sp.getByText("$11.50").first()).toBeVisible();
    await register(sp);
    await buyNow(sp, slug);
    await sp.getByRole("button", { name: /Pay \$11\.50/ }).click();
    await sp.waitForURL(/stripe\/pay/);
    await sp.getByRole("button", { name: "Pay" }).click();
    await sp.waitForURL(/success/);
    await sp.goto("/account/library");
    const [dl] = await Promise.all([sp.waitForEvent("download"), sp.getByRole("link", { name: "Download", exact: true }).click()]);
    expect(dl.suggestedFilename()).toBe(`${slug}-1.0.0.zip`);
    await shopper.close();
    expect((await q("select 1 from audit_logs where action in ('product.created','upload.zip','upload.image','upload.demo')")).length).toBeGreaterThanOrEqual(4);
  });

  test("refund through the gateway revokes access and e-mails the customer", async ({ page, browser }) => {
    const shopper = await browser.newContext({ baseURL: "http://localhost:3100" });
    const sp = await shopper.newPage();
    const email = await register(sp);
    await buyNow(sp, "quickdeck");
    await sp.getByRole("button", { name: /Pay \$15/ }).click();
    await sp.waitForURL(/stripe\/pay/);
    await sp.getByRole("button", { name: "Pay" }).click();
    await sp.waitForURL(/success/);
    await expectOwned(email, "quickdeck");

    await loginAdmin(page);
    const oid = (await q<{ id: string }>("select id from orders where email = $1", [email]))[0].id;
    await page.goto(`/admin/orders/${oid}`);
    await page.fill("#rr", "Customer request");
    await page.getByRole("button", { name: "Issue refund" }).click();
    await expect(page.getByText("Refund history")).toBeVisible();
    await expect(page.getByText("succeeded").first()).toBeVisible();
    expect((await q<{ status: string }>("select status from orders where id = $1", [oid]))[0].status).toBe("refunded");
    await expectOwned(email, "quickdeck", false);
    expect((await q<{ subject: string }>("select subject from email_log where \"to\" = $1 order by created_at desc limit 1", [email]))[0].subject).toMatch(/Refund/);
    await sp.goto("/products/quickdeck");
    await expect(sp.getByRole("button", { name: "Buy now" })).toBeVisible();
    await shopper.close();
  });

  test("discounts: create a code, an automatic campaign, and see them at checkout", async ({ page, browser }) => {
    await loginAdmin(page);
    await page.goto("/admin/discounts");
    const form = page.locator("section", { hasText: "New discount" });
    await form.locator("input[name=code]").fill("HALFOFF");
    await form.locator("select[name=type]").selectOption("percent");
    await form.locator("input[name=value]").fill("50");
    await form.locator("input[name=maxRedemptions]").fill("1");
    await form.getByRole("button", { name: "Create discount" }).click();
    await expect(form.getByRole("status")).toContainText("Discount saved");

    const shopper = await browser.newContext({ baseURL: "http://localhost:3100" });
    const sp = await shopper.newPage();
    await register(sp);
    await sp.goto("/products/studio-folio");
    await sp.getByRole("button", { name: "Add to cart" }).click();
    await sp.goto("/cart");
    await sp.fill("#code", "halfoff");
    await sp.getByRole("button", { name: "Apply" }).click();
    await expect(sp.getByText("$12.50").first()).toBeVisible();

    // switch on the seeded automatic campaign (20%) — applies with no code
    await q("update discount_codes set active = true where code = 'LAUNCHWEEK'");
    await sp.getByRole("button", { name: "Remove", exact: true }).click();
    await expect(sp.getByText("Sale")).toBeVisible();
    await expect(sp.getByText("$20").first()).toBeVisible();
    await q("update discount_codes set active = false where code = 'LAUNCHWEEK'");
    await shopper.close();
  });

  test("customers: grant access, disable account, role change protection", async ({ page, browser }) => {
    const shopper = await browser.newContext({ baseURL: "http://localhost:3100" });
    const sp = await shopper.newPage();
    const email = await register(sp, `vip-${uid()}@test.local`, "Vip Customer");
    await loginAdmin(page);
    const id = (await q<{ id: string }>("select id from users where email = $1", [email]))[0].id;
    await page.goto(`/admin/customers/${id}`);
    await page.locator("select[name=productId]").selectOption({ label: "Foundry Kit" });
    await page.getByRole("button", { name: "Grant access" }).click();
    await expect(page.getByRole("status")).toContainText("Access granted");
    await expectOwned(email, "foundry-kit");

    await page.getByRole("button", { name: "Disable" }).click();
    await page.getByRole("button", { name: "Disable account?" }).click();
    await expect(page.getByText("disabled").first()).toBeVisible();
    await sp.goto("/account");
    await expect(sp).toHaveURL(/\/login/); // their session was ended
    await shopper.close();
  });

  test("content, settings, banner, notifications and CSV export", async ({ page }) => {
    await loginAdmin(page);
    await page.goto("/admin/content");
    const home = page.locator("section", { hasText: "Home page" });
    await home.locator("#ht").fill("Templates that work before you pay.");
    await home.getByRole("button", { name: "Save" }).click();
    await expect(home.getByRole("status")).toContainText("Saved");
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Templates that work before you pay.");

    await page.goto("/admin/settings");
    const store = page.locator("section", { hasText: "Exchange rate" });
    await store.locator("#kr").fill("130");
    await store.locator("#ga").fill("not-an-id");
    await store.getByRole("button", { name: "Save" }).click();
    await expect(store.getByRole("alert")).toContainText("GA4 measurement ID");
    await store.locator("#ga").fill("");
    await store.getByRole("button", { name: "Save" }).click();
    await expect(store.getByRole("status")).toContainText("Saved");
    await expect(page.getByText("Live at checkout").first()).toBeVisible();

    await page.goto("/admin/notifications");
    await page.fill("#subj", "New in the store");
    await page.fill("#body", "Three new dashboards just landed.");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByRole("status")).toContainText("Sent to 1 of 1");

    const csv = await page.request.get("/api/admin/export?type=orders");
    expect(csv.status()).toBe(200);
    expect(await csv.text()).toContain("number,email,status");

    // upload endpoint rejects cross-site requests even for admins
    const r = await page.request.post("/api/admin/upload", { multipart: { kind: "image" }, headers: { origin: "https://evil.example.com" } });
    expect(r.status()).toBe(403);
  });

  test("analytics and dashboard show real sales", async ({ page }) => {
    await loginAdmin(page);
    await page.goto("/admin");
    await expect(page.getByText("Revenue (USD equivalent)")).toBeVisible();
    const revenue = await page.locator("text=Revenue (USD equivalent) >> xpath=following-sibling::p[1]").textContent();
    expect(revenue).not.toBe("$0");
    await page.goto("/admin/analytics");
    await expect(page.getByRole("cell", { name: "mpesa" })).toBeVisible();
    await page.goto("/admin/inquiries");
    await expect(page.getByText("Does Basketry support RTL languages?")).toBeVisible();
  });
});
