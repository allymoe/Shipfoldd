"use client";
import { useActionState } from "react";
import { updateProfile, changePassword } from "@/app/actions/account";

const Msg = ({ s }: { s: { ok?: string; error?: string } | null }) =>
  s?.ok ? <p role="status" className="text-sm text-ok">{s.ok}</p> : s?.error ? <p role="alert" className="text-sm text-hot">{s.error}</p> : null;

export function ProfileForm({ name, country, marketing, email }: { name: string; country: string; marketing: boolean; email: string }) {
  const [s, action, pending] = useActionState(updateProfile, null);
  return (
    <form action={action} className="space-y-4">
      <div><label className="label" htmlFor="pf-email">E-mail</label><input id="pf-email" value={email} disabled className="input opacity-70" /></div>
      <div><label className="label" htmlFor="pf-name">Name</label><input id="pf-name" name="name" defaultValue={name} required className="input" /></div>
      <div><label className="label" htmlFor="pf-country">Country code (for invoices)</label><input id="pf-country" name="country" defaultValue={country} maxLength={2} placeholder="KE" className="input uppercase" /></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="marketing" defaultChecked={marketing} className="accent-[var(--accent)]" />E-mail me about new releases</label>
      <Msg s={s} />
      <button disabled={pending} className="btn btn-ink btn-sm">Save profile</button>
    </form>
  );
}

export function PasswordForm() {
  const [s, action, pending] = useActionState(changePassword, null);
  return (
    <form action={action} className="space-y-4">
      <div><label className="label" htmlFor="pw-cur">Current password</label><input id="pw-cur" name="current" type="password" required autoComplete="current-password" className="input" /></div>
      <div><label className="label" htmlFor="pw-new">New password</label><input id="pw-new" name="next" type="password" required minLength={10} autoComplete="new-password" className="input" /></div>
      <Msg s={s} />
      <button disabled={pending} className="btn btn-ink btn-sm">Change password</button>
    </form>
  );
}
