import { desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { getSettings } from "@/lib/settings";
import { env } from "@/lib/env";
import { PROVIDERS } from "@/lib/payments";
import { mpesaCallbackUrl } from "@/lib/payments/mpesa";
import { formatDate } from "@/lib/text";
import { saveSiteSettings } from "@/app/actions/admin";
import { PageHead, Panel, Table } from "@/components/admin/parts";
import { ActionForm } from "@/components/admin/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";

export const metadata = { title: "Settings" };

const NEEDS: Record<string, string[]> = {
  stripe: ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"],
  paypal: ["PAYPAL_CLIENT_ID", "PAYPAL_CLIENT_SECRET", "PAYPAL_WEBHOOK_ID", "PAYPAL_API_BASE"],
  mpesa: ["MPESA_CONSUMER_KEY", "MPESA_CONSUMER_SECRET", "MPESA_SHORTCODE", "MPESA_PASSKEY", "MPESA_CALLBACK_SECRET", "MPESA_API_BASE"],
  paystack: ["PAYSTACK_SECRET_KEY"],
};

export default async function Settings() {
  const [s, mails] = await Promise.all([getSettings(), db.query.emailLog.findMany({ orderBy: desc(schema.emailLog.createdAt), limit: 15 })]);
  const webhooks: Record<string, string> = {
    stripe: `${env.appUrl}/api/webhooks/stripe`, paypal: `${env.appUrl}/api/webhooks/paypal`,
    mpesa: env.mpesa.callbackSecret ? mpesaCallbackUrl().replace(env.mpesa.callbackSecret, "••••••") : "set MPESA_CALLBACK_SECRET", paystack: `${env.appUrl}/api/webhooks/paystack`,
  };
  return (
    <>
      <PageHead title="Settings" />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Store">
          <ActionForm action={saveSiteSettings}>
            <input type="hidden" name="section" value="store" />
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="label" htmlFor="sn">Store name</label><input id="sn" name="siteName" defaultValue={s.siteName} className="input" /></div>
              <div><label className="label" htmlFor="se">Support e-mail</label><input id="se" name="supportEmail" type="email" defaultValue={s.supportEmail} className="input" /></div>
              <div><label className="label" htmlFor="kr">Exchange rate (KES per 1 USD)</label><input id="kr" name="kesPerUsd" type="number" step="0.01" defaultValue={s.kesPerUsd} className="input" /></div>
              <div><label className="label" htmlFor="rd">Refund window (days)</label><input id="rd" name="refundDays" type="number" defaultValue={s.refundDays} className="input" /></div>
              <div className="sm:col-span-2"><label className="label" htmlFor="ga">Google Analytics 4 measurement ID</label><input id="ga" name="gaMeasurementId" defaultValue={s.gaMeasurementId} placeholder="G-XXXXXXXXXX" className="input font-mono" /></div>
            </div>
            <fieldset><legend className="label">Payment methods shown at checkout</legend>
              <div className="flex flex-wrap gap-4 text-sm">
                {Object.values(PROVIDERS).map((p) => <label key={p.id} className="flex items-center gap-2"><input type="checkbox" name={`pay_${p.id}`} defaultChecked={s.payments[p.id]} className="accent-[var(--accent)]" />{p.label}{p.id === "stripe" ? " (Stripe)" : ""}</label>)}
              </div>
            </fieldset>
          </ActionForm>
        </Panel>
        <Panel title="Payment gateways">
          <p className="mb-3 text-sm text-ink-2">Credentials live in environment variables on the server — never in the database. A method only appears at checkout when it&apos;s configured <em>and</em> switched on.</p>
          <ul className="space-y-3">
            {Object.values(PROVIDERS).map((p) => (
              <li key={p.id} className="rounded-xl bg-surface-2 p-3 text-sm">
                <div className="flex items-center justify-between gap-2"><span className="font-semibold">{p.label} <span className="font-normal text-ink-3">({p.currencies.join(", ")})</span></span>
                  <StatusBadge status={p.isConfigured() ? (s.payments[p.id] ? "active" : "draft") : "failed"} /></div>
                <p className="mt-1 text-xs text-ink-3">{p.isConfigured() ? (s.payments[p.id] ? "Live at checkout" : "Configured, switched off") : `Missing: ${NEEDS[p.id].filter((k) => !process.env[k]).join(", ") || "—"}`}</p>
                <p className="mt-1 break-all font-mono text-xs">Webhook: {webhooks[p.id]}</p>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Infrastructure">
          <dl className="space-y-2 text-sm">
            {[["App URL", env.appUrl], ["File storage", env.storage.driver === "s3" ? `S3-compatible (${process.env.S3_BUCKET ?? "?"})` : `Local disk (${env.storage.localDir}) — use S3 in production`],
              ["E-mail", env.email.driver === "log" ? "Log only — e-mails are NOT delivered (development)" : env.email.driver.toUpperCase()], ["Sender", env.email.from], ["Behind proxy", env.trustProxy ? "Yes (X-Forwarded-For trusted)" : "No"]].map(([k, v]) =>
              <div key={k} className="flex justify-between gap-4"><dt className="text-ink-2">{k}</dt><dd className="text-right">{v}</dd></div>)}
          </dl>
        </Panel>
        <div id="email"><h2 className="mb-2 font-semibold">Recent e-mails</h2>
          <Table head={["To", "Subject", "Status", "When"]} empty="No e-mails yet.">
            {mails.map((m) => <tr key={m.id}><td className="text-ink-2">{m.to}</td><td>{m.subject}{m.error && <p className="text-xs text-hot">{m.error}</p>}</td><td><StatusBadge status={m.status === "sent" ? "succeeded" : m.status === "logged" ? "draft" : "failed"} /></td><td className="text-ink-2">{formatDate(m.createdAt)}</td></tr>)}
          </Table>
        </div>
      </div>
    </>
  );
}
