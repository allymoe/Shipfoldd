# Phase 1 — Reference research & implementation plan

Reference studied: codeandchill.store (rendered with a headless browser on 2026-12-15, plus its
public sitemap). Only *functionality and user journeys* were noted. No code, copy, names, images or
other assets were taken. Shipfold is an independent brand with its own design, copy and implementation.

## What the reference does (functional summary)

| Area | Observed behaviour | Shipfold equivalent |
|---|---|---|
| Navigation | Logo, promo strip (site-wide sale), search with keyboard shortcut, theme toggle | Header with announcement bar (admin-editable), ⌘K command search, dark/light toggle, currency switch, cart, account |
| Catalogue | Three product types (templates, components, apps), ~370 products; niche landing pages ("CRM templates", "HR dashboards"…) | Product **types** + 12 **categories** + **collections**; filters on type, category, tech, price, free; sort |
| Collections | Bundles with a bundle price and "save X%" vs. buying one by one | Collections with optional bundle price; buying a bundle grants every product in it |
| Product page | Sale price vs regular price, likes & views, key facts (type, built with, deps, code size, version, updated, licence), buy now, add to cart, live preview in new tab on a separate demo domain, "code peek", what's in the zip, usage steps per framework, FAQ, ask-a-question form, related products, bundle upsell | All of this, plus screenshots gallery, video preview, in-page responsive preview (desktop/tablet/mobile), full-screen demo, reviews, favourites |
| Purchasing | Buy now → checkout, cart, refund guarantee, VAT note, external checkout provider | Cart + buy now, discount codes & automatic campaigns, Stripe / PayPal / M-Pesa / Paystack, USD & KES |
| Delivery | Download link always serves the newest version, free updates, changelog | Versioned files per product; entitled customers always get the latest version; public changelog |
| Content pages | FAQ, licence, privacy, changelog | FAQ, licence, privacy, terms (editable in admin), changelog |
| SEO | Product JSON-LD with offers & strike-through price, breadcrumbs, VideoObject, OG images 1200×630, sitemap | Same set implemented natively |

## Main user journeys

1. **Discover** — home → category/collection/search → product.
2. **Evaluate** — screenshots, video, live responsive preview, full-screen demo, code peek, specs, reviews.
3. **Buy** — add to cart / buy now → sign in or register → choose currency & payment method → pay → server verifies → order paid.
4. **Receive** — instant entitlement, receipt e-mail with invoice; Library page lists protected downloads.
5. **Return** — account: orders, invoices, downloads (always newest version), favourites, profile.
6. **Operate (admin)** — products, files, media, previews, categories, collections, prices, discounts, customers, orders & refunds, downloads log, analytics, content, notifications, settings, audit log.

## Delivery phases

1. Research (this file).
2. Architecture & database → `02-architecture.md`, `src/db/schema.ts`, `drizzle/`.
3. Storefront UI.
4. Backend & database access layer.
5. Auth, payments, digital delivery.
6. Admin dashboard.
7. Tests (unit + browser end-to-end against local gateway emulators) → `TESTING-REPORT.md`.
8. Production prep: Dockerfile, env template, backups, deployment docs.
