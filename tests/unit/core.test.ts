import { describe, it, expect, beforeAll } from "vitest";
import { createHmac } from "node:crypto";
import Stripe from "stripe";
import JSZip from "jszip";
import { computeTotals, type Line, type DiscountRule } from "@/lib/pricing";
import { usdToKes, priceIn, formatMoney, percentOff } from "@/lib/money";
import { signPayload, verifyPayload, hmac, safeEqual } from "@/lib/crypto";
import { renderMarkdown } from "@/lib/markdown";
import { slugify } from "@/lib/text";
import { normaliseKenyanPhone, darajaTimestamp } from "@/lib/payments/mpesa";
import { sniff } from "@/lib/uploads";
import { hashPassword, verifyPassword } from "@/lib/password";

const line = (id: string, usd: number, kind: "product" | "collection" = "product"): Line => ({ kind, id, name: id, slug: id, usd, productIds: [id] });

describe("pricing engine", () => {
  const lines = [line("a", 3900), line("b", 1500)];
  it("sums lines in USD", () => {
    const t = computeTotals(lines, "USD", 129, null);
    expect(t).toMatchObject({ subtotal: 5400, discount: 0, total: 5400, totalUsd: 5400 });
  });
  it("converts to KES in whole shillings", () => {
    const t = computeTotals(lines, "KES", 129, null);
    expect(t.lines.map((l) => l.price)).toEqual([503100, 193500]);
    expect(t.total % 100).toBe(0);
  });
  it("applies percentage codes and rounds KES discounts to shillings", () => {
    const rule: DiscountRule = { id: "d", code: "X", type: "percent", value: 15, minSubtotalUsd: 0, productIds: [] };
    expect(computeTotals(lines, "USD", 129, rule)).toMatchObject({ discount: 810, total: 4590 });
    const k = computeTotals(lines, "KES", 129, rule);
    expect(k.discount % 100).toBe(0);
    expect(k.total).toBe(696600 - k.discount);
  });
  it("caps fixed discounts at the eligible subtotal and never goes negative", () => {
    const rule: DiscountRule = { id: "d", code: "X", type: "fixed", value: 99900, minSubtotalUsd: 0, productIds: [] };
    expect(computeTotals(lines, "USD", 129, rule).total).toBe(0);
  });
  it("respects minimum subtotal and product restrictions", () => {
    expect(computeTotals(lines, "USD", 129, { id: "d", code: "X", type: "percent", value: 10, minSubtotalUsd: 10000, productIds: [] }).discountError).toMatch(/at least/);
    const only = computeTotals(lines, "USD", 129, { id: "d", code: "X", type: "percent", value: 50, minSubtotalUsd: 0, productIds: ["b"] });
    expect(only.discount).toBe(750);
    expect(computeTotals(lines, "USD", 129, { id: "d", code: "X", type: "percent", value: 50, minSubtotalUsd: 0, productIds: ["zzz"] }).discountError).toMatch(/doesn't apply/);
  });
  it("honours fixed KES overrides", () => {
    expect(priceIn("KES", 3900, 129, 450000)).toBe(450000);
  });
});

describe("money", () => {
  it("formats", () => {
    expect(formatMoney(3510, "USD")).toBe("$35.10");
    expect(formatMoney(3900, "USD")).toBe("$39");
    expect(formatMoney(503100, "KES")).toBe("KES 5,031");
    expect(usdToKes(1999, 129.5)).toBe(258900);
    expect(percentOff(3900, 5900)).toBe(34);
    expect(percentOff(3900, null)).toBe(0);
  });
});

describe("signed tokens", () => {
  const secret = "s".repeat(40);
  it("round-trips and rejects tampering and expiry", () => {
    const t = signPayload(secret, { u: "user", p: "prod" }, 60);
    expect(verifyPayload(secret, t)).toMatchObject({ u: "user", p: "prod" });
    const [b, s] = t.split(".");
    const forged = Buffer.from(JSON.stringify({ u: "attacker", p: "prod", exp: 9e9 })).toString("base64url");
    expect(verifyPayload(secret, `${forged}.${s}`)).toBeNull();
    expect(verifyPayload("other".repeat(10), t)).toBeNull();
    expect(verifyPayload(secret, signPayload(secret, { u: "x" }, -1))).toBeNull();
    expect(b.length).toBeGreaterThan(10);
  });
  it("safeEqual handles length differences", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abcd")).toBe(false);
  });
});

