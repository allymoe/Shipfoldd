# Shipfold — digital products marketplace

A complete store for selling website templates, React and HTML/CSS/JS components, dashboards and app templates — with live demos, card / PayPal / M-Pesa payments, instant protected downloads and a full admin.

"Shipfold" is a placeholder brand: rename it in **Admin → Settings** (store name) and replace the logo in `src/components/site/Logo.tsx` and `src/app/icon.svg`.

## Run it on GitHub (Codespaces)

1. On the repository page, choose **Code → Codespaces → Create codespace on main**.
2. Wait for setup to finish (about 5–8 minutes the first time). It installs dependencies, starts PostgreSQL, migrates, loads all 370 products and builds the app.
3. The store opens on the forwarded port **3000**. If it doesn't, open the **Ports** tab and click the globe icon next to port 3000. If port 3000 isn't listed, click **Add Port** and enter `3000`.
   Codespaces ports are **private** by default (only you, signed in to GitHub, can open them). The product live demos run in a locked-down sandbox frame that doesn't carry your GitHub sign-in, so on a private port they appear **unstyled**. To see them properly, right-click port 3000 → **Port Visibility → Public**. Note that this lets anyone with the link open the store until the codespace stops. Demos are unaffected on localhost and in a real deployment.
4. The admin login for that codespace is in `.devcontainer/admin-login.txt`.

Every push to `main` also runs **CI** (`.github/workflows/ci.yml`): type check, unit tests, production build and the full browser end-to-end suite against PostgreSQL.

## What's inside

**Storefront** — home page with an interactive live-demo stage · catalogue with search (Postgres full-text), filters by type, category, technology and price, sorting · ⌘K instant search · product pages with live demo (desktop / tablet / phone widths, full-screen), screenshots, hover/preview video, code preview, specs, changelog, docs, installation, reviews from verified owners, pre-sale questions · bundles · USD/KES switch · dark & light themes · mobile-first.

**Commerce** — cart and buy-now · discount codes and automatic sale campaigns · Stripe (Visa/Mastercard/Apple Pay/Google Pay), PayPal, M-Pesa STK Push, Paystack · server-side verification of every payment · order confirmation, receipts and printable invoices · customer library that always serves the newest version · refunds that revoke access.

**Admin** (`/admin`) — products (details, pricing, ZIP versions, screenshots, video, live-demo bundles, code snippets, SEO), categories, collections/bundles, discounts, orders & refunds, customers (grant/revoke access, disable, roles), download log, analytics, reviews, messages, newsletter subscribers, e-mail notifications, site content (home page, FAQ, banners, legal pages), settings (exchange rate, gateways, analytics), audit log, CSV exports.

**Security** — Argon2id passwords, revocable DB sessions, role checks on every admin action, rate limiting (Postgres-backed), signed + entitlement-checked downloads, signed/verified webhooks with replay protection, amount checks, sandboxed demos, upload type sniffing and ZIP-slip protection, CSP and security headers, audit trail.

## Quick start (local)

Requirements: Node 22+, PostgreSQL 14+.

```bash
npm install
cp .env.example .env.local        # set DATABASE_URL, APP_URL=http://localhost:3000, APP_SECRET; STORAGE_DRIVER=local; EMAIL_DRIVER=log
createdb shipfold
npm run db:migrate
npm run db:seed                   # optional: 14 original sample products with demos, screenshots and ZIPs (+ admin if SEED_ADMIN_* set)
npm run admin:create -- --email you@example.com
npm run dev                       # http://localhost:3000 — admin at /admin
```

With `EMAIL_DRIVER=log`, e-mails (verification, reset links, receipts) print to the server console and appear in **Admin → Settings → Recent e-mails**.

Payments appear at checkout once their keys are in the environment and they're switched on in **Admin → Settings** — see **docs/PAYMENTS.md**.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Develop, build, run |
| `npm run db:migrate` | Apply SQL migrations in `drizzle/` |
| `npm run db:generate` | Create a new migration after editing `src/db/schema.ts` |
| `npm run db:seed` | Load the 14 launch products (`-- --reset` to replace them) |
| `python3 scripts/catalog/batch.py status` | Rebuild the 370-product catalogue tracker (`docs/CATALOGUE-TRACKER.md`); see `docs/CATALOGUE.md` to generate, test and import the full catalogue |
| `npm run admin:create -- --email …` | Create or promote an administrator |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Browser end-to-end tests against a local gateway emulator (Playwright) |
| `npm run backup` | Gzipped `pg_dump`, optional copy to S3 |

## Documentation

| | |
|---|---|
| `docs/01-research-and-plan.md` | Reference-site analysis, user journeys, delivery phases |
| `docs/02-architecture.md` | Stack, request and payment flow, database schema |
| `docs/PAYMENTS.md` | Setting up Stripe, PayPal, M-Pesa (Daraja) and Paystack; go-live checklist |
| `docs/DEPLOYMENT.md` | Hosting, Docker, backups, updates, **admin login setup** |
| `TESTING-REPORT.md` | What was tested and the results |
| `docs/OUTSTANDING.md` | What's left before launch, and what was deliberately not built |
| `.env.example` | Every environment variable, explained |

## Project layout

```
src/app/(store)/        storefront pages (home, products, product, cart, checkout, account, content)
src/app/admin/          admin dashboard
src/app/api/            webhooks, search, order status, admin upload/export
src/app/demo/           sandboxed live-demo file server     src/app/download/  protected downloads
src/app/actions/        server actions (store, checkout, auth, account, admin)
src/lib/                auth, pricing, orders, payments/*, storage/*, email, catalog, analytics, rate-limit, audit
src/db/schema.ts        database schema                      drizzle/           SQL migrations
scripts/                migrate, seed, create-admin, backup  seed-assets/       sample demos, sources, media
tests/                  unit/, e2e/, mock-gateways/
```
