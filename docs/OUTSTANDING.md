# Outstanding requirements & recommendations

Everything in the brief is implemented and covered by tests, with the exceptions and caveats below. Items are ordered by importance for launch.

## Must do before taking real money
1. **Verify each gateway with your own credentials.** The payment code was tested end-to-end against a local emulator of the four APIs, not against the live/sandbox services (no credentials or network access in the build environment). Run one sandbox purchase and one refund per gateway — see the checklist in `docs/PAYMENTS.md`.
2. **Check gateway eligibility.** Stripe must support your business's country. PayPal settles in USD. M-Pesa STK Push needs Daraja go-live approval for your Paybill/Till.
3. **Taxes.** Prices are shown tax-inclusive and no VAT / digital-services tax is calculated. Depending on where you and your customers are, you may need to charge VAT (e.g. Kenya VAT on digital services, EU OSS). Options: add tax rules to `src/lib/pricing.ts`, enable Stripe Tax, or sell through a merchant of record.
4. **Legal pages** (licence, terms, privacy, refunds) are starting templates — have them reviewed and edit them in **Admin → Content**.
5. **Decide on the catalogue.** The dev database holds 370 published, purchasable products (14 launch products and 356 generated ones; see `docs/CATALOGUE.md`). To launch with them, import them into production with `scripts/catalog/import-batch.ts` and review their prices. Otherwise, archive them and add your own. Either way, set your brand name, support e-mail and copy in the admin.

## Not built (out of scope or deliberately left for you to decide)
- **M-Pesa automatic refunds** — needs Daraja Reversal API initiator credentials; refunds are recorded as manual and access is revoked.
- **Direct-to-bucket uploads.** Uploads go through the app server (fine on a VPS/Docker, Render, Railway). On platforms with small body limits (Vercel: 4.5 MB) large ZIPs/videos will fail — use pre-signed S3 uploads if you deploy there.
- **Image resizing / WebP conversion** of uploaded screenshots (served as uploaded; upload ~1440×900 images).
- **Two-factor authentication for admins** — recommended; not implemented.
- **Cookie-consent banner** for Google Analytics (needed for EU visitors).
- **Guest checkout** — an account is required so purchases stay downloadable forever.
- **Licence tiers** (e.g. single vs. extended) — one standard licence per product.
- **More currencies** — USD and KES are built in; adding one means extending the `currency` enum, `money.ts` and the gateways' currency lists.
- **Social login** (Google/GitHub).
- **Docker image build** — the `Dockerfile` and `docker-compose.yml` were written but couldn't be built in this environment (no Docker daemon). The same standalone server they run was tested with `node .next/standalone/server.js`.

## Catalogue caveats
- The 25 mobile-app products are interactive HTML/CSS/JS prototypes of app screens, not native (React Native/Flutter) projects. Their listings say so.
- Generated prices sit inside the reference site's bands, but many products are smaller in scope than the larger reference templates. Review prices before launch.
- The demos run on built-in sample data. Each README explains how to connect a real API.

## Operational recommendations
- Serve `/demo/*` from a separate hostname via your proxy/CDN for defence in depth (demos are already sandboxed with CSP).
- Configure SPF, DKIM and DMARC for the sending domain.
- Turn on bucket versioning and schedule `scripts/backup.sh`; test a restore.
- Add uptime monitoring on `/robots.txt` and error tracking (e.g. Sentry).
