import { useState } from "react";

type Props = { value: string[]; onChange: (tags: string[]) => void; suggestions?: string[]; max?: number; maxLength?: number; placeholder?: string };

export function TagInput({ value, onChange, suggestions = [], max = 10, maxLength = 24, placeholder = "Add a tag…" }: Props) {
  const [text, setText] = useState("");
  const [shake, setShake] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const norm = (t: string) => t.trim().toLowerCase().replace(/\s+/g, "-");

  function add(raw: string[]) {
    let next = [...value]; let note = "";
    for (const r of raw) {
      const t = norm(r); if (!t) continue;
      if (next.length >= max) { note = "Limit of " + max + " tags reached."; break; }
      if (t.length > maxLength) { note = "Tags can be up to " + maxLength + " characters."; continue; }
      if (next.includes(t)) { setShake(t); setTimeout(() => setShake(null), 400); note = "“" + t + "” is already added."; continue; }
      next = [...next, t];
    }
    onChange(next); setMsg(note); setText("");
  }
  const matches = text ? suggestions.filter((s) => s.includes(norm(text)) && !value.includes(s)).slice(0, 5) : [];

  return (
    <div className="ti">
      <div className="ti-box">
        {value.map((t) => <span key={t} className={"ti-tag" + (shake === t ? " shake" : "")}>#{t}<button onClick={() => onChange(value.filter((x) => x !== t))} aria-label={"Remove " + t}>✕</button></span>)}
        <input className="ti-input" value={text} placeholder={value.length >= max ? "" : placeholder} disabled={value.length >= max}
          onChange={(e) => { if (e.target.value.includes(",")) add(e.target.value.split(",")); else setText(e.target.value); }}
          onKeyDown={(e) => { if ((e.key === "Enter" || e.key === "Tab") && text.trim()) { e.preventDefault(); add([text]); } if (e.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1)); }}
          onPaste={(e) => { const p = e.clipboardData.getData("text"); if (/[,\n]/.test(p)) { e.preventDefault(); add(p.split(/[,\n]/)); } }} aria-label="Tags" />
      </div>
      {matches.length > 0 && <ul className="ti-sug">{matches.map((s) => <li key={s}><button onMouseDown={(e) => { e.preventDefault(); add([s]); }}>#{s}</button></li>)}</ul>}
      <div className="ti-foot"><span className="ti-msg" role="status">{msg}</span><span>{value.length} / {max}</span></div>
    </div>
  );
}
