"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function SortSelect({ value }: { value: string }) {
  const router = useRouter(); const path = usePathname(); const sp = useSearchParams();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-ink-2">Sort</span>
      <select aria-label="Sort products" className="input h-9 w-auto py-0 text-sm" value={value} onChange={(e) => {
        const p = new URLSearchParams(sp.toString()); p.set("sort", e.target.value); p.delete("page");
        router.push(`${path}?${p.toString()}`);
      }}>
        <option value="popular">Most popular</option>
        <option value="newest">Newest</option>
        <option value="rating">Best rated</option>
        <option value="price_asc">Price: low to high</option>
        <option value="price_desc">Price: high to low</option>
      </select>
    </label>
  );
}
