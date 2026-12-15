/** Original sample catalogue used by `npm run db:seed`. Replace with your own products in the admin. */

export const CATEGORIES = [
  ["website-templates", "Website templates", "Complete multi-section websites for studios, shops and services."],
  ["react-components", "React components", "Typed, accessible React components you drop into an existing app."],
  ["html-css-js", "HTML, CSS & JS components", "Framework-free components that work in any page."],
  ["saas-dashboards", "SaaS dashboards", "Analytics and admin dashboards for software products."],
  ["crm", "CRM systems", "Pipelines, contacts and deal tracking for sales teams."],
  ["ecommerce", "E-commerce templates", "Storefronts with product grids, bags and checkout screens."],
  ["finance-dashboards", "Finance dashboards", "Cash flow, invoices, budgets and investment views."],
  ["business-apps", "Business management apps", "Inventory, operations and back-office tools."],
  ["mobile-apps", "Mobile app templates", "Phone-sized app screens and flows."],
  ["landing-pages", "Landing pages", "Single pages built to convert visitors into sign-ups."],
  ["animated-ui", "Animated buttons & UI", "Micro-interactions: buttons, toggles, loaders and feedback."],
  ["complete-kits", "Complete kits", "Full website and app kits with every page you need."],
] as const;

type Seed = {
  slug: string; name: string; tagline: string; type: "template" | "component" | "app"; category: string;
  price: number; compareAt?: number; featured?: boolean; tech: string[]; deps: number; tags: string[];
  description: string; features: string[]; included: string[]; installation?: string; docs: string;
  sourceDir?: string; // defaults to the demo folder
  codeFiles: string[]; // files shown in the "Code" tab
};

const STATIC_INSTALL = `1. Unzip the download and open the folder in your editor.
2. Run \`npm install\` and then \`npm run dev\` to start the local preview (or simply open \`index.html\` in a browser).
3. Change the colours in the \`:root\` block at the top of \`style.css\` — everything else follows.
4. Copy the folder into your project, or paste the markup into an existing page and link \`style.css\` and \`script.js\`.`;

const REACT_INSTALL = `1. Unzip the download and run \`npm install\`.
2. Start the playground with \`npm run dev\`.
3. Copy the component file from \`src/\` into your app — it has no dependencies beyond React 18 or 19.
4. Import the styles from \`src/styles.css\`, or move the class rules into your own stylesheet or Tailwind layer.`;

