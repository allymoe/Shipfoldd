import { Check } from "lucide-react";

/** Sign-in pages: the form, with a short reminder of what an account is for beside it on wide screens. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-[1080px] items-start gap-10 px-4 py-12 sm:py-16 lg:grid-cols-[1fr_440px] lg:gap-16">
      <aside className="hidden overflow-hidden rounded-[20px] bg-[#14172e] text-white lg:block dark:bg-[#090b18] dark:ring-1 dark:ring-white/10">
        <div className="kikoi h-1" aria-hidden="true" />
        <div className="p-10">
          <p className="font-display text-[2rem] leading-tight">Your library of templates, kept up to date.</p>
          <ul className="mt-8 space-y-4 text-white/80">
            {["Download anything you've bought, any time", "Every new version included, free", "Invoices for each order, ready to file", "Save favourites while you compare"].map((t) => (
              <li key={t} className="flex gap-3"><Check size={18} className="mt-0.5 shrink-0 text-[#3cc79a]" />{t}</li>
            ))}
          </ul>
          <p className="mt-10 text-sm text-white/55">Pay by card, PayPal or M-Pesa. Prices in US dollars or Kenyan shillings.</p>
        </div>
      </aside>
      <div className="w-full max-w-md justify-self-center lg:max-w-none">{children}</div>
    </div>
  );
}
