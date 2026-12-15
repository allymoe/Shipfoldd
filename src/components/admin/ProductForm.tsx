"use client";
import { ActionForm } from "./ui";
import type { AdminState } from "@/app/actions/admin";
import type { Product, Category } from "@/db/schema";

const d = (cents: number | null | undefined) => (cents == null ? "" : (cents / 100).toString());

export function ProductForm({ action, p, categories }: { action: (s: AdminState, f: FormData) => Promise<AdminState>; p?: Product | null; categories: Category[] }) {
  return (
    <ActionForm action={action} submit={p ? "Save changes" : "Create product"} className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="name">Name</label><input id="name" name="name" required defaultValue={p?.name} className="input" /></div>
        <div><label className="label" htmlFor="slug">URL slug</label><input id="slug" name="slug" defaultValue={p?.slug} placeholder="generated from the name" className="input font-mono" /></div>
      </div>
      <div><label className="label" htmlFor="tagline">Tagline</label><input id="tagline" name="tagline" defaultValue={p?.tagline} maxLength={200} className="input" placeholder="One line about what it is" /></div>
      <div className="grid gap-4 sm:grid-cols-4">
        <div><label className="label" htmlFor="type">Type</label><select id="type" name="type" defaultValue={p?.type ?? "template"} className="input"><option value="template">Template</option><option value="component">Component</option><option value="app">App</option></select></div>
        <div><label className="label" htmlFor="categoryId">Category</label><select id="categoryId" name="categoryId" defaultValue={p?.categoryId ?? ""} className="input"><option value="">None</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div><label className="label" htmlFor="status">Status</label><select id="status" name="status" defaultValue={p?.status ?? "draft"} className="input"><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></div>
        <label className="flex items-end gap-2 pb-3 text-sm"><input type="checkbox" name="featured" defaultChecked={p?.featured} className="accent-[var(--accent)]" />Featured on home page</label>
      </div>
      <fieldset className="grid gap-4 rounded-xl bg-surface-2 p-4 sm:grid-cols-3">
        <legend className="px-1 text-sm font-semibold">Pricing</legend>
        <div><label className="label" htmlFor="price">Price (USD)</label><input id="price" name="price" type="number" step="0.01" min="0" required defaultValue={d(p?.priceUsd ?? 0)} className="input" /></div>
        <div><label className="label" htmlFor="compareAt">Regular price, for sales (USD)</label><input id="compareAt" name="compareAt" type="number" step="0.01" min="0" defaultValue={d(p?.compareAtUsd)} className="input" /></div>
        <div><label className="label" htmlFor="priceKes">Fixed KES price (optional)</label><input id="priceKes" name="priceKes" type="number" step="1" min="0" defaultValue={d(p?.priceKesOverride)} placeholder="converted automatically" className="input" /></div>
      </fieldset>
      <div><label className="label" htmlFor="description">Description (Markdown)</label><textarea id="description" name="description" rows={7} defaultValue={p?.description} className="input font-mono text-sm" /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="features">Features (one per line)</label><textarea id="features" name="features" rows={6} defaultValue={p?.features.join("\n")} className="input text-sm" /></div>
        <div><label className="label" htmlFor="whatsIncluded">What&apos;s in the ZIP (one per line)</label><textarea id="whatsIncluded" name="whatsIncluded" rows={6} defaultValue={p?.whatsIncluded.join("\n")} className="input text-sm" /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="sm:col-span-2"><label className="label" htmlFor="techStack">Technology (comma separated)</label><input id="techStack" name="techStack" defaultValue={p?.techStack.join(", ")} placeholder="React, Tailwind CSS" className="input" /></div>
        <div><label className="label" htmlFor="dependencies">npm dependencies</label><input id="dependencies" name="dependencies" type="number" min="0" defaultValue={p?.dependencies ?? 0} className="input" /></div>
        <div><label className="label" htmlFor="codeSizeKb">Code size (KB)</label><input id="codeSizeKb" name="codeSizeKb" type="number" min="0" defaultValue={p?.codeSizeKb ?? ""} className="input" /></div>
      </div>
      <div><label className="label" htmlFor="tags">Search tags (comma separated)</label><input id="tags" name="tags" defaultValue={p?.tags.join(", ")} className="input" /></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div><label className="label" htmlFor="installation">Installation instructions (Markdown)</label><textarea id="installation" name="installation" rows={8} defaultValue={p?.installation} className="input font-mono text-sm" /></div>
        <div><label className="label" htmlFor="documentation">Documentation (Markdown)</label><textarea id="documentation" name="documentation" rows={8} defaultValue={p?.documentation} className="input font-mono text-sm" /></div>
      </div>
      <div><label className="label" htmlFor="demoUrl">External live demo URL (optional — or upload a demo bundle below)</label><input id="demoUrl" name="demoUrl" type="url" defaultValue={p?.demoUrl ?? ""} placeholder="https://demo.example.com/product" className="input" /></div>
      <fieldset className="grid gap-4 rounded-xl bg-surface-2 p-4 sm:grid-cols-2">
        <legend className="px-1 text-sm font-semibold">Search engines</legend>
        <div><label className="label" htmlFor="metaTitle">Meta title</label><input id="metaTitle" name="metaTitle" maxLength={120} defaultValue={p?.metaTitle ?? ""} className="input" /></div>
        <div><label className="label" htmlFor="metaDescription">Meta description</label><input id="metaDescription" name="metaDescription" maxLength={300} defaultValue={p?.metaDescription ?? ""} className="input" /></div>
      </fieldset>
    </ActionForm>
  );
}
