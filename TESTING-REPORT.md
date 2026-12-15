# Testing report

**Date:** 16 December 2026 (re-run after the catalogue work) · **Build:** Next.js 16.5 production build (`next build` + `next start`) · **Database:** PostgreSQL 16 · **Browser:** Google Chrome (Playwright 1.66)

| Suite | Command | Result |
|---|---|---|
| Type check | `npm run typecheck` | ✅ no errors |
| Unit tests | `npm test` | ✅ **17 / 17 passed** |
| End-to-end (browser) | `npm run test:e2e` | ✅ **40 / 40 passed** (1.6 min) |
| Catalogue product QA | `python3 scripts/catalog/batch.py N` (18 batches) | ✅ **356 / 356 generated products passed**: interaction checks at desktop and phone widths, ZIP verified, live page, demo and search confirmed |
| Fresh clone from GitHub | `git clone` → `npm ci` → new empty database → `db:migrate` → `db:seed` → catalogue import → `npm run build` → `npm start` | ✅ 370 products imported, 0 build errors; 40/40 e2e and 17/17 unit tests pass from the clone; 68/68 real pages return 200 with no console errors, failed requests or phone-width overflow (desktop + 390 px); browser journeys pass: catalogue filters/sort/pagination/search, ⌘K search, live React demo in the product page, KES switch, guest cart, sign-up, free checkout → library → ZIP download, sign out/in, admin dashboard and all 15 admin sections |
| Live catalogue walk | Playwright across `/products` pages 1–16 | ✅ **370 unique products** listed, 370/370 product pages load with a Buy button, 0 "Coming soon", sort and search work |

## Catalogue QA (356 generated products)
Every generated product went through an automated browser check before it was listed. The check opened the demo in Chromium at 1440×900 and 390×844 and failed the product on any JavaScript error, console error, failed request or phone-width horizontal overflow. It then ran the product's own interaction script: 2–14 steps, 8 on average (for example: filter a dashboard table and confirm the row count drops; enter a wrong OTP and confirm the error, then the right one; drag a Kanban card and confirm the WIP limit turns red; sort a React data table and select a page of rows). Each product was then imported, and its ZIP was re-opened to confirm every file was inside. Finally the live product page, demo URL, `/api/search`, version row and images were each verified. Products that failed on the first run were fixed and re-tested before their batch could close. Details are in `docs/CATALOGUE.md` and `docs/CATALOGUE-TRACKER.md`.

Two store fixes came out of the final walk-through. First, an out-of-range `?page=` used to show "Page 31 of 16" with an empty grid; it now shows the last page. Second, search now also matches product tags, so for example "otp" finds the five verification-code components.

## How payments were tested — and what that does and doesn't prove

No real gateway credentials were available in the build environment, and its network blocks the gateways' sandbox hosts. So the end-to-end suite runs the real app against **`tests/mock-gateways/server.ts`**, a local emulator that implements the documented request and response shapes of Stripe Checkout Sessions, PayPal Orders v2, Safaricom Daraja STK Push + STK Query, and Paystack Transactions, hosts fake "payment pages", and **signs webhooks exactly like the real services** (Stripe `t=…,v1=` HMAC-SHA256, Paystack HMAC-SHA512). The app's Stripe calls go through the official `stripe` SDK.

This proves the full order lifecycle, the verification logic, idempotency and the security checks end-to-end. It does **not** prove that the live services accept your specific account settings. **Before launch, run one sandbox purchase per gateway with your own keys** (checklist in `docs/PAYMENTS.md`). That step is listed in `docs/OUTSTANDING.md`.

## Unit tests (`tests/unit/core.test.ts`)
- Pricing engine: USD sums; KES conversion in whole shillings; percentage and fixed codes; caps at zero; minimum subtotal; product-restricted codes; fixed KES overrides.
- Money formatting and sale-percentage maths.
- Signed download tokens: round-trip, tampered payload, wrong secret, expiry; constant-time compare.
- Argon2id hashing with OWASP parameters; wrong-password and malformed-hash handling.
- Markdown renderer: HTML escaped, `javascript:` links dropped.
- M-Pesa: phone normalisation (07…, 01…, +254…), Daraja timestamps in Nairobi time.
- Upload sniffing by magic bytes (ZIP, PNG, JPEG; HTML refused).
- Stripe webhook signature verification (genuine accepted, wrong secret and modified body rejected); Paystack HMAC.

