"use client";
import { useTransition } from "react";
import { setCurrency } from "@/app/actions/store";

export function CurrencySwitch({ currency }: { currency: "USD" | "KES" }) {
  const [pending, start] = useTransition();
  return (
    <label className="relative hidden sm:block">
      <span className="sr-only">Currency</span>
      <select
        value={currency}
        disabled={pending}
        onChange={(e) => start(() => setCurrency(e.target.value))}
        className="h-10 cursor-pointer appearance-none rounded-full bg-transparent px-3 text-sm font-semibold hover:bg-surface focus:outline-none"
      >
        <option value="USD">USD $</option>
        <option value="KES">KES</option>
      </select>
    </label>
  );
}
