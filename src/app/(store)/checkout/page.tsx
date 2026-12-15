import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { checkoutSummary } from "@/lib/summary";
import { availableProviders, chargeCurrency } from "@/lib/payments";
import { computeTotals } from "@/lib/pricing";
import { formatMoney } from "@/lib/money";
import { resolveDiscount } from "@/lib/discounts";
import { PaymentForm } from "@/components/checkout/PaymentForm";
import { DiscountForm } from "@/components/checkout/CartControls";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const user = await requireUser("/checkout");
  const sum = await checkoutSummary();
  if (sum.totals.lines.length === 0) redirect("/cart");
  const providers = await availableProviders();
  const { rule } = await resolveDiscount(sum.code, user.id);
  const methods = providers.map((p) => {
    const c = chargeCurrency(p, sum.currency);
    const t = c === sum.currency ? sum.totals : computeTotals(sum.totals.lines, c, sum.settings.kesPerUsd, rule);
    return {
      id: p.id, label: p.label, description: p.description, chargeLabel: formatMoney(t.total, c),
      note: c !== sum.currency ? `Charged in ${c}${c === "KES" ? ` at KES ${sum.settings.kesPerUsd} per dollar` : ""}.` : null,
    };
  });
  const fmt = (n: number) => formatMoney(n, sum.currency);
  return (
    <div className="mx-auto max-w-5xl px-4 pt-10 sm:px-6">
      <h1 className="font-display text-4xl font-bold">Checkout</h1>
      <p className="mt-2 text-ink-2">Signed in as {user.email}. Your files will be in your library as soon as the payment clears.</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="card p-6">
          <PaymentForm methods={methods} free={sum.totals.total === 0} totalLabel={fmt(sum.totals.total)} />
        </div>
        <aside className="card h-fit space-y-4 p-5">
          <h2 className="font-semibold">Order summary</h2>
          <ul className="space-y-2 text-sm">
            {sum.totals.lines.map((l) => <li key={l.kind + l.id} className="flex justify-between gap-3"><span>{l.name}</span><span>{l.price === 0 ? "Free" : fmt(l.price)}</span></li>)}
          </ul>
          <DiscountForm code={sum.code} error={sum.codeError} />
          <dl className="space-y-2 border-t border-line pt-3 text-sm">
            <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd>{fmt(sum.totals.subtotal)}</dd></div>
            {sum.totals.discount > 0 && <div className="flex justify-between text-hot"><dt>{sum.automatic ? "Sale" : "Discount"}</dt><dd>−{fmt(sum.totals.discount)}</dd></div>}
            <div className="flex justify-between border-t border-line pt-2 text-base font-semibold"><dt>Total</dt><dd>{fmt(sum.totals.total)}</dd></div>
          </dl>
          <Link href="/cart" className="block text-center text-sm text-ink-2 hover:text-ink">Edit cart</Link>
        </aside>
      </div>
    </div>
  );
}
