"use client";
import { useState } from "react";
import { ActionForm } from "./ui";
import type { AdminState } from "@/app/actions/admin";
import type { Collection } from "@/db/schema";

export function CollectionForm({ action, c, products, selected }: {
  action: (s: AdminState, f: FormData) => Promise<AdminState>; c?: Collection | null;
  products: { id: string; name: string; priceUsd: number; status: string }[]; selected: string[];
}) {
  const [sel, setSel] = useState(new Set(selected));
  const [filter, setFilter] = useState("");
  const sum = products.filter((p) => sel.has(p.id)).reduce((a, p) => a + p.priceUsd, 0);
  return (
    <ActionForm action={action} submit={c ? "Save collection" : "Create collection"}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="name">Name</label><input id="name" name="name" required defaultValue={c?.name} className="input" /></div>
        <div><label className="label" htmlFor="slug">Slug</label><input id="slug" name="slug" defaultValue={c?.slug} className="input font-mono" /></div>
      </div>
      <div><label className="label" htmlFor="description">Description</label><textarea id="description" name="description" rows={3} defaultValue={c?.description} className="input" /></div>
      <div className="grid gap-4 sm:grid-cols-4">
        <div><label className="label" htmlFor="bundlePrice">Bundle price (USD)</label><input id="bundlePrice" name="bundlePrice" type="number" step="0.01" min="0" defaultValue={c?.bundlePriceUsd != null ? c.bundlePriceUsd / 100 : ""} placeholder="not sold as a bundle" className="input" />
          <p className="mt-1 text-xs text-ink-3">Selected products add up to ${(sum / 100).toFixed(2)}</p></div>
        <div><label className="label" htmlFor="sortOrder">Sort order</label><input id="sortOrder" name="sortOrder" type="number" defaultValue={c?.sortOrder ?? 0} className="input" /></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="published" defaultChecked={c?.published ?? true} className="accent-[var(--accent)]" />Published</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="featured" defaultChecked={c?.featured} className="accent-[var(--accent)]" />Featured on home page</label>
      </div>
      <fieldset>
        <legend className="label">Products in this collection ({sel.size})</legend>
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter products" className="input mb-2 h-9" aria-label="Filter products" />
        <div className="max-h-80 space-y-1 overflow-y-auto rounded-xl p-2 hairline">
          {products.filter((p) => p.name.toLowerCase().includes(filter.toLowerCase())).map((p) => (
            <label key={p.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-surface-2">
              <input type="checkbox" name="productIds" value={p.id} checked={sel.has(p.id)} onChange={(e) => { const n = new Set(sel); if (e.target.checked) n.add(p.id); else n.delete(p.id); setSel(n); }} className="accent-[var(--accent)]" />
              <span className="flex-1">{p.name}</span><span className="text-ink-3">${(p.priceUsd / 100).toFixed(2)}{p.status !== "published" ? ` · ${p.status}` : ""}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </ActionForm>
  );
}
