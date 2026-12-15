import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { RegisterForm } from "@/components/auth/AuthForms";

export const metadata = { title: "Create an account", robots: { index: false } };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getCurrentUser()) redirect("/account");
  return (
    <div className="card p-7 sm:p-9">
      <h1 className="font-display text-3xl font-bold">Create your account</h1>
      <p className="mb-6 mt-1 text-ink-2">Your purchases and downloads live here, forever.</p>
      <RegisterForm next={next} />
      <p className="mt-6 text-center text-sm text-ink-2">Already have one? <Link className="font-semibold text-accent" href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Sign in</Link></p>
    </div>
  );
}
