import Link from "next/link";
import { Search } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto grid min-h-[70dvh] max-w-lg place-items-center px-4 py-16 text-center">
      <div className="w-full">
        <div className="kikoi mx-auto h-1.5 w-32 rounded-full" aria-hidden="true" />
        <p className="mt-6 font-display text-[5.5rem] leading-none">404</p>
        <h1 className="mt-4 text-2xl font-semibold">This page doesn&apos;t exist</h1>
        <p className="mt-2 text-ink-2">It may have moved, or the link has a typo. Search for what you were after:</p>
        <form action="/products" role="search" className="mx-auto mt-6 flex max-w-md gap-2">
          <label htmlFor="nf-q" className="sr-only">Search products</label>
          <div className="relative flex-1">
            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
            <input id="nf-q" name="q" placeholder="Templates, components, apps…" className="input pl-10" />
          </div>
          <button className="btn btn-primary">Find</button>
        </form>
        <div className="mt-6 flex justify-center gap-3 text-sm">
          <Link href="/" className="font-semibold underline underline-offset-4">Home</Link>
          <Link href="/products" className="font-semibold underline underline-offset-4">All products</Link>
          <Link href="/faq" className="font-semibold underline underline-offset-4">Help</Link>
        </div>
      </div>
    </div>
  );
}
