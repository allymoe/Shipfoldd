import { useEffect, useMemo, useRef, useState } from "react";

export type Command = { id: string; label: string; group: string; shortcut?: string; run: () => void };

function fuzzy(text: string, q: string): number[] | null {
  const t = text.toLowerCase(); const hits: number[] = []; let from = 0;
  for (const ch of q.toLowerCase()) { if (ch === " ") continue; const i = t.indexOf(ch, from); if (i < 0) return null; hits.push(i); from = i + 1; }
  return hits;
}

export function CommandPalette({ commands }: { commands: Command[] }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => { if (open) { setQ(""); setActive(0); setTimeout(() => input.current?.focus(), 0); } }, [open]);

  const results = useMemo(() => {
    if (!q.trim()) {
      const rec = recent.map((id) => commands.find((c) => c.id === id)).filter(Boolean) as Command[];
      return [...rec.map((c) => ({ c, hits: [] as number[], group: "Recent" })), ...commands.filter((c) => !recent.includes(c.id)).map((c) => ({ c, hits: [] as number[], group: c.group }))];
    }
    return commands.map((c) => ({ c, hits: fuzzy(c.label, q), group: c.group })).filter((r) => r.hits).map((r) => ({ ...r, hits: r.hits as number[] }))
      .sort((a, b) => (a.hits[a.hits.length - 1] - a.hits[0]) - (b.hits[b.hits.length - 1] - b.hits[0]));
  }, [q, commands, recent]);

  function run(c: Command) { c.run(); setRecent((r) => [c.id, ...r.filter((x) => x !== c.id)].slice(0, 3)); setOpen(false); }
  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(results.length - 1, a + 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    if (e.key === "Enter" && results[active]) run(results[active].c);
    if (e.key === "Escape") setOpen(false);
  }
  const mark = (label: string, hits: number[]) => [...label].map((ch, i) => (hits.includes(i) ? <b key={i}>{ch}</b> : ch));

  return (
    <>
      <button className="cp-open" onClick={() => setOpen(true)}>Search commands… <kbd>⌘K</kbd></button>
      {open && (
        <div className="cp-scrim" onMouseDown={() => setOpen(false)}>
          <div className="cp" role="dialog" aria-label="Command palette" onMouseDown={(e) => e.stopPropagation()}>
            <input ref={input} className="cp-input" value={q} onChange={(e) => { setQ(e.target.value); setActive(0); }} onKeyDown={onKey} placeholder="Type a command…" aria-label="Command" />
            <ul className="cp-list" role="listbox">
              {results.map((r, i) => (
                <li key={r.group + r.c.id} role="option" aria-selected={i === active}>
                  {(i === 0 || results[i - 1].group !== r.group) && <div className="cp-group">{r.group}</div>}
                  <div className={"cp-item" + (i === active ? " act" : "")} onMouseEnter={() => setActive(i)} onClick={() => run(r.c)}>
                    <span>{mark(r.c.label, r.hits)}</span>{r.c.shortcut && <kbd>{r.c.shortcut}</kbd>}
                  </div>
                </li>
              ))}
              {!results.length && <li className="cp-empty">No commands match “{q}”</li>}
            </ul>
            <footer className="cp-foot"><span>↑↓ to move</span><span>↵ to run</span><span>esc to close</span></footer>
          </div>
        </div>
      )}
    </>
  );
}
