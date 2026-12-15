"use client";
import Link from "next/link";
import { useActionState } from "react";
import { login, register, forgotPassword, resetPassword } from "@/app/actions/auth";

const Err = ({ m }: { m?: string }) => (m ? <p role="alert" className="rounded-xl bg-hot/10 p-3 text-sm text-hot">{m}</p> : null);

export function LoginForm({ next }: { next?: string }) {
  const [s, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div><label htmlFor="email" className="label">E-mail</label><input id="email" name="email" type="email" required autoComplete="email" defaultValue={s?.fields?.email} className="input" /></div>
      <div>
        <div className="flex justify-between"><label htmlFor="password" className="label">Password</label><Link href="/forgot-password" className="text-xs font-semibold text-accent">Forgot it?</Link></div>
        <input id="password" name="password" type="password" required autoComplete="current-password" className="input" />
      </div>
      <Err m={s?.error} />
      <button disabled={pending} className="btn btn-primary h-12 w-full text-base">{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const [s, action, pending] = useActionState(register, null);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div><label htmlFor="name" className="label">Your name</label><input id="name" name="name" required autoComplete="name" defaultValue={s?.fields?.name} className="input" /></div>
      <div><label htmlFor="email" className="label">E-mail</label><input id="email" name="email" type="email" required autoComplete="email" defaultValue={s?.fields?.email} className="input" /></div>
      <div><label htmlFor="password" className="label">Password</label><input id="password" name="password" type="password" required minLength={10} autoComplete="new-password" className="input" />
        <p className="mt-1 text-xs text-ink-3">At least 10 characters, with a number or symbol.</p></div>
      <label className="flex items-start gap-2 text-sm text-ink-2"><input type="checkbox" name="marketing" className="mt-1 accent-[var(--accent)]" />Send me an e-mail when new products are released.</label>
      <Err m={s?.error} />
      <button disabled={pending} className="btn btn-primary h-12 w-full text-base">{pending ? "Creating account…" : "Create account"}</button>
      <p className="text-xs text-ink-3">By creating an account you agree to the <Link className="underline" href="/terms">terms</Link> and <Link className="underline" href="/privacy">privacy policy</Link>.</p>
    </form>
  );
}

export function ForgotForm() {
  const [s, action, pending] = useActionState(forgotPassword, null);
  if (s?.ok) return <p role="status" className="rounded-xl bg-ok/10 p-4 text-sm">{s.ok}</p>;
  return (
    <form action={action} className="space-y-4">
      <div><label htmlFor="email" className="label">E-mail</label><input id="email" name="email" type="email" required autoComplete="email" className="input" /></div>
      <Err m={s?.error} />
      <button disabled={pending} className="btn btn-primary h-12 w-full text-base">Send reset link</button>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [s, action, pending] = useActionState(resetPassword, null);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <div><label htmlFor="password" className="label">New password</label><input id="password" name="password" type="password" required minLength={10} autoComplete="new-password" className="input" /></div>
      <Err m={s?.error} />
      <button disabled={pending} className="btn btn-primary h-12 w-full text-base">Save new password</button>
    </form>
  );
}
