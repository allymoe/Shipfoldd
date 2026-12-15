# The 370-product catalogue

The store ships with 370 published products: the 14 original launch products and 356 generated ones. Each of the 356 has its own name, written description, live demo, downloadable source package, desktop and phone screenshots, code preview and price. All 370 have a version file attached and can be bought. No product is listed as "Coming soon".

Per-product status, batch history and the reference mapping are in [`CATALOGUE-TRACKER.md`](CATALOGUE-TRACKER.md).

## What's in it

| Category | Products | Price band of generated products (USD) | What the buyer downloads |
|---|---|---|---|
| SaaS dashboards | 42 | 29–49 | One-page dashboard (HTML/CSS/JS): KPIs, 7/30/90-day chart, searchable/sortable table, panel, light/dark switch |
| CRM | 27 | 29–49 | Same engine, CRM data and panels |
| Finance dashboards | 35 | 29–49 | Same engine, finance data and panels |
| Business apps | 49 | 39–59 | Dashboard-style admin apps (bookings, HR, inventory, clinics…) |
| Landing pages | 31 | 19–35 | Animated hero mock-up, pricing switch, FAQ, validated sign-up |
| Website templates | 35 | 25–39 | Multi-section sites (menus, rooms, tours, listings, gallery lightbox, forms) |
| E-commerce | 21 | 45–69 | Shop front: filters, search, sort, quick view, cart drawer, checkout form, wishlist |
| Mobile apps | 25 | 29–45 | Interactive HTML/CSS phone prototypes, 3 screens each (not native apps) |
| Complete kits | 11 | 89–129 | 7-screen SaaS kits: sign-up, records, plans, team, settings |
| HTML/CSS/JS components | 46 | 5–14 | Sign-in screens, OTP fields, navbars, tabs, accordions, modals, drawers, toasts, steppers, uploaders, pricing tables, carousels, search, 404 pages |
| Animated UI | 27 | 4–7 | Buttons, loaders, toggles, text effects, hover cards |
| React components | 21 | 9–19 | Typed `.tsx` component + Vite/TypeScript demo project (data table, Kanban, date range, command palette…) |

The counts include the 14 launch products in their categories. The reference site was used only for its category structure and price bands. Every concept, name, design, line of copy and line of code here is original, and no product copies one of its designs.

## How it was made and checked

| File | Purpose |
|---|---|
| `scripts/catalog/specs-*.txt` | One line per dashboard / site / shop / app / kit |
| `scripts/catalog/engines/*.ts` | Generators. `components.ts` assembles the hand-written components in `comp-html.ts`, `comp-anim.ts` and `comp-react.ts` (React demos are bundled with esbuild from the exact source the buyer downloads) |
| `scripts/catalog/build.ts` | Writes `seed-assets/catalog/<slug>/{src,demo}` and `manifest.json`. It refuses duplicate names or slugs |
| `scripts/catalog/test_products.py` | Opens every demo at 1440 px and 390 px in Chromium. It fails on any page error, console error, failed request or horizontal overflow on phones, and runs each product's own interaction checks (e.g. "type Kisumu in the search → 8 rows"). It also takes the store screenshots |
| `scripts/catalog/import-batch.ts` | Builds the ZIP, re-opens it to confirm every file is inside, then uploads the demo, screenshots and ZIP to storage and writes the product, images, version and code samples with the existing schema |
| `scripts/catalog/batch.py N` | For batch N: test, then import, then verify live (product page, demo, search, version, images), then update the tracker |

A product counts as complete only when all of these hold: QA passed, the import succeeded, the ZIP was verified, and the live page, demo and search all responded.

## Loading the catalogue into another database (e.g. production)

`seed-assets/catalog/` holds the generated demos, source and screenshots (about 70 MB). Point `DATABASE_URL` and the storage settings (`STORAGE_DRIVER`, S3 variables) at the target, then:

```bash
npm run db:migrate
npx tsx scripts/catalog/build.ts                  # regenerate (deterministic)
python3 -m pip install playwright && python3 -m playwright install chromium
python3 scripts/catalog/test_products.py <slug,slug,...>   # optional: re-run QA / screenshots
# import everything (all slugs from the manifest):
npx tsx --conditions=react-server scripts/catalog/import-batch.ts "$(node -e "console.log(require('./seed-assets/catalog/manifest.json').map(p=>p.slug).join(','))")"
```

The import is idempotent. Re-running it updates a product only when its package has changed. `batch.py` reads `DATABASE_URL` and `STORE_URL` (default `http://localhost:3000`) from the environment, so you can run the full test → import → live-verify pipeline against another deployment.

To launch with your own products instead, skip the import and archive the sample products in **Admin → Products**.

## Limits worth knowing
- **Mobile apps are HTML/CSS/JS prototypes** of app screens, not React Native or Flutter projects. Their listings say so.
- **Scope vs. reference prices.** Prices sit inside the reference's bands for each category, but many generated products are smaller in scope than the larger templates on the reference site. Revisit prices before launch.
- **No fake discounts.** None of the generated products has a "compare-at" (strike-through) price.
- **Sample data only.** Demos run on built-in sample data. Each README explains where to connect a real API.
- **Brand marks.** The social-login demo uses neutral letter glyphs. Swap in official logos according to each provider's brand guidelines.
