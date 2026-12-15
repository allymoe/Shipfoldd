"use client";
import { useActionState, useState } from "react";
import { Star } from "lucide-react";
import { submitReview } from "@/app/actions/store";

export function ReviewForm({ productId }: { productId: string }) {
  const [state, action, pending] = useActionState(submitReview, null);
  const [rating, setRating] = useState(5);
  if (state?.ok) return <p role="status" className="font-medium text-ok">{state.message}</p>;
  return (
    <form action={action} className="card grid gap-3 p-5">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="rating" value={rating} />
      <p className="font-semibold">Rate this product</p>
      <div className="flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)} className="text-[#f5a524]">
            <Star size={24} fill={n <= rating ? "currentColor" : "none"} />
          </button>
        ))}
      </div>
      <label className="sr-only" htmlFor="rv-body">Review</label>
      <textarea id="rv-body" name="body" rows={3} maxLength={2000} placeholder="What did you build with it?" className="input" />
      {state && !state.ok && <p role="alert" className="text-sm text-hot">{state.message}</p>}
      <button disabled={pending} className="btn btn-ink btn-sm justify-self-start">Post review</button>
    </form>
  );
}
