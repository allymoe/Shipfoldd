import Link from "next/link";
import { verifyEmail } from "@/app/actions/auth";
export const metadata = { title: "Confirm e-mail", robots: { index: false } };
export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const ok = token ? await verifyEmail(token) : false;
  return (
    <div className="card p-7 text-center sm:p-9">
      <h1 className="font-display text-3xl font-bold">{ok ? "E-mail confirmed" : "That link didn't work"}</h1>
      <p className="mt-2 text-ink-2">{ok ? "Thanks — your address is confirmed." : "It may have expired or already been used. You can request a new one from your account."}</p>
      <Link href="/account" className="btn btn-primary mt-6">Go to your account</Link>
    </div>
  );
}
