import type { Metadata } from "next";
import Link from "next/link";
import { checkoutSummary } from "@/lib/summary";
import { formatMoney } from "@/lib/money";
import { RemoveButton, DiscountForm } from "@/components/checkout/CartControls";
import { PopularPicks } from "@/components/product/PopularPicks";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default async function CartPage() {
  const { totals, currency, code, codeError, automatic, ownedLines, image } = await checkoutSummary();
  const fmt = (n: number) => formatMoney(n, currency);
  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-10 sm:px-6">
      <h1 className="font-display text-[2.3rem] sm:text-[2.8rem]">Your cart</h1>
      {ownedLines.length > 0 && <p className="mt-4 rounded-xl bg-accent-soft p-3 text-sm">You already own {ownedLines.map((l) => l.name).join(", ")}, so {ownedLines.length === 1 ? "it isn't" : "they aren't"} included below.</p>}
      {totals.lines.length === 0 ? (
        <div className="mt-8 rounded-[20px] border border-dashed border-line-2 p-12 text-center">
          <p className="text-lg font-semibold">Your cart is empty</p>
          <p className="mt-1 text-ink-2">Find something you like and try its live demo first.</p>
          <Link href="/products" className="btn btn-primary mt-5">Browse products</Link>
        </div>
      ) : null}
      {totals.lines.length === 0 ? (
        <PopularPicks title="Start with something popular" />
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
          <ul className="divide-y divide-line rounded-2xl bg-surface hairline">
            {totals.lines.map((l) => (
              <li key={l.kind + l.id} className="flex items-center gap-4 p-4">
                <Link href={l.kind === "product" ? `/products/${l.slug}` : `/collections/${l.slug}`} className="h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-surface-2">
                  {l.kind === "product" && image(l.id) && <img src={image(l.id)!} alt="" className="h-full w-full object-cover object-top" />}
                  {l.kind === "collection" && <span className="grid h-full place-items-center text-xs font-semibold text-ink-2">{l.productIds.length} items</span>}
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={l.kind === "product" ? `/products/${l.slug}` : `/collections/${l.slug}`} className="font-semibold hover:underline">{l.name}</Link>
                  <p className="text-sm text-ink-2">{l.kind === "collection" ? `Bundle of ${l.productIds.length} products` : "Single licence"}</p>
                </div>
                <p className="font-semibold">{l.price === 0 ? "Free" : fmt(l.price)}</p>
                <RemoveButton kind={l.kind} id={l.id} name={l.name} />
              </li>
            ))}
          </ul>
          <div className="card h-fit space-y-4 p-5">
            <DiscountForm code={code} error={codeError} />
            <dl className="space-y-2 border-t border-line pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd>{fmt(totals.subtotal)}</dd></div>
              {totals.discount > 0 && <div className="flex justify-between text-hot"><dt>{automatic ? "Sale" : `Discount (${totals.appliedDiscount?.code})`}</dt><dd>−{fmt(totals.discount)}</dd></div>}
              <div className="flex justify-between border-t border-line pt-2 text-base font-semibold"><dt>Total</dt><dd>{fmt(totals.total)}</dd></div>
            </dl>
            <Link href="/checkout" className="btn btn-primary h-12 w-full text-base">Continue to checkout</Link>
            <p className="text-center text-xs text-ink-3">Card · PayPal · M-Pesa</p>
          </div>
        </div>
      )}
    </div>
  );
}
