"use client";
import { useActionState } from "react";
import { submitInquiry } from "@/app/actions/store";

export function InquiryForm({ productId, email }: { productId?: string; email?: string }) {
  const [state, action, pending] = useActionState(submitInquiry, null);
  if (state?.ok) return <p role="status" className="rounded-xl bg-ok/10 p-4 font-medium text-ok">{state.message}</p>;
  return (
    <form action={action} className="grid gap-3">
      {productId && <input type="hidden" name="productId" value={productId} />}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <fieldset className="flex flex-wrap gap-2">
        <legend className="label">About</legend>
        {[["question", "A question"], ["improvement", "An idea"], ["problem", "A problem"]].map(([v, l], i) => (
          <label key={v} className="flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-sm hairline has-[:checked]:bg-ink has-[:checked]:text-bg">
            <input type="radio" name="kind" value={v} defaultChecked={i === 0} className="sr-only" />{l}
          </label>
        ))}
      </fieldset>
      <div>
        <label className="label" htmlFor="inq-msg">Your message</label>
        <textarea id="inq-msg" name="message" rows={4} required minLength={10} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="inq-email">Your e-mail (only used to reply)</label>
        <input id="inq-email" name="email" type="email" required defaultValue={email} className="input" />
      </div>
      {state && !state.ok && <p role="alert" className="text-sm text-hot">{state.message}</p>}
      <button disabled={pending} className="btn btn-ink justify-self-start">Send message</button>
    </form>
  );
}
