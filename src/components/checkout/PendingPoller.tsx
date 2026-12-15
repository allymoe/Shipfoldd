"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";

export function PendingPoller({ orderId, provider, initialFailed }: { orderId: string; provider: string | null; initialFailed: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<{ status: string; reason?: string | null }>({ status: initialFailed ? "failed" : "awaiting_payment" });
  useEffect(() => {
    if (state.status === "failed") return;
    let stop = false; let tries = 0;
    const tick = async () => {
      if (stop) return;
      tries++;
      try {
        const r = await fetch(`/api/orders/${orderId}/status`, { cache: "no-store" });
        const j = await r.json();
        if (j.status === "paid") { router.replace(`/checkout/success/${orderId}`); return; }
        if (j.status === "failed" || j.payment === "failed" || j.status === "cancelled") { setState({ status: "failed", reason: j.reason }); return; }
      } catch {}
      if (tries < 100) setTimeout(tick, tries < 20 ? 3000 : 6000);
      else setState({ status: "timeout" });
    };
    const t = setTimeout(tick, 2000);
    return () => { stop = true; clearTimeout(t); };
  }, [orderId, router, state.status]);

  if (state.status === "failed") {
    return (
      <div className="text-center">
        <h1 className="font-display text-3xl font-bold">The payment didn&apos;t go through</h1>
        <p className="mt-2 text-ink-2">{state.reason ? `${state.reason}. ` : ""}You haven&apos;t been charged. You can try again or pick another method.</p>
        <Link href="/checkout" className="btn btn-primary mt-6">Try again</Link>
      </div>
    );
  }
  return (
    <div className="text-center">
      <Loader2 className="mx-auto animate-spin text-accent" size={40} />
      <h1 className="mt-6 font-display text-3xl font-bold">{provider === "mpesa" ? "Check your phone" : "Confirming your payment"}</h1>
      <p className="mx-auto mt-2 max-w-md text-ink-2">
        {provider === "mpesa" ? "We sent an M-Pesa prompt to your phone. Enter your PIN to approve it — this page updates by itself." : "We're waiting for the payment provider to confirm. This usually takes a few seconds."}
      </p>
      {state.status === "timeout" && <p className="mt-4 text-sm">Still waiting? Check <Link className="underline" href="/account/orders">your orders</Link> in a minute, or contact support.</p>}
    </div>
  );
}