export const PRODUCTS: Seed[] = [
  {
    slug: "ledgerline", name: "Ledgerline", tagline: "A calm finance dashboard for cash flow, spend and runway",
    type: "template", category: "finance-dashboards", price: 39, compareAt: 59, featured: true,
    tech: ["HTML", "CSS", "JavaScript", "Canvas"], deps: 0, tags: ["finance", "dashboard", "cash flow", "fintech"],
    description: `Ledgerline is a finance overview for founders and finance teams: what's in the bank, what came in, what went out and how many months that buys you.

The cash-flow chart is drawn on a canvas with no chart library, so the whole template stays tiny and you can restyle every pixel. Numbers count up on load, the range switch redraws the chart, and the transaction list filters as you type.`,
    features: ["Animated KPI counters", "Dependency-free canvas line chart with 7/30/90-day ranges", "Spend-by-team bars", "Searchable transactions table", "Sidebar with a progress card", "Collapses cleanly to a single column on phones"],
    included: ["`index.html`, `style.css` and `script.js` — the full source", "A README with the colour tokens and how to plug in real data", "A ready dev setup: `npm install`, `npm run dev`", "Licence for unlimited personal and client projects"],
    docs: `## Plugging in your data
The demo data lives at the top of \`script.js\` in the \`tx\` array. Replace it with a \`fetch()\` to your API and call \`render()\` again.

## Theming
All colours are CSS variables on \`:root\`: \`--a\` is income, \`--b\` is spend and \`--r\` marks negative change.`,
    codeFiles: ["index.html", "style.css", "script.js"],
  },
  {
    slug: "pipewise", name: "Pipewise", tagline: "A sales CRM with a drag-and-drop deal pipeline",
    type: "template", category: "crm", price: 49, compareAt: 69, featured: true,
    tech: ["HTML", "CSS", "JavaScript"], deps: 0, tags: ["crm", "kanban", "sales", "pipeline"],
    description: `Pipewise gives a sales team one screen for the whole quarter. Deals sit in stage columns, totals update as you drag cards between them, and search narrows the board instantly.

It uses the native HTML drag-and-drop API — no libraries — and the board scrolls sideways on small screens.`,
    features: ["Drag cards between pipeline stages", "Live column and pipeline totals", "Hot / warm / cold deal tags", "Instant search across company and deal", "\"New deal\" quick-add", "Top navigation for contacts, companies and reports"],
    included: ["Full HTML, CSS and JavaScript source", "README with the data format and stage configuration", "Vite dev setup", "Unlimited client-project licence"],
    docs: `## Stages
Edit the \`stages\` array in \`script.js\` to rename or add columns. Deals reference a stage by name.

## Saving changes
Pipewise is front-end only. In the \`drop\` handler, send the deal's new stage to your backend before calling \`render()\`.`,
    codeFiles: ["script.js", "style.css"],
  },
  {
    slug: "orbit-metrics", name: "Orbit Metrics", tagline: "A dark SaaS analytics dashboard with animated charts",
    type: "template", category: "saas-dashboards", price: 45, featured: true,
    tech: ["HTML", "CSS", "JavaScript", "SVG"], deps: 0, tags: ["saas", "analytics", "dark", "mrr"],
    description: `Orbit Metrics shows the numbers a software company checks every morning: MRR, active users, retention and churn, revenue by plan and the activation funnel.

Sparklines draw themselves in with SVG stroke animation and the stacked revenue bars grow in sequence, so the page feels alive without a charting library.`,
    features: ["Four KPI tiles with animated SVG sparklines", "Stacked revenue-by-plan bars with tooltips", "Activation funnel", "Metric switch that replays the chart", "Dark theme built on CSS variables"],
    included: ["Full source in plain HTML, CSS and JavaScript", "README with theming notes", "Vite dev setup", "Unlimited client-project licence"],
    docs: `## Colours
\`--a\`, \`--b\` and \`--c\` are the three plan colours used in the bars and the funnel. Swap them for your brand.`,
    codeFiles: ["index.html", "style.css", "script.js"],
  },
  {
    slug: "basketry", name: "Basketry", tagline: "A warm storefront template with a slide-out bag",
    type: "template", category: "ecommerce", price: 35,
    tech: ["HTML", "CSS", "JavaScript"], deps: 0, tags: ["shop", "store", "ecommerce", "homeware"],
    description: `Basketry is a small-shop storefront for makers and boutiques: an editorial hero, category filters, a product grid and a bag that slides in from the side.

Pair it with any checkout — Shopify Buy Button, Stripe Payment Links or your own backend.`,
    features: ["Serif editorial hero", "Category filter chips", "Product grid with add-to-bag", "Slide-out bag with subtotal", "Sticky header", "Two-column grid on phones"],
    included: ["Full source", "README explaining how to connect a checkout", "Vite dev setup", "Licence"],
    docs: `## Products
Products are the \`P\` array in \`script.js\`: name, category, price and colour. Load them from your catalogue API instead.`,
    codeFiles: ["script.js", "style.css"],
  },
  {
    slug: "launchpad", name: "Launchpad", tagline: "A SaaS landing page with a live chat mock-up in the hero",
    type: "template", category: "landing-pages", price: 19, compareAt: 29,
    tech: ["HTML", "CSS", "JavaScript"], deps: 0, tags: ["landing page", "saas", "marketing", "hero"],
    description: `Launchpad is a one-page site for a software launch. The hero shows the product doing its job — a support chat that types a reply — instead of a static screenshot.

Below it: a logo strip, three feature cards and a closing call-to-action band.`,
    features: ["Hero with an animated chat demo", "Logo strip", "Feature cards", "Closing CTA band", "Responsive navigation"],
    included: ["Full source", "README", "Vite dev setup", "Licence"],
    docs: "Edit the copy directly in `index.html`. The chat reply text lives in `script.js`.",
    codeFiles: ["index.html", "style.css"],
  },
  {
    slug: "pressable", name: "Pressable", tagline: "Twelve animated buttons that respond when you click them",
    type: "component", category: "animated-ui", price: 9, compareAt: 14, featured: true,
    tech: ["CSS", "JavaScript"], deps: 0, tags: ["buttons", "animation", "micro-interactions"],
    description: `Pressable is a set of twelve buttons with feedback built in: press-down, progress fill, paper-plane send, add-to-cart bounce with a counter, hold-to-delete, copied tick, shimmer, like burst, arrow slide, ring loader, magnetic and pointer glow.

Every button is a real \`<button>\` and works with the keyboard.`,
    features: ["12 distinct interactions", "Pure CSS where possible, a few lines of JS where needed", "Keyboard accessible", "Each button is self-contained — copy just the one you need"],
    included: ["All 12 buttons in one demo page", "README listing the class name for each", "Licence"],
    docs: "Each button uses a class from `.b1` to `.b12`. Copy the matching CSS block and, where present, the matching lines from `script.js`.",
    codeFiles: ["style.css", "script.js"],
  },
  {
    slug: "toggle-garden", name: "Toggle Garden", tagline: "Eight accessible switches built on real checkboxes",
    type: "component", category: "html-css-js", price: 7,
    tech: ["CSS"], deps: 0, tags: ["toggle", "switch", "checkbox", "accessible"],
    description: `Toggle Garden is eight switch styles — day/night, classic pill, squish, yes/no, lamp, neon, flip and sprout — and every one is a native checkbox underneath, so forms, keyboards and screen readers work as expected.

CSS only. No JavaScript.`,
    features: ["8 switch styles", "Zero JavaScript", "Visible keyboard focus", "Works inside any form"],
    included: ["`index.html` and `style.css`", "README", "Licence"],
    docs: "Wrap a checkbox and an empty `<span>` in a `<label class=\"t pill\">`. Change `pill` for any other style name.",
    codeFiles: ["style.css", "index.html"],
  },
  {
    slug: "quickdeck", name: "Quickdeck", tagline: "A ⌘K command menu for React with fuzzy search",
    type: "component", category: "react-components", price: 15,
    tech: ["React", "TypeScript"], deps: 2, tags: ["command palette", "react", "search", "keyboard"],
    description: `Quickdeck is a command palette for React apps. Open it with ⌘K or Ctrl K, type a few letters, and move with the arrow keys.

Results are ranked by a small fuzzy scorer that prefers consecutive letters and word starts, and commands are grouped under headings. It's one file and about 100 lines.`,
    features: ["⌘K / Ctrl K shortcut", "Fuzzy ranking with keyword aliases", "Grouped results", "Full keyboard navigation", "Light and dark themes via CSS variables", "Typed `Command` interface"],
    included: ["`src/CommandMenu.tsx` — the component", "`src/main.tsx` — a playground", "`src/styles.css`", "Vite + TypeScript setup", "Licence"],
    installation: REACT_INSTALL,
    docs: "```tsx\n<CommandMenu open={open} onOpenChange={setOpen} commands={[\n  { id: \"new\", label: \"Create project\", group: \"Actions\", run: createProject },\n]} />\n```",
    sourceDir: "react/quickdeck",
    codeFiles: ["src/CommandMenu.tsx", "src/main.tsx"],
  },
  {
    slug: "tiered", name: "Tiered", tagline: "A React pricing table with yearly and currency switches",
    type: "component", category: "react-components", price: 12,
    tech: ["React", "TypeScript"], deps: 2, tags: ["pricing", "react", "saas", "billing"],
    description: `Tiered is a pricing table component with a monthly/yearly switch, a currency picker (USD and KES out of the box) and a short animation whenever the price changes.

Pass your plans as props; highlight one as "Most popular".`,
    features: ["Monthly / yearly toggle with discount badge", "Currency switch with your own rates", "Highlighted plan", "Animated price change", "Accessible radio-group semantics"],
    included: ["`src/PricingTable.tsx`", "Playground and styles", "Vite + TypeScript setup", "Licence"],
    installation: REACT_INSTALL,
    docs: "Props: `plans`, `yearlyDiscount` (default 0.2) and `currencies` — a map of currency code to multiplier, e.g. `{ USD: 1, KES: 129 }`.",
    sourceDir: "react/tiered",
    codeFiles: ["src/PricingTable.tsx"],
  },
  {
    slug: "bookly", name: "Bookly", tagline: "Salon and spa booking app screens, built in HTML and CSS",
    type: "app", category: "mobile-apps", price: 29,
    tech: ["HTML", "CSS", "JavaScript"], deps: 0, tags: ["mobile", "booking", "salon", "app"],
    description: `Bookly is a set of phone screens for a booking app: discover nearby salons, pick a day and a free time slot, and confirm.

Built in HTML and CSS at phone size, so it's easy to port to React Native, Flutter or a PWA.`,
    features: ["Home with search, categories and nearby list", "Business page with day picker", "Time slots with unavailable states", "Sticky booking summary", "Prices in KES"],
    included: ["Full source", "README with porting notes", "Licence"],
    docs: "Each phone screen is a `.screen` block in `index.html`. Time-slot logic is in `script.js`.",
    codeFiles: ["index.html", "script.js"],
  },
  {
    slug: "stockroom", name: "Stockroom", tagline: "An inventory manager with stock levels and purchase orders",
    type: "app", category: "business-apps", price: 59, compareAt: 79,
    tech: ["HTML", "CSS", "JavaScript"], deps: 0, tags: ["inventory", "warehouse", "operations", "back office"],
    description: `Stockroom is the main screen of an inventory system: totals, low-stock alerts, a searchable item table with stock meters, category filter and bulk "create purchase order".

Designed for shops and distributors that track a few hundred to a few thousand SKUs.`,
    features: ["Summary cards with low-stock count", "Search and category filter", "Stock-level meters", "Status badges: in stock, reorder, out of stock", "Bulk select with toast confirmation"],
    included: ["Full source", "README with the item data format", "Licence"],
    docs: "Items are `[name, sku, category, onHand, reorderAt]` tuples in `script.js`. Status is derived from `onHand` and `reorderAt`.",
    codeFiles: ["script.js", "style.css"],
  },
  {
    slug: "studio-folio", name: "Studio Folio", tagline: "A bold portfolio site for design studios and freelancers",
    type: "template", category: "website-templates", price: 25,
    tech: ["HTML", "CSS", "JavaScript"], deps: 0, tags: ["portfolio", "agency", "studio", "website"],
    description: `Studio Folio leads with big, staggered type and lets the work do the talking: tilt-on-hover project cards, a numbered services list and a contact footer.`,
    features: ["Staggered headline entrance", "3D tilt project cards", "Services list with hover indent", "Large contact footer", "Responsive down to phones"],
    included: ["Full source", "README", "Licence"],
    docs: "Replace the coloured `.img` blocks with your project images. The tilt effect is in `script.js`.",
    codeFiles: ["index.html", "style.css"],
  },
  {
    slug: "foundry-kit", name: "Foundry Kit", tagline: "Landing, sign-up, dashboard, billing and settings in one SaaS kit",
    type: "template", category: "complete-kits", price: 129, compareAt: 199, featured: true,
    tech: ["HTML", "CSS", "JavaScript"], deps: 0, tags: ["saas", "starter", "kit", "billing", "auth"],
    description: `Foundry Kit is the front end of a SaaS product before you've written one: marketing landing page, sign-up, the app dashboard, billing plans and settings — all in one consistent design.

Five screens — landing, sign-up, dashboard, billing and settings — share one design system. The download contains exactly the screens shown in the demo.`,
    features: ["Landing page", "Sign-up and workspace creation", "Dashboard with usage chart", "Billing with current plan", "Settings form", "One shared design system"],
    included: ["All pages in plain HTML/CSS/JS", "Shared stylesheet with tokens", "README with a page map", "Licence"],
    docs: "Each screen is a `<section data-p=…>`; split them into separate files when you move them into your app.",
    codeFiles: ["index.html", "style.css"],
  },
  {
    slug: "signal-login", name: "Signal Login", tagline: "A glassy sign-in screen with a password-strength signal",
    type: "component", category: "html-css-js", price: 0,
    tech: ["HTML", "CSS", "JavaScript"], deps: 0, tags: ["login", "sign in", "form", "free"],
    description: `A free sign-in screen to try the store end to end. Four signal bars fill as the password gets stronger, with a live hint under the field.`,
    features: ["Frosted-glass card", "Password strength bars", "Live, screen-reader friendly hint", "Free to use"],
    included: ["Full source", "Licence"],
    docs: "Connect the form's submit handler in `script.js` to your auth endpoint.",
    codeFiles: ["script.js", "style.css"],
  },
];

