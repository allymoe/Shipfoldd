import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { ProfileForm, PasswordForm } from "@/components/site/AccountForms";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const me = await requireUser("/account/settings");
  const u = (await db.query.users.findFirst({ where: eq(schema.users.id, me.id) }))!;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="card p-6"><h2 className="mb-4 text-lg font-semibold">Profile</h2><ProfileForm name={u.name} country={u.country ?? ""} marketing={u.marketingOptIn} email={u.email} /></section>
      <section className="card p-6"><h2 className="mb-4 text-lg font-semibold">Password</h2><PasswordForm /></section>
    </div>
  );
}
