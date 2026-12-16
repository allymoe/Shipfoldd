import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

export type FaqItem = { q: string; a: string };
export type SiteSettings = {
  siteName: string;
  tagline: string;
  description: string;
  supportEmail: string;
  kesPerUsd: number;
  gaMeasurementId: string;
  refundDays: number;
  heroTitle: string;
  heroSubtitle: string;
  trustPoints: string[];
  payments: { stripe: boolean; paypal: boolean; mpesa: boolean; paystack: boolean };
  faq: FaqItem[];
  socials: { label: string; url: string }[];
};

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: "Shipfold",
  tagline: "Templates and components you can watch working before you buy.",
  description:
    "Website templates, React components, dashboards and full app templates. Try every live demo, pay once, download instantly and get free updates.",
  supportEmail: "support@example.com",
  kesPerUsd: 129,
  gaMeasurementId: "",
  refundDays: 14,
  heroTitle: "Try it live. Then take the code.",
  heroSubtitle:
    "Templates, dashboards and UI components that run right here in your browser. Pay by card, PayPal or M-Pesa and download the source as soon as you're done.",
  trustPoints: [
    "Live demo for every product",
    "Instant download after payment",
    "Free updates to every version",
    "Use in unlimited client projects",
  ],
  payments: { stripe: true, paypal: true, mpesa: true, paystack: false },
  faq: [
    { q: "How do I get my files?", a: "As soon as your payment is confirmed, the product appears in your Library with a download button. We also email you a receipt with a link to it." },
    { q: "Do I get updates?", a: "Yes. Your download always serves the newest version of the product, at no extra cost." },
    { q: "Which payment methods do you accept?", a: "Visa and Mastercard (through Stripe), PayPal, and M-Pesa for customers in Kenya. Prices can be shown in US dollars or Kenyan shillings." },
    { q: "Can I use a template for client work?", a: "Yes. The standard licence covers unlimited personal and client projects. You can't resell or redistribute the source itself." },
    { q: "What if it doesn't work for me?", a: "If a product doesn't work the way its live demo shows, contact us within 14 days of purchase for a full refund." },
  ],
  socials: [],
};

export const getSettings = cache(async (): Promise<SiteSettings> => {
  const row = await db.query.settings.findFirst({ where: eq(schema.settings.key, "site") });
  const stored = (row?.value ?? {}) as Partial<SiteSettings>;
  return { ...DEFAULT_SETTINGS, ...stored, payments: { ...DEFAULT_SETTINGS.payments, ...(stored.payments ?? {}) } };
});

export async function saveSettings(patch: Partial<SiteSettings>) {
  const current = await getSettings();
  const value = { ...current, ...patch };
  await db.insert(schema.settings).values({ key: "site", value })
    .onConflictDoUpdate({ target: schema.settings.key, set: { value, updatedAt: new Date() } });
  return value;
}
