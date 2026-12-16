import { test, expect } from "@playwright/test";
import { q } from "./helpers";

test.describe("Storefront", () => {
  test("home page shows the hero, a live demo and product shelves", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Try it live");
    await expect(page.locator("iframe[title$='live demo']").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Popular right now" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Bundles" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Shop by category" })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("catalogue filters by type, category, price and search", async ({ page }) => {
    await page.goto("/products?type=component");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Components");
    await expect(page.locator("a[href=\'/products/pressable\']:not([aria-hidden])")).toBeVisible();
    await expect(page.locator("a[href=\'/products/ledgerline\']:not([aria-hidden])")).toHaveCount(0);

    await page.goto("/products?price=free");
    await expect(page.getByText("1 product")).toBeVisible();
    await expect(page.locator("a[href=\'/products/signal-login\']:not([aria-hidden])")).toBeVisible();

    await page.goto("/categories/crm");
    await expect(page.locator("a[href=\'/products/pipewise\']:not([aria-hidden])")).toBeVisible();

    await page.goto("/products");
    await page.fill("#catalog-q", "inventory");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page).toHaveURL(/q=inventory/);
    await expect(page.locator("a[href=\'/products/stockroom\']:not([aria-hidden])")).toBeVisible();

    await page.goto("/products?sort=price_asc");
    const first = page.locator("main article a[href^='/products/']:not([aria-hidden])").first();
    await expect(first).toHaveAttribute("href", "/products/signal-login");
  });

  test("⌘K search finds products by technology", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Search products" }).click();
    await page.getByLabel("Search query").fill("react");
    await expect(page.getByRole("option").first()).toBeVisible();
    await expect(page.getByRole("option", { name: /Quickdeck/ })).toBeVisible();
    await page.keyboard.press("Escape");
  });

  test("product page: preview tabs, responsive widths, code, specs, JSON-LD", async ({ page }) => {
    await page.goto("/products/ledgerline");
    await expect(page.getByRole("heading", { level: 1, name: "Ledgerline" })).toBeVisible();
    const frame = page.frameLocator("iframe[title='Ledgerline live demo']");
    await expect(frame.getByRole("heading", { name: /Good morning/ })).toBeVisible();
    await page.getByRole("button", { name: "Phone width" }).click();
    await page.getByRole("tab", { name: /Screenshots/ }).click();
    await expect(page.getByRole("img", { name: /desktop view/ })).toBeVisible();
    await page.getByRole("tab", { name: "Video" }).click();
    await expect(page.locator("video[controls]")).toBeVisible();
    await page.getByRole("tab", { name: "Code" }).click();
    await expect(page.getByRole("button", { name: "script.js" })).toBeVisible();
    await expect(page.getByText("Dependencies")).toBeVisible();
    const ld = JSON.parse((await page.locator("script[type='application/ld+json']").first().textContent())!);
    const product = ld["@graph"].find((x: { "@type": string }) => x["@type"] === "Product");
    expect(product.offers.price).toBe("39.00");
    expect(product.offers.priceSpecification.price).toBe("59.00");
    expect(ld["@graph"].some((x: { "@type": string }) => x["@type"] === "VideoObject")).toBe(true);
  });

  test("full-screen demo and demo sandbox headers", async ({ page, request }) => {
    await page.goto("/preview/pipewise");
    await expect(page.frameLocator("iframe").getByRole("heading", { name: "Q3 pipeline" })).toBeVisible();
    const r = await request.get("/demo/pipewise/index.html");
    expect(r.status()).toBe(200);
    expect(r.headers()["content-security-policy"]).toContain("sandbox");
    expect((await request.get("/demo/pipewise/../../etc/passwd")).status()).toBeGreaterThanOrEqual(400);
  });

  test("React component demos run (module scripts in the sandbox)", async ({ page }) => {
    await page.goto("/products/tiered");
    const frame = page.frameLocator("iframe[title='Tiered live demo']");
    await expect(frame.getByRole("heading", { name: /Simple pricing/ })).toBeVisible();
    await frame.getByRole("radio", { name: "Monthly" }).click();
    await expect(frame.getByText("$29")).toBeVisible();
  });

  test("currency switch shows Kenyan shillings", async ({ page }) => {
    await page.goto("/products/ledgerline");
    await page.getByLabel("Currency").selectOption("KES");
    await expect(page.getByText("KES 5,031").first()).toBeVisible(); // 39 × 129
    await expect(page.getByText("Converted at KES 129 per US dollar.")).toBeVisible();
    await page.getByLabel("Currency").selectOption("USD");
    await expect(page.getByText("$39").first()).toBeVisible();
  });

  test("dark theme toggle persists", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /light and dark/ }).click();
    const theme = await page.evaluate(() => document.documentElement.dataset.theme);
    await page.reload();
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe(theme);
  });

  test("SEO: sitemap, robots, meta tags and OG image", async ({ page, request }) => {
    const sm = await (await request.get("/sitemap.xml")).text();
    expect(sm).toContain("/products/ledgerline");
    expect(sm).toContain("/categories/crm");
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /admin");
    await page.goto("/products/pipewise");
    await expect(page.locator("meta[name='description']")).toHaveAttribute("content", /drag-and-drop/);
    await expect(page.locator("link[rel='canonical']")).toHaveAttribute("href", /\/products\/pipewise$/);
    await expect(page.locator("meta[property='og:image']").first()).toHaveAttribute("content", /\/media\//);
    expect((await request.get("/opengraph-image")).headers()["content-type"]).toContain("image/png");
  });

  test("newsletter signup and product question", async ({ page }) => {
    await page.goto("/products/basketry");
    await page.locator("#inq-msg").fill("Does Basketry support RTL languages?");
    await page.locator("#inq-email").fill("curious@test.local");
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByText(/we usually reply within a day/)).toBeVisible();
    await page.locator("#nl-footer").fill("reader@test.local");
    await page.locator("footer").getByRole("button", { name: "Subscribe" }).click();
    await expect(page.getByText("You're subscribed")).toBeVisible();
    expect((await q("select 1 from newsletter_subscribers where email = 'reader@test.local'")).length).toBe(1);
    expect((await q("select 1 from inquiries where email = 'curious@test.local'")).length).toBe(1);
  });

  test("content pages and 404", async ({ page }) => {
    for (const path of ["/faq", "/license", "/terms", "/privacy", "/refunds", "/changelog", "/collections", "/collections/micro-interactions"]) {
      const r = await page.goto(path);
      expect(r?.status(), path).toBe(200);
    }
    const r = await page.goto("/products/does-not-exist");
    expect(r?.status()).toBe(404);
  });
});
