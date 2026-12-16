"use client";
import { useActionState } from "react";
import { subscribeNewsletter } from "@/app/actions/store";

export function NewsletterForm({ source = "footer" }: { source?: string }) {
  const [state, action, pending] = useActionState(subscribeNewsletter, null);
  if (state?.ok) return <p className="text-sm font-medium text-ok" role="status">{state.message}</p>;
  return (
    <form action={action}>
      <div className="flex gap-2">
        <input type="hidden" name="source" value={source} />
        <label className="sr-only" htmlFor={`nl-${source}`}>E-mail address</label>
        <input id={`nl-${source}`} name="email" type="email" required placeholder="you@studio.com" className="input h-10" autoComplete="email" />
        <button disabled={pending} className="btn btn-primary btn-sm h-10">Subscribe</button>
      </div>
      {state && !state.ok && <p className="mt-2 text-sm text-hot" role="alert">{state.message}</p>}
    </form>
  );
}
