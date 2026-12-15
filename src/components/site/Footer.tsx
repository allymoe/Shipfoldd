import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { listCategories } from "@/lib/catalog";
import { Logo } from "./Logo";
import { NewsletterForm } from "./NewsletterForm";

export async function Footer() {
  const [s, cats] = await Promise.all([getSettings(), listCategories()]);
  const year = new Date().getFullYear();
  return (
    <footer className="mt-24 border-t border-line bg-surface print:hidden">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.3fr_2fr]">
        <div className="max-w-sm">
          <Logo name={s.siteName} />
          <p className="mt-4 text-sm leading-relaxed text-ink-2">{s.description}</p>
          <div className="mt-6">
            <p className="mb-2 text-sm font-semibold">New releases, once or twice a month</p>
            <NewsletterForm />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          <div>
            <h2 className="mb-3 text-sm font-semibold">Browse</h2>
            <ul className="space-y-2 text-sm text-ink-2">
              {cats.filter((c) => c.count > 0).slice(0, 8).map((c) => <li key={c.id}><Link className="hover:text-ink" href={`/categories/${c.slug}`}>{c.name}</Link></li>)}
              <li><Link className="hover:text-ink" href="/collections">Bundles</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="mb-3 text-sm font-semibold">Help</h2>
            <ul className="space-y-2 text-sm text-ink-2">
              <li><Link className="hover:text-ink" href="/faq">FAQ</Link></li>
              <li><Link className="hover:text-ink" href="/license">Licence</Link></li>
              <li><Link className="hover:text-ink" href="/changelog">Changelog</Link></li>
              <li><a className="hover:text-ink" href={`mailto:${s.supportEmail}`}>Contact support</a></li>
            </ul>
          </div>
          <div>
            <h2 className="mb-3 text-sm font-semibold">Account</h2>
            <ul className="space-y-2 text-sm text-ink-2">
              <li><Link className="hover:text-ink" href="/account/library">Your library</Link></li>
              <li><Link className="hover:text-ink" href="/account/orders">Orders &amp; invoices</Link></li>
              <li><Link className="hover:text-ink" href="/terms">Terms</Link></li>
              <li><Link className="hover:text-ink" href="/privacy">Privacy</Link></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-ink-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {year} {s.siteName}. Prices in USD or KES. Taxes may apply depending on your country.</p>
          <p>Card payments by Stripe · PayPal · M-Pesa</p>
        </div>
      </div>
    </footer>
  );
}
