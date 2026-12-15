import { useEffect, useRef, useState } from "react";

export type Note = { id: string; title: string; body: string; time: Date; read: boolean; kind: "mention" | "system" | "payment" };
type Props = { items: Note[]; onChange: (items: Note[]) => void; now?: Date };
const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
function ago(t: Date, now: Date) {
  const s = Math.round((t.getTime() - now.getTime()) / 1000);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [["day", 86400], ["hour", 3600], ["minute", 60]];
  for (const [u, n] of units) if (Math.abs(s) >= n) return rtf.format(Math.round(s / n), u);
  return "just now";
}

export function NotificationCenter({ items, onChange, now = new Date() }: Props) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"all" | "unread" | "mention">("all");
  const [leaving, setLeaving] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const unread = items.filter((i) => !i.read).length;
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close); return () => document.removeEventListener("mousedown", close);
  }, []);
  const shown = items.filter((i) => tab === "all" || (tab === "unread" ? !i.read : i.kind === "mention"));
  const icon = { mention: "@", system: "⚙", payment: "KES" } as const;

  function dismiss(id: string) { setLeaving(id); setTimeout(() => { onChange(items.filter((i) => i.id !== id)); setLeaving(null); }, 250); }
  return (
    <div className="nc" ref={ref}>
      <button className="nc-bell" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={"Notifications, " + unread + " unread"}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0" /></svg>
        {unread > 0 && <span className="nc-badge">{unread}</span>}
      </button>
      {open && (
        <div className="nc-panel" role="dialog" aria-label="Notifications">
          <header><b>Notifications</b><button className="nc-markall" disabled={!unread} onClick={() => onChange(items.map((i) => ({ ...i, read: true })))}>Mark all as read</button></header>
          <nav className="nc-tabs">
            {(["all", "unread", "mention"] as const).map((t) => <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>{t === "all" ? "All" : t === "unread" ? "Unread (" + unread + ")" : "Mentions"}</button>)}
          </nav>
          <ul>
            {shown.map((n) => (
              <li key={n.id} className={"nc-item" + (n.read ? "" : " unread") + (leaving === n.id ? " out" : "")} onClick={() => onChange(items.map((i) => (i.id === n.id ? { ...i, read: true } : i)))}>
                <span className={"nc-ic " + n.kind}>{icon[n.kind]}</span>
                <div><b>{n.title}</b><p>{n.body}</p><small>{ago(n.time, now)}</small></div>
                <button className="nc-x" aria-label="Dismiss" onClick={(e) => { e.stopPropagation(); dismiss(n.id); }}>✕</button>
              </li>
            ))}
            {!shown.length && <li className="nc-empty">You're all caught up 🎉</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
