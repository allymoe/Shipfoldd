import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "@/components/auth/AuthForms";

export const metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect(next?.startsWith("/") && !next.startsWith("//") ? next : user.role === "admin" ? "/admin" : "/account");
  return (
    <div className="card p-7 sm:p-9">
      <h1 className="font-display text-3xl font-bold">Welcome back</h1>
      <p className="mb-6 mt-1 text-ink-2">Sign in to download your files and check out.</p>
      <LoginForm next={next} />
      <p className="mt-6 text-center text-sm text-ink-2">New here? <Link className="font-semibold text-accent" href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Create an account</Link></p>
    </div>
  );
}
