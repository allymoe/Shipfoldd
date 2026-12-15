import { useEffect, useMemo, useRef, useState } from "react";

export type Command = { id: string; label: string; group: string; hint?: string; keywords?: string[]; run: () => void };

/** Fuzzy-ish scoring: consecutive matches and word starts rank higher. */
function score(query: string, text: string) {
  if (!query) return 1;
  const q = query.toLowerCase(), t = text.toLowerCase();
  let s = 0, ti = 0, streak = 0;
  for (const ch of q) {
    const i = t.indexOf(ch, ti);
    if (i < 0) return 0;
    streak = i === ti ? streak + 1 : 0;
    s += 1 + streak * 2 + (i === 0 || t[i - 1] === " " ? 3 : 0);
    ti = i + 1;
  }
  return s;
}

export function CommandMenu({ commands, open, onOpenChange }: { commands: Command[]; open: boolean; onOpenChange: (v: boolean) => void }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); onOpenChange(!open); }
      if (e.key === "Escape") onOpenChange(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  useEffect(() => { if (open) { setQuery(""); setActive(0); setTimeout(() => input.current?.focus(), 10); } }, [open]);

  const results = useMemo(() => commands
    .map((c) => ({ c, s: Math.max(score(query, c.label), ...(c.keywords ?? []).map((k) => score(query, k) * 0.8)) }))
    .filter((r) => r.s > 0).sort((a, b) => b.s - a.s).map((r) => r.c), [commands, query]);

  const groups = useMemo(() => {
    const g = new Map<string, Command[]>();
    results.forEach((c) => g.set(c.group, [...(g.get(c.group) ?? []), c]));
    return [...g.entries()];
  }, [results]);

  if (!open) return null;
  const run = (c: Command) => { c.run(); onOpenChange(false); };
  let i = -1;
  return (
    <div className="qd-scrim" onClick={() => onOpenChange(false)}>
      <div className="qd" role="dialog" aria-modal="true" aria-label="Command menu" onClick={(e) => e.stopPropagation()}>
        <input ref={input} className="qd-input" placeholder="Type a command or search…" value={query}
          onChange={(e) => { setQuery(e.target.value); setActive(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            if (e.key === "Enter" && results[active]) run(results[active]);
          }} />
        <div className="qd-list" role="listbox">
          {groups.map(([group, items]) => (
            <div key={group}>
              <p className="qd-group">{group}</p>
              {items.map((c) => { i++; const idx = i; return (
                <button key={c.id} role="option" aria-selected={idx === active} className={`qd-item${idx === active ? " on" : ""}`}
                  onMouseMove={() => setActive(idx)} onClick={() => run(c)}>
                  <span>{c.label}</span>{c.hint && <kbd>{c.hint}</kbd>}
                </button>
              ); })}
            </div>
          ))}
          {results.length === 0 && <p className="qd-empty">No results for “{query}”</p>}
        </div>
      </div>
    </div>
  );
}
