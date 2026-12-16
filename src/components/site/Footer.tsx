import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { listCategories } from "@/lib/catalog";
import { Logo } from "./Logo";
import { NewsletterForm } from "./NewsletterForm";

export async function Footer() {
  const [s, cats] = await Promise.all([getSettings(), listCategories()]);
  const year = new Date().getFullYear();
  return (
    <footer className="mt-28 bg-[#14172e] text-white print:hidden dark:bg-[#090b18] [--line:rgba(255,255,255,0.12)]">
      <div className="kikoi h-1" aria-hidden="true" />
      <div className="mx-auto grid max-w-[1320px] gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.3fr_2fr]">
        <div className="max-w-sm">
          <span className="[--ink:#f3f4fa] [--bg:#14172e]"><Logo name={s.siteName} /></span>
          <p className="mt-4 text-sm leading-relaxed text-white/70">{s.description}</p>
          <div className="mt-6">
            <p className="mb-2 text-sm font-semibold">New releases, once or twice a month</p>
            <NewsletterForm />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          <div>
            <h2 className="mb-3 text-sm font-semibold text-white">Browse</h2>
            <ul className="space-y-2 text-sm text-white/70">
              {cats.filter((c) => c.count > 0).slice(0, 8).map((c) => <li key={c.id}><Link className="hover:text-white" href={`/categories/${c.slug}`}>{c.name}</Link></li>)}
              <li><Link className="hover:text-white" href="/collections">Bundles</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="mb-3 text-sm font-semibold text-white">Help</h2>
            <ul className="space-y-2 text-sm text-white/70">
              <li><Link className="hover:text-white" href="/faq">FAQ</Link></li>
              <li><Link className="hover:text-white" href="/license">Licence</Link></li>
              <li><Link className="hover:text-white" href="/changelog">Changelog</Link></li>
              <li><a className="hover:text-white" href={`mailto:${s.supportEmail}`}>Contact support</a></li>
            </ul>
          </div>
          <div>
            <h2 className="mb-3 text-sm font-semibold text-white">Account</h2>
            <ul className="space-y-2 text-sm text-white/70">
              <li><Link className="hover:text-white" href="/account/library">Your library</Link></li>
              <li><Link className="hover:text-white" href="/account/orders">Orders &amp; invoices</Link></li>
              <li><Link className="hover:text-white" href="/terms">Terms</Link></li>
              <li><Link className="hover:text-white" href="/privacy">Privacy</Link></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-4 py-5 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {year} {s.siteName}. Prices in USD or KES. Taxes may apply depending on your country.</p>
          <p>Pay by card, PayPal or M-Pesa</p>
        </div>
      </div>
    </footer>
  );
}