export const COLLECTIONS = [
  { slug: "dashboard-essentials", name: "Dashboard essentials", description: "Finance, SaaS analytics, CRM and inventory dashboards — the four screens most products need.", bundle: 119, featured: true, products: ["ledgerline", "orbit-metrics", "pipewise", "stockroom"] },
  { slug: "micro-interactions", name: "Micro-interactions", description: "Buttons, toggles, a command menu, a pricing table and a sign-in screen that respond to every click.", bundle: 29, featured: true, products: ["pressable", "toggle-garden", "quickdeck", "tiered", "signal-login"] },
  { slug: "launch-a-saas", name: "Launch a SaaS", description: "Landing page, full SaaS kit, pricing and sign-in — everything to go live.", bundle: 139, featured: true, products: ["launchpad", "foundry-kit", "tiered", "signal-login"] },
];

export const PAGES: Record<string, { title: string; body: string }> = {
  license: { title: "Licence", body: `## In short
When you buy a product you get a permanent, worldwide, non-exclusive licence to use it in as many personal and client projects as you like.

## You can
- Use the product in unlimited websites and apps, for yourself or for clients.
- Modify it as much as you want.
- Use it in commercial products, including ones you sell, as long as the product isn't the main thing being sold.

## You can't
- Resell, share or give away the source files, modified or not.
- Include the files in a template, theme or UI kit that you sell or distribute.
- Claim you created the original design.

## Updates
Updates are free. Your download always serves the newest version.

*Review this licence with a lawyer before launch — it's a starting point, not legal advice.*` },
  terms: { title: "Terms of sale", body: `## Digital products
All products are delivered as downloads. Access is granted as soon as your payment is confirmed.

## Prices and taxes
Prices are shown in US dollars and, where selected, Kenyan shillings. Taxes may apply depending on your country.

## Refunds
See the [refund policy](/refunds).

## Accounts
You're responsible for keeping your password safe. We may disable accounts that share downloads publicly.

*Have these terms reviewed by a lawyer for your jurisdiction before launch.*` },
  privacy: { title: "Privacy policy", body: `## What we collect
Your name, e-mail address, order history and, for invoices, your country. Payment details are handled by the payment provider you choose — we never see or store card numbers or M-Pesa PINs.

## Why
To deliver your purchases, send receipts, provide support and, only if you opt in, tell you about new releases.

## Analytics
If enabled, we use Google Analytics to understand which pages are useful.

## Your rights
You can ask us to export or delete your data at any time by e-mailing support.

*Adapt this policy to your company and the laws that apply to you (e.g. GDPR, Kenya Data Protection Act 2019).*` },
  refunds: { title: "Refund policy", body: `If a product doesn't work the way its live demo shows, contact us within 14 days of purchase and we'll refund you in full.

Refunds go back to the original payment method. Card and PayPal refunds usually appear within 5–10 days; M-Pesa refunds are sent to the paying number.

When a refund is issued, access to the product's downloads is removed.` },
};
