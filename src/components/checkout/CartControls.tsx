"use client";
import { useActionState, useTransition } from "react";
import { X } from "lucide-react";
import { removeFromCart } from "@/app/actions/store";
import { applyDiscount, removeDiscount } from "@/app/actions/checkout";

export function RemoveButton({ kind, id, name }: { kind: string; id: string; name: string }) {
  const [pending, start] = useTransition();
  return (
    <button disabled={pending} onClick={() => start(() => removeFromCart(kind, id))} aria-label={`Remove ${name}`} className="grid h-9 w-9 place-items-center rounded-full text-ink-3 hover:bg-surface-2 hover:text-ink">
      <X size={17} />
    </button>
  );
}

export function DiscountForm({ code, error }: { code: string | null; error: string | null }) {
  const [state, action, pending] = useActionState(applyDiscount, null);
  const [rmPending, start] = useTransition();
  if (code && !error) {
    return (
      <div className="flex items-center justify-between rounded-xl bg-ok/10 px-3 py-2 text-sm">
        <span>Code <b className="font-mono">{code}</b> applied</span>
        <button disabled={rmPending} onClick={() => start(() => removeDiscount())} className="font-semibold text-ink-2 hover:text-ink">Remove</button>
      </div>
    );
  }
  return (
    <form action={action}>
      <label htmlFor="code" className="label">Discount code</label>
      <div className="flex gap-2">
        <input id="code" name="code" className="input h-10 font-mono uppercase" autoComplete="off" />
        <button disabled={pending} className="btn btn-ghost btn-sm h-10">Apply</button>
      </div>
      {(state?.error || error) && <p role="alert" className="mt-1.5 text-sm text-hot">{state?.error ?? error}</p>}
    </form>
  );
}
