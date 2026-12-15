import "server-only";
import nodemailer from "nodemailer";
import { db, schema } from "@/db";
import { env } from "./env";
import { getSettings } from "./settings";

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

type Mail = { to: string; subject: string; template: string; html: string; text: string };

let transport: ReturnType<typeof nodemailer.createTransport> | null = null;

async function deliver(mail: Mail) {
  const driver = env.email.driver;
  if (driver === "log") {
    console.info(`[email:log] to=${mail.to} subject="${mail.subject}"\n${mail.text}`);
    return "logged" as const;
  }
  if (driver === "smtp") {
    transport ??= nodemailer.createTransport(env.email.smtpUrl);
    await transport.sendMail({ from: env.email.from, to: mail.to, subject: mail.subject, html: mail.html, text: mail.text });
    return "sent" as const;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.email.resendKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.email.from, to: [mail.to], subject: mail.subject, html: mail.html, text: mail.text }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
  return "sent" as const;
}

/** Sends an e-mail and records it in email_log. Never throws — failures are logged for the admin. */
export async function sendMail(mail: Mail) {
  let status: "sent" | "logged" | "failed" = "failed"; let error: string | null = null;
  try { status = await deliver(mail); } catch (e) { error = (e as Error).message; console.error("[email] failed", error); }
  await db.insert(schema.emailLog).values({
    to: mail.to, subject: mail.subject, template: mail.template, status, error,
    body: env.email.driver === "log" ? mail.text : null,
  }).catch(() => {});
  return status !== "failed";
}

async function layout(title: string, bodyHtml: string) {
  const s = await getSettings();
  return `<!doctype html><html><body style="margin:0;background:#eef0f4;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#141821">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:14px;overflow:hidden">
<tr><td style="padding:24px 32px;background:#141821;color:#fff;font-size:18px;font-weight:700">${escapeHtml(s.siteName)}</td></tr>
<tr><td style="padding:32px"><h1 style="margin:0 0 16px;font-size:22px">${escapeHtml(title)}</h1>${bodyHtml}</td></tr>
<tr><td style="padding:20px 32px;background:#f6f7f9;color:#5b6275;font-size:12px">Questions? Reply to ${escapeHtml(s.supportEmail)}.</td></tr>
</table></td></tr></table></body></html>`;
}

const button = (href: string, label: string) =>
  `<p style="margin:24px 0"><a href="${href}" style="background:#3442f0;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:600">${escapeHtml(label)}</a></p>`;

export const emails = {
  async welcome(to: string, name: string, verifyToken: string) {
    const url = `${env.appUrl}/verify-email?token=${verifyToken}`;
    const s = await getSettings();
    return sendMail({
      to, template: "welcome", subject: `Welcome to ${s.siteName} — confirm your e-mail`,
      html: await layout(`Welcome, ${name}`, `<p>Your account is ready. Please confirm your e-mail address.</p>${button(url, "Confirm e-mail")}`),
      text: `Welcome, ${name}. Confirm your e-mail: ${url}`,
    });
  },
  async passwordReset(to: string, token: string) {
    const url = `${env.appUrl}/reset-password?token=${token}`;
    return sendMail({
      to, template: "password_reset", subject: "Reset your password",
      html: await layout("Reset your password", `<p>Someone asked to reset the password for this account. The link works for 60 minutes. If it wasn't you, ignore this e-mail.</p>${button(url, "Choose a new password")}`),
      text: `Reset your password (valid 60 minutes): ${url}`,
    });
  },
  async orderReceipt(to: string, o: { number: number; id: string; totalLabel: string; items: string[] }) {
    const url = `${env.appUrl}/account/library`;
    const invoice = `${env.appUrl}/account/orders/${o.id}/invoice`;
    const list = o.items.map((i) => `<li>${escapeHtml(i)}</li>`).join("");
    return sendMail({
      to, template: "order_receipt", subject: `Your order SF-${o.number} is ready to download`,
      html: await layout("Payment received — your files are ready", `<p>Thanks for your purchase. Order <b>SF-${o.number}</b>, total <b>${escapeHtml(o.totalLabel)}</b>.</p><ul>${list}</ul>${button(url, "Open your library")}<p><a href="${invoice}">View invoice</a></p>`),
      text: `Order SF-${o.number} (${o.totalLabel}) is paid.\n${o.items.join("\n")}\nDownload: ${url}\nInvoice: ${invoice}`,
    });
  },
  async refundNotice(to: string, number: number, amountLabel: string) {
    return sendMail({
      to, template: "refund", subject: `Refund for order SF-${number}`,
      html: await layout("Your refund is on its way", `<p>We refunded <b>${escapeHtml(amountLabel)}</b> for order SF-${number}. Depending on your bank or wallet it can take a few days to appear.</p>`),
      text: `We refunded ${amountLabel} for order SF-${number}.`,
    });
  },
  async broadcast(to: string, subject: string, body: string, unsubscribeUrl?: string) {
    const paragraphs = body.split(/\n{2,}/).map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`).join("");
    const foot = unsubscribeUrl ? `<p style="font-size:12px;color:#5b6275"><a href="${unsubscribeUrl}">Unsubscribe</a></p>` : "";
    return sendMail({ to, template: "broadcast", subject, html: await layout(subject, paragraphs + foot), text: body + (unsubscribeUrl ? `\n\nUnsubscribe: ${unsubscribeUrl}` : "") });
  },
  async adminAlert(subject: string, text: string) {
    const to = env.email.adminInbox ?? (await getSettings()).supportEmail;
    return sendMail({ to, template: "admin_alert", subject, html: await layout(subject, `<pre style="white-space:pre-wrap;font-family:inherit">${escapeHtml(text)}</pre>`), text });
  },
};
