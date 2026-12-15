"use client";
import { useState } from "react";
import { ActionForm } from "./ui";
import type { AdminState } from "@/app/actions/admin";

export function FaqEditor({ action, faq }: { action: (s: AdminState, f: FormData) => Promise<AdminState>; faq: { q: string; a: string }[] }) {
  const [rows, setRows] = useState(faq.map((f, i) => ({ ...f, k: i })));
  return (
    <ActionForm action={action} submit="Save FAQ">
      <input type="hidden" name="section" value="faq" />
      {rows.map((r, i) => (
        <div key={r.k} className="space-y-2 rounded-xl bg-surface-2 p-3">
          <div className="flex gap-2"><input name="q" defaultValue={r.q} placeholder="Question" className="input" aria-label={`Question ${i + 1}`} />
            <button type="button" onClick={() => setRows(rows.filter((x) => x.k !== r.k))} className="btn btn-ghost btn-sm">Remove</button></div>
          <textarea name="a" defaultValue={r.a} rows={2} placeholder="Answer" className="input" aria-label={`Answer ${i + 1}`} />
        </div>
      ))}
      <button type="button" onClick={() => setRows([...rows, { q: "", a: "", k: Date.now() }])} className="btn btn-ghost btn-sm">Add question</button>
    </ActionForm>
  );
}
