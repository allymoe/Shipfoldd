"use client";
import { ActionForm } from "./ui";
import type { AdminState } from "@/app/actions/admin";
import type { DiscountCode } from "@/db/schema";

const dt = (d: Date | null | undefined) => (d ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");

export function DiscountForm({ action, d, products }: { action: (s: AdminState, f: FormData) => Promise<AdminState>; d?: DiscountCode | null; products: { id: string; name: string }[] }) {
  return (
    <ActionForm action={action} submit={d ? "Save" : "Create discount"} resetOnOk={!d}>
      <div className="grid gap-3 sm:grid-cols-3">
        <div><label className="label">Code</label><input name="code" required defaultValue={d?.code} className="input font-mono uppercase" placeholder="LAUNCH20" /></div>
        <div><label className="label">Type</label><select name="type" defaultValue={d?.type ?? "percent"} className="input"><option value="percent">Percentage off</option><option value="fixed">Fixed amount off (USD)</option></select></div>
        <div><label className="label">Value</label><input name="value" type="number" step="0.01" min="0.01" required defaultValue={d ? (d.type === "percent" ? d.value : d.value / 100) : ""} className="input" /></div>
      </div>
      <div><label className="label">Internal note</label><input name="description" defaultValue={d?.description} className="input" /></div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div><label className="label">Minimum subtotal (USD)</label><input name="minSubtotal" type="number" step="0.01" min="0" defaultValue={d?.minSubtotalUsd ? d.minSubtotalUsd / 100 : ""} className="input" /></div>
        <div><label className="label">Total uses allowed</label><input name="maxRedemptions" type="number" min="1" defaultValue={d?.maxRedemptions ?? ""} placeholder="unlimited" className="input" /></div>
        <div><label className="label">Uses per customer</label><input name="perUserLimit" type="number" min="1" defaultValue={d?.perUserLimit ?? ""} placeholder="unlimited" className="input" /></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label">Starts</label><input name="startsAt" type="datetime-local" defaultValue={dt(d?.startsAt)} className="input" /></div>
        <div><label className="label">Ends</label><input name="endsAt" type="datetime-local" defaultValue={dt(d?.endsAt)} className="input" /></div>
      </div>
      <details className="rounded-xl p-3 hairline"><summary className="cursor-pointer text-sm font-medium">Limit to specific products ({d?.productIds.length || "all"})</summary>
        <div className="mt-2 max-h-56 space-y-1 overflow-y-auto">{products.map((p) => (
          <label key={p.id} className="flex items-center gap-2 text-sm"><input type="checkbox" name="productIds" value={p.id} defaultChecked={d?.productIds.includes(p.id)} className="accent-[var(--accent)]" />{p.name}</label>
        ))}</div>
      </details>
      <div className="flex flex-wrap gap-5 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={d?.active ?? true} className="accent-[var(--accent)]" />Active</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="automatic" defaultChecked={d?.automatic} className="accent-[var(--accent)]" />Automatic campaign (applies without typing the code)</label>
      </div>
    </ActionForm>
  );
}
