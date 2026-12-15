import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto grid min-h-[70dvh] max-w-md place-items-center px-4 text-center">
      <div>
        <p className="font-display text-8xl font-bold text-accent">404</p>
        <h1 className="mt-2 text-2xl font-semibold">This page doesn&apos;t exist</h1>
        <p className="mt-2 text-ink-2">It may have moved, or the link has a typo.</p>
        <div className="mt-6 flex justify-center gap-3"><Link href="/" className="btn btn-primary">Go home</Link><Link href="/products" className="btn btn-ghost">Browse products</Link></div>
      </div>
    </div>
  );
}