describe("password hashing", () => {
  it("uses argon2id and verifies", async () => {
    const h = await hashPassword("Correct-horse-42");
    expect(h.startsWith("$argon2id$v=19$m=19456,t=2,p=1$")).toBe(true);
    expect(await verifyPassword(h, "Correct-horse-42")).toBe(true);
    expect(await verifyPassword(h, "wrong")).toBe(false);
    expect(await verifyPassword("garbage", "x")).toBe(false);
  });
});

describe("markdown renderer is XSS-safe", () => {
  it("escapes HTML and only links safe URLs", () => {
    const html = renderMarkdown('<script>alert(1)</script>\n\n[x](javascript:alert(1)) [ok](https://a.b) **b** `c`\n\n- one\n- two');
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain('href="javascript');
    expect(html).toContain('href="https://a.b"');
    expect(html).toContain("<strong>b</strong>");
    expect(html).toContain("<ul><li>one</li><li>two</li></ul>");
  });
  it("slugifies", () => expect(slugify("  Café Dashboard — Pro! ")).toBe("cafe-dashboard-pro"));
});

describe("M-Pesa helpers", () => {
  it("normalises Kenyan numbers", () => {
    expect(normaliseKenyanPhone("0712 345 678")).toBe("254712345678");
    expect(normaliseKenyanPhone("+254 112 345 678")).toBe("254112345678");
    expect(normaliseKenyanPhone("712345678")).toBe("254712345678");
    expect(normaliseKenyanPhone("0812345678")).toBeNull();
    expect(normaliseKenyanPhone("12345")).toBeNull();
  });
  it("timestamps in Nairobi time", () => {
    expect(darajaTimestamp(new Date("2026-12-15T21:05:09Z"))).toBe("20261216000509");
  });
});

describe("upload sniffing", () => {
  let zip: Buffer;
  beforeAll(async () => { const z = new JSZip(); z.file("a.txt", "x"); zip = await z.generateAsync({ type: "nodebuffer" }); });
  it("identifies real file types regardless of names", () => {
    expect(sniff(zip)?.kind).toBe("zip");
    expect(sniff(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]))?.ext).toBe("png");
    expect(sniff(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))?.ext).toBe("jpg");
    expect(sniff(Buffer.from("<html><script>"))).toBeNull();
  });
});

describe("webhook signatures", () => {
  it("Stripe: our webhook secret check accepts genuine and rejects forged signatures", () => {
    const stripe = new Stripe("sk_test_x");
    const payload = JSON.stringify({ id: "evt_1", type: "checkout.session.completed", data: { object: {} } });
    const header = stripe.webhooks.generateTestHeaderString({ payload, secret: "whsec_abc" });
    expect(stripe.webhooks.constructEvent(payload, header, "whsec_abc").id).toBe("evt_1");
    expect(() => stripe.webhooks.constructEvent(payload, header, "whsec_other")).toThrow();
    expect(() => stripe.webhooks.constructEvent(payload.replace("evt_1", "evt_2"), header, "whsec_abc")).toThrow();
  });
  it("Paystack: HMAC-SHA512 of the raw body", () => {
    const body = '{"event":"charge.success"}';
    expect(hmac("sk_live_x", body, "sha512", "hex")).toBe(createHmac("sha512", "sk_live_x").update(body).digest("hex"));
  });
});
