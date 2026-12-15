import { useEffect, useMemo, useRef, useState } from "react";

export type Option = { value: string; label: string; group?: string };
type Props = { options: Option[]; value: string[]; onChange: (value: string[]) => void; max?: number; placeholder?: string };

export function MultiSelect({ options, value, onChange, max, placeholder = "Choose…" }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const full = max !== undefined && value.length >= max;

  const shown = useMemo(() => options.filter((o) => !value.includes(o.value) && o.label.toLowerCase().includes(query.toLowerCase())), [options, value, query]);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function add(v: string) { if (full) return; onChange([...value, v]); setQuery(""); setActive(0); input.current?.focus(); }
  function remove(v: string) { onChange(value.filter((x) => x !== v)); }
  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(shown.length - 1, a + 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    if (e.key === "Enter" && open && shown[active]) { e.preventDefault(); add(shown[active].value); }
    if (e.key === "Backspace" && !query && value.length) remove(value[value.length - 1]);
    if (e.key === "Escape") setOpen(false);
  }
  const label = (v: string) => options.find((o) => o.value === v)?.label ?? v;
  const groups = [...new Set(shown.map((o) => o.group ?? ""))];

  return (
    <div className={"ms" + (open ? " open" : "")} ref={root}>
      <div className="ms-control" onClick={() => { setOpen(true); input.current?.focus(); }}>
        {value.map((v) => (
          <span className="ms-chip" key={v}>{label(v)}<button type="button" aria-label={"Remove " + label(v)} onClick={(e) => { e.stopPropagation(); remove(v); }}>✕</button></span>
        ))}
        <input ref={input} className="ms-input" value={query} placeholder={value.length ? "" : placeholder} onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(0); }} onKeyDown={onKey} onFocus={() => setOpen(true)}
          role="combobox" aria-expanded={open} aria-controls="ms-list" aria-autocomplete="list" />
        {value.length > 0 && <button type="button" className="ms-clear" aria-label="Clear all" onClick={(e) => { e.stopPropagation(); onChange([]); }}>Clear</button>}
      </div>
      {open && (
        <ul className="ms-list" id="ms-list" role="listbox" aria-multiselectable="true">
          {full && <li className="ms-note">You can choose up to {max}.</li>}
          {!full && !shown.length && <li className="ms-note">No matches</li>}
          {!full && groups.map((g) => (
            <li key={g || "all"} role="presentation">
              {g && <div className="ms-group">{g}</div>}
              <ul role="presentation">
                {shown.filter((o) => (o.group ?? "") === g).map((o) => {
                  const i = shown.indexOf(o);
                  return <li key={o.value} role="option" aria-selected={i === active} className={"ms-opt" + (i === active ? " act" : "")} onMouseEnter={() => setActive(i)} onMouseDown={(e) => { e.preventDefault(); add(o.value); }}>{o.label}</li>;
                })}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