## End-to-end tests (`tests/e2e/`)

**Storefront (11):** home hero + live demo + shelves + bundle counts; catalogue filters (type, price, category, search, sort); ⌘K search; product page (live demo iframe renders, phone width, screenshots, video, code tab, specs, Product/Video JSON-LD with strike-through price); full-screen demo; demo sandbox CSP header and path traversal; React demos (ES modules inside the sandbox); USD↔KES switch; dark mode persists; sitemap, robots, meta/canonical/OG tags, OG image; newsletter and product questions; content pages and 404.

**Accounts (5):** register → e-mail verification (single-use token) → sign out → sign in; weak password and duplicate e-mail rejected; `httpOnly` + `SameSite=Lax` session cookie; wrong password + brute-force lockout after 8 attempts (audited); password reset by e-mail signs out other sessions and doesn't reveal whether an address exists; customers blocked from admin pages, upload API and exports.

**Buying & delivery (10):**
- Card via Stripe: invalid code, `WELCOME10` applied ($39 → $35.10), redirect, pay, webhook + return URL both verify, order paid once, entitlement, payment record, discount redemption, ZIP download (contents checked), download logged, invoice, receipt e-mail, per-customer code limit.
- Free product checkout; owned products show "You own this".
- PayPal: approve → capture on return → charged in USD while browsing in KES.
- M-Pesa: invalid number rejected, STK push in KES (KES 5,805), callback + STK Query confirm, waiting page moves to success by itself, receipt number stored.
- M-Pesa cancelled on the phone → order failed, nothing granted.
- Paystack: redirect, signed webhook, verification.
- Bundle purchase grants all four products.
- Cancel on the gateway page → order cancelled, cart kept.
- Anonymous cart merges into the account at sign-up; buy-now when signed out goes to sign-in.

**Security (7):** security headers (CSP, nosniff, referrer policy, no `X-Powered-By`); downloads need session + user-bound signed link + active entitlement (other users get 403, revoked access gets 403); forged Stripe/Paystack signatures and wrong M-Pesa callback secret rejected; replayed valid webhook processed once (no double sales count or entitlement); **amount mismatch from the gateway is never fulfilled** and is audited; **forged M-Pesa success callback can't unlock a payment Safaricom reports as cancelled**; SQL-injection and XSS strings in search, path traversal on media, open redirect on `next=`.

**Administration (7):** all 21 admin pages load; create a product → reject a fake ZIP → upload ZIP, screenshot, demo bundle (zip-slip archive rejected) → publish → a shopper sees the live demo, buys and downloads it; refund through the gateway revokes access and e-mails the customer; create a 50% code and see it at checkout; switch on an automatic campaign and see the sale price; grant a product to a customer; disable an account (signs them out); edit home-page content and see it live; settings validation (GA ID) and save; broadcast test e-mail; CSV export; cross-origin upload refused even for admins; dashboard and analytics show the test sales.

## Defects found by the tests and fixed
| Defect | Fix |
|---|---|
| Category and bundle counts showed 0 (unqualified column inside a correlated sub-query) | Qualified the column names in `catalog.ts`, admin categories/collections/customers |
| Live demos lost their CSS (trailing-slash redirect broke relative URLs) | Demo URLs now point at the entry file (`/demo/<slug>/index.html`) |
| After an M-Pesa error, retrying could submit a **different payment method** (React resets uncontrolled form fields after an action) | Method and phone number are now held in state and sent through a hidden field |
| `/admin/downloads` crashed (`day` used as an alias without `AS`) | Fixed the SQL |
| Utility classes (`hidden`, `h-12`, `w-full`) were overridden by component CSS — e.g. "Sign in" overflowed the phone header | Moved component classes into `@layer components` |
| Amount-mismatch orders stayed "awaiting payment" | They are now marked failed |
| ZIP-slip paths were silently normalised by the ZIP library | Uploads with `..` or absolute paths in any entry are now refused |

## Re-running
```bash
createdb shipfold_test            # once; the suite drops and recreates it every run
npm run build
npm test && npm run test:e2e      # needs Chrome; set CHROME_PATH if it isn't /usr/bin/google-chrome
```
