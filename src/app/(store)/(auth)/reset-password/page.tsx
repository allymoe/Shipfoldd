import { ResetForm } from "@/components/auth/AuthForms";
export const metadata = { title: "Choose a new password", robots: { index: false } };
export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return (
    <div className="card p-7 sm:p-9">
      <h1 className="font-display text-3xl font-bold">Choose a new password</h1>
      <p className="mb-6 mt-1 text-ink-2">You&apos;ll be signed out everywhere else once it&apos;s saved.</p>
      <ResetForm token={token} />
    </div>
  );
}
