"use client";
import { useActionState, useState, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import type { AdminState } from "@/app/actions/admin";

/** Form bound to a server action that returns { ok | error }. */
export function ActionForm({ action, children, submit = "Save", className = "space-y-4", resetOnOk = false }: {
  action: (s: AdminState, f: FormData) => Promise<AdminState>; children: React.ReactNode; submit?: string; className?: string; resetOnOk?: boolean;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(async (s: AdminState, f: FormData) => {
    const r = await action(s, f);
    if (r?.ok && resetOnOk) ref.current?.reset();
    return r;
  }, null);
  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      <div className="flex items-center gap-3">
        <button disabled={pending} className="btn btn-ink btn-sm">{pending ? "Saving…" : submit}</button>
        {state?.ok && <p role="status" className="text-sm text-ok">{state.ok}</p>}
        {state?.error && <p role="alert" className="text-sm text-hot">{state.error}</p>}
      </div>
    </form>
  );
}

/** Two-step button for destructive or significant actions (no browser dialogs). */
export function ConfirmButton({ onConfirm, children, confirmLabel = "Click again to confirm", className = "btn btn-ghost btn-sm", danger = true }: {
  onConfirm: () => Promise<unknown>; children: React.ReactNode; confirmLabel?: string; className?: string; danger?: boolean;
}) {
  const [armed, setArmed] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button type="button" disabled={pending} onBlur={() => setArmed(false)}
      onClick={() => { if (!armed) { setArmed(true); return; } start(async () => { await onConfirm(); setArmed(false); router.refresh(); }); }}
      className={`${className} ${armed && danger ? "!bg-hot !text-white" : ""}`}>
      {pending ? "Working…" : armed ? confirmLabel : children}
    </button>
  );
}

export function ActionButton({ onClick, children, className = "btn btn-ghost btn-sm" }: { onClick: () => Promise<unknown>; children: React.ReactNode; className?: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return <button type="button" disabled={pending} onClick={() => start(async () => { await onClick(); router.refresh(); })} className={className}>{pending ? "…" : children}</button>;
}

/** Uploads a file to /api/admin/upload with extra fields, then refreshes the page. */
export function Uploader({ kind, productId, accept, label, extra, multiple = false }: {
  kind: "image" | "video" | "poster" | "zip" | "demo"; productId: string; accept: string; label: string; extra?: React.ReactNode; multiple?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData(form.current!);
    const files = fd.getAll("file").filter((f): f is File => f instanceof File && f.size > 0);
    if (!files.length) { setMsg({ ok: false, text: "Choose a file first." }); return; }
    setBusy(true); setMsg(null);
    let failed = 0; let lastErr = "";
    for (const f of files) {
      const one = new FormData();
      for (const [k, v] of fd.entries()) if (k !== "file") one.append(k, v);
      one.append("file", f);
      const r = await fetch("/api/admin/upload", { method: "POST", body: one });
      if (!r.ok) { failed++; lastErr = (await r.json().catch(() => ({}))).error ?? `Upload failed (${r.status})`; }
    }
    setBusy(false);
    setMsg(failed ? { ok: false, text: lastErr } : { ok: true, text: files.length > 1 ? `${files.length} files uploaded.` : "Uploaded." });
    if (!failed) form.current?.reset();
    router.refresh();
  };
  return (
    <form ref={form} onSubmit={submit} className="space-y-3 rounded-xl bg-surface-2 p-4">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="productId" value={productId} />
      <label className="label">{label}</label>
      <input name="file" type="file" accept={accept} multiple={multiple} className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-ink file:px-4 file:py-2 file:text-sm file:font-semibold file:text-bg" />
      {extra}
      <div className="flex items-center gap-3">
        <button disabled={busy} className="btn btn-ink btn-sm"><Upload size={15} />{busy ? "Uploading…" : "Upload"}</button>
        {msg && <p role={msg.ok ? "status" : "alert"} className={`text-sm ${msg.ok ? "text-ok" : "text-hot"}`}>{msg.text}</p>}
      </div>
    </form>
  );
}
