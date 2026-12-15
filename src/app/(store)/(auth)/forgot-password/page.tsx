import { ForgotForm } from "@/components/auth/AuthForms";
export const metadata = { title: "Reset your password", robots: { index: false } };
export default function ForgotPage() {
  return (
    <div className="card p-7 sm:p-9">
      <h1 className="font-display text-3xl font-bold">Forgot your password?</h1>
      <p className="mb-6 mt-1 text-ink-2">Enter your e-mail and we&apos;ll send you a link to choose a new one.</p>
      <ForgotForm />
    </div>
  );
}
