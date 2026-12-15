"use client";
import { useActionState, useState } from "react";
import { Lock, Smartphone, CreditCard, Wallet } from "lucide-react";
import { placeOrder } from "@/app/actions/checkout";

type Method = { id: string; label: string; description: string; chargeLabel: string; note?: string | null };
const ICON: Record<string, typeof CreditCard> = { stripe: CreditCard, paypal: Wallet, mpesa: Smartphone, paystack: CreditCard };

export function PaymentForm({ methods, free, totalLabel }: { methods: Method[]; free: boolean; totalLabel: string }) {
  const [state, action, pending] = useActionState(placeOrder, null);
  const [method, setMethod] = useState(methods[0]?.id ?? "free");
  const [phone, setPhone] = useState("");
  const current = methods.find((m) => m.id === method);

  if (free) {
    return (
      <form action={action} className="space-y-3">
        <input type="hidden" name="provider" value="free" />
        {state?.error && <p role="alert" className="rounded-xl bg-hot/10 p-3 text-sm text-hot">{state.error}</p>}
        <button disabled={pending} className="btn btn-primary h-12 w-full text-base">{pending ? "Adding to your library…" : "Get it now — free"}</button>
      </form>
    );
  }
  if (!methods.length) {
    return <p className="rounded-xl bg-hot/10 p-4 text-sm">Online payments aren&apos;t switched on yet. Please contact support to complete your purchase.</p>;
  }
  return (
    <form action={action} className="space-y-4">
      {/* React resets uncontrolled fields after each submission, so the chosen method travels in a hidden field driven by state. */}
      <input type="hidden" name="provider" value={method} />
      <fieldset className="space-y-2">
        <legend className="mb-2 font-semibold">Payment method</legend>
        {methods.map((m) => {
          const Icon = ICON[m.id] ?? CreditCard;
          return (
            <label key={m.id} className={`flex cursor-pointer items-start gap-3 rounded-xl p-4 transition-colors ${method === m.id ? "bg-accent-soft ring-2 ring-accent" : "bg-surface hairline hover:bg-surface-2"}`}>
              <input type="radio" name="provider_choice" value={m.id} checked={method === m.id} onChange={() => setMethod(m.id)} className="mt-1 accent-[var(--accent)]" />
              <Icon size={20} className="mt-0.5 shrink-0" />
              <span className="flex-1">
                <span className="flex justify-between gap-2 font-semibold"><span>{m.label}</span><span className="text-sm font-medium text-ink-2">{m.chargeLabel}</span></span>
                <span className="block text-sm text-ink-2">{m.description}</span>
                {m.note && <span className="mt-1 block text-xs text-ink-3">{m.note}</span>}
              </span>
            </label>
          );
        })}
      </fieldset>
      {method === "mpesa" && (
        <div>
          <label htmlFor="phone" className="label">M-Pesa phone number</label>
          <input id="phone" name="phone" type="tel" inputMode="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0712 345 678" className="input" autoComplete="tel" />
          <p className="mt-1 text-xs text-ink-3">We&apos;ll send a payment prompt to this phone. Enter your M-Pesa PIN to approve it.</p>
        </div>
      )}
      {state?.error && <p role="alert" className="rounded-xl bg-hot/10 p-3 text-sm text-hot">{state.error}</p>}
      <button disabled={pending} className="btn btn-primary h-12 w-full text-base">
        <Lock size={16} />{pending ? "Starting secure payment…" : `Pay ${current?.chargeLabel ?? totalLabel}`}
      </button>
      <p className="text-center text-xs text-ink-3">Payments are processed by the provider you choose. We never see or store card numbers.</p>
    </form>
  );
}
