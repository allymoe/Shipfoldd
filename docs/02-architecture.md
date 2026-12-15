# Phase 2 — Architecture & database

## Stack

| Layer | Choice | Why |
|---|---|---|
| Web framework | **Next.js 16** (App Router, React 19, server components, server actions) | One codebase for storefront, admin and API; server rendering for SEO |
| Styling / motion | **Tailwind CSS 4**, **Motion** (Framer Motion), Bricolage Grotesque + Geist | Design tokens in CSS variables → light & dark themes |
| Database | **PostgreSQL 14+** via **Drizzle ORM** (SQL migrations in `drizzle/`) | Pure-JS ORM (no binary engine), typed queries, plain SQL migrations |
| Auth | Own session auth: **Argon2id** hashes, random 256-bit session tokens stored as SHA-256, `httpOnly`/`SameSite=Lax`/`Secure` cookie | No third-party dependency, revocable sessions |
| Files | Storage driver: **S3-compatible** (AWS S3, Cloudflare R2, MinIO, Backblaze…) or local disk for development | Private ZIPs + public media, short-lived signed download URLs |
| Payments | Provider modules: **Stripe Checkout**, **PayPal Orders v2**, **M-Pesa Daraja STK Push**, **Paystack** | Common interface: `start → verify (server-to-server) → refund` |
| E-mail | Resend API or any SMTP (Nodemailer); `log` driver for development | Transactional receipts, resets, broadcasts |
| Tests | Vitest (unit) + Playwright (browser end-to-end) + local gateway emulator | Full purchase journeys without touching real money |

## Request flow

```
Browser ──► Next.js (server components / server actions / route handlers)
              │  src/lib/auth.ts        sessions, roles
              │  src/lib/catalog.ts     product queries, full-text search
              │  src/lib/pricing.ts     single pure price engine (cart = checkout = order)
              │  src/lib/orders.ts      create order → start payment → confirm → fulfil → refund
              │  src/lib/payments/*     stripe · paypal · mpesa · paystack
              │  src/lib/storage/*      local | s3
              ▼
          PostgreSQL                  S3 bucket (public/… media & demos, private/… ZIPs)
              ▲
Gateways ──► /api/webhooks/{stripe|paypal|paystack|mpesa/<secret>}  (signature check → idempotent event log → re-verify with gateway → fulfil)
```

### Payment verification (never trust the browser)
1. The server prices the cart from the database and creates an `order` + `order_items`.
2. The server starts the payment with the gateway and stores a `payments` row with the gateway reference and the **exact amount/currency it asked for**.
3. Confirmation can arrive three ways — webhook, return URL, or the "waiting" page poll. All three call `confirmPayment()`, which **asks the gateway server-to-server** (Stripe session retrieve, PayPal capture, Daraja STK query, Paystack verify).
4. Fulfilment happens only if the gateway says paid **and** amount + currency match. Mismatches are failed, audited and e-mailed to the admin.
5. `markOrderPaid()` locks the order row (`SELECT … FOR UPDATE`), so concurrent webhook + return calls fulfil exactly once. Webhook events are stored with a unique `(provider, event_id)` to ignore replays.

### Protected delivery
`/download/<productId>?t=<token>` requires: a signed-in user, an HMAC-signed 5-minute token bound to that user and product, and an active (non-revoked) entitlement. With S3 the response is a 60-second pre-signed URL; locally the file is streamed. Every download is logged.

### Live demos
Demo bundles (ZIP of static files) are extracted to `public/previews/<product>/…` and served from `/demo/<slug>/…` with `Content-Security-Policy: sandbox allow-scripts …`. Demos run in an opaque origin: they can't read store cookies or call the store as the visitor, even when opened directly.

## Database (32 tables)

```
users ─┬─< sessions               auth_tokens (verify e-mail / reset, hashed, single-use)
       ├─< orders ─┬─< order_items >── products / collections
       │           ├─< payments ──< refunds
       │           └─< entitlements >── products        (partial unique: one active per user+product)
       ├─< downloads >── product_versions
       ├─< reviews, favorites, carts ─< cart_items
categories ─< products ─┬─< product_images, product_versions (ZIPs), product_code_samples
                        ├─< collection_products >── collections (bundle price)
                        └─< product_views_daily
discount_codes (codes + automatic campaigns)   payment_events (webhook idempotency log)
settings (site config JSON)  pages (legal/content)  banners  broadcasts  newsletter_subscribers
inquiries  email_log  audit_logs  rate_limits
```

Money is stored as **integers in minor units** (cents). Products are priced in USD; KES prices are converted at the admin-set rate (rounded to whole shillings for M-Pesa) unless a fixed KES price is set. Each order stores its currency, rate and a USD total for reporting.

Search uses a generated, weighted `tsvector` column with a GIN index (name > tagline > description), plus name/technology `ILIKE` fallbacks.

Schema source: `src/db/schema.ts`. Migrations: `drizzle/0000_init.sql` (generate new ones with `npm run db:generate` after editing the schema).
