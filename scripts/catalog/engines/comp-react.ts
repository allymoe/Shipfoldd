/**
 * React + TypeScript components. Each entry is a typed component file, its stylesheet, and a demo App.
 * NOTE: the TSX lives inside template literals, so it avoids backticks and dollar-brace sequences.
 */
import type { Check } from "../kit";

export type ReactComp = { key: string; file: string; price: number; tags: string[]; tagline: string; about: string; features: string[]; props: string; tsx: string; css: string; app: string; checks: Check[]; shot?: Check[] };

export const REACT_COMPONENTS: ReactComp[] = [
  {
    key: "data-table", file: "DataTable", price: 19, tags: ["table", "data grid", "react"],
    tagline: "A typed React data table with search, column sorting, pagination and row selection",
    about: "A generic DataTable<T> component: pass column definitions and rows and you get a search box, click-to-sort headers (ascending, descending, off), pagination with a page-size picker, and checkbox selection with select-all for the current page. Cells can use custom render functions.",
    features: ["Generic, fully typed columns and rows", "Search across chosen columns", "Three-state column sorting", "Pagination with page-size picker", "Row selection with select-all and onSelectionChange"],
    props: "columns: Column<T>[], rows: T[], rowKey: (row) => string, searchKeys?: (keyof T)[], pageSize?: number, onSelectionChange?: (keys) => void",
    tsx: `import { useMemo, useState, type ReactNode } from "react";

export type Column<T> = { key: keyof T & string; label: string; sortable?: boolean; align?: "left" | "right"; render?: (row: T) => ReactNode };
type Props<T> = { columns: Column<T>[]; rows: T[]; rowKey: (row: T) => string; searchKeys?: (keyof T)[]; pageSize?: number; onSelectionChange?: (keys: string[]) => void };

export function DataTable<T extends Record<string, unknown>>({ columns, rows, rowKey, searchKeys, pageSize = 10, onSelectionChange }: Props<T>) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: keyof T; dir: 1 | -1 } | null>(null);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(pageSize);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const keys = searchKeys ?? columns.map((c) => c.key);
    let out = q ? rows.filter((r) => keys.some((k) => String(r[k]).toLowerCase().includes(q))) : rows;
    if (sort) out = [...out].sort((a, b) => {
      const x = a[sort.key], y = b[sort.key];
      return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))) * sort.dir;
    });
    return out;
  }, [rows, query, sort, columns, searchKeys]);

  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const current = Math.min(page, pages - 1);
  const visible = filtered.slice(current * size, current * size + size);
  const allOnPage = visible.length > 0 && visible.every((r) => selected.has(rowKey(r)));

  function update(next: Set<string>) { setSelected(next); onSelectionChange?.([...next]); }
  function toggle(key: string) { const n = new Set(selected); if (n.has(key)) n.delete(key); else n.add(key); update(n); }
  function togglePage() { const n = new Set(selected); visible.forEach((r) => (allOnPage ? n.delete(rowKey(r)) : n.add(rowKey(r)))); update(n); }
  function cycleSort(key: keyof T) {
    setSort((s) => (!s || s.key !== key ? { key, dir: 1 } : s.dir === 1 ? { key, dir: -1 } : null));
  }

  const from = filtered.length ? current * size + 1 : 0;
  const to = Math.min(filtered.length, current * size + size);
  return (
    <div className="dt">
      <div className="dt-bar">
        <input className="dt-search" placeholder="Search…" value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }} aria-label="Search table" />
        <span className="dt-sel">{selected.size ? selected.size + " selected" : ""}</span>
      </div>
      <div className="dt-scroll">
        <table>
          <thead>
            <tr>
              <th className="dt-check"><input type="checkbox" checked={allOnPage} onChange={togglePage} aria-label="Select all rows on this page" /></th>
              {columns.map((c) => (
                <th key={c.key} style={{ textAlign: c.align ?? "left" }} aria-sort={sort?.key === c.key ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
                  {c.sortable ? <button className="dt-sort" onClick={() => cycleSort(c.key)}>{c.label} <span>{sort?.key === c.key ? (sort.dir === 1 ? "▲" : "▼") : "↕"}</span></button> : c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => {
              const k = rowKey(r);
              return (
                <tr key={k} className={selected.has(k) ? "on" : ""}>
                  <td className="dt-check"><input type="checkbox" checked={selected.has(k)} onChange={() => toggle(k)} aria-label={"Select " + k} /></td>
                  {columns.map((c) => <td key={c.key} style={{ textAlign: c.align ?? "left" }}>{c.render ? c.render(r) : String(r[c.key])}</td>)}
                </tr>
              );
            })}
            {!visible.length && <tr><td colSpan={columns.length + 1} className="dt-empty">No rows match “{query}”.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="dt-foot">
        <span className="dt-info">{from}–{to} of {filtered.length}</span>
        <select value={size} onChange={(e) => { setSize(Number(e.target.value)); setPage(0); }} aria-label="Rows per page">{[5, 10, 25].map((n) => <option key={n} value={n}>{n} / page</option>)}</select>
        <button className="dt-prev" disabled={current === 0} onClick={() => setPage(current - 1)}>‹ Prev</button>
        <button className="dt-next" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>Next ›</button>
      </div>
    </div>
  );
}
`,
    css: `.dt{width:min(900px,100%);background:var(--surface);border:1px solid var(--line);border-radius:18px;overflow:hidden}.dt-bar,.dt-foot{display:flex;align-items:center;gap:10px;padding:14px 16px}.dt-search{flex:1;max-width:320px;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:10px;padding:9px 12px;font:inherit}.dt-sel{color:var(--a);font-weight:700;font-size:14px}.dt-scroll{overflow:auto}table{width:100%;border-collapse:collapse;font-size:14px}th,td{padding:11px 14px;border-top:1px solid var(--line);white-space:nowrap}th{font-size:12px;color:var(--mute);font-weight:700}.dt-sort{border:0;background:none;color:inherit;font:inherit;cursor:pointer;padding:0}.dt-sort span{opacity:.6}.dt-check{width:36px}input[type=checkbox]{accent-color:var(--a);width:16px;height:16px}tr.on td{background:color-mix(in srgb,var(--a) 8%,transparent)}.dt-empty{text-align:center;color:var(--mute);padding:30px}.dt-foot{border-top:1px solid var(--line);justify-content:flex-end}.dt-info{margin-right:auto;color:var(--mute);font-size:14px}.dt-foot select,.dt-foot button{border:1.5px solid var(--line);background:var(--surface);color:var(--ink);border-radius:9px;padding:7px 11px;font:inherit;font-size:13px;cursor:pointer}.dt-foot button:disabled{opacity:.4;cursor:default}.pill{padding:3px 9px;border-radius:99px;font-size:12px;font-weight:700}.pill.paid{background:#dcfce7;color:#166534}.pill.pending{background:#fef3c7;color:#92400e}.pill.refunded{background:#fee2e2;color:#991b1b}`,
    app: `import { DataTable, type Column } from "./DataTable";

type Order = { id: string; customer: string; city: string; total: number; status: string };
const CITIES = ["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Eldoret", "Thika"];
const NAMES = ["Amina W.", "Otieno K.", "Njeri M.", "Baraka O.", "Zawadi A.", "Kiprop C.", "Fatuma H.", "Mwangi J."];
const rows: Order[] = Array.from({ length: 48 }, (_, i) => ({ id: "ORD-" + (1040 + i), customer: NAMES[(i * 5) % NAMES.length], city: CITIES[i % CITIES.length], total: 800 + ((i * 7919) % 46000), status: ["paid", "paid", "pending", "refunded"][i % 4] }));
const columns: Column<Order>[] = [
  { key: "id", label: "Order", sortable: true },
  { key: "customer", label: "Customer", sortable: true },
  { key: "city", label: "City", sortable: true },
  { key: "total", label: "Total (KES)", sortable: true, align: "right", render: (r) => r.total.toLocaleString("en") },
  { key: "status", label: "Status", render: (r) => <span className={"pill " + r.status}>{r.status}</span> },
];
export default function App() {
  return <DataTable columns={columns} rows={rows} rowKey={(r) => r.id} searchKeys={["id", "customer", "city"]} />;
}
`,
    checks: [{ do: "text", sel: ".dt-info", has: "1–10 of 48" }, { do: "click", sel: ".dt-next" }, { do: "text", sel: ".dt-info", has: "11–20" }, { do: "fill", sel: ".dt-search", value: "Kisumu" }, { do: "text", sel: ".dt-info", has: "of 8" }, { do: "click", sel: "thead .dt-check input" }, { do: "text", sel: ".dt-sel", has: "8 selected" }, { do: "click", sel: "th:nth-child(5) .dt-sort" }],
  },
  {
    key: "multi-select", file: "MultiSelect", price: 12, tags: ["multi select", "combobox", "react"],
    tagline: "A searchable React multi-select with chips, keyboard support and a selection limit",
    about: "A controlled MultiSelect: type to filter options, pick with click or Enter, remove chips with ✕ or Backspace, and move through options with the arrow keys. An optional max limits how many can be chosen; options can be grouped.",
    features: ["Controlled value / onChange API", "Type-to-filter with highlighted matches", "Arrow, Enter, Backspace and Escape keys", "Optional selection limit", "Grouped options"],
    props: "options: { value, label, group? }[], value: string[], onChange: (value) => void, max?: number, placeholder?: string",
    tsx: `import { useEffect, useMemo, useRef, useState } from "react";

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
`,
    css: `.ms{position:relative;width:min(480px,100%)}.ms-control{display:flex;flex-wrap:wrap;gap:6px;align-items:center;min-height:50px;border:1.5px solid var(--line);background:var(--surface);border-radius:14px;padding:7px 10px;cursor:text}.ms.open .ms-control{border-color:var(--a)}.ms-chip{display:flex;align-items:center;gap:6px;background:color-mix(in srgb,var(--a) 14%,transparent);border-radius:8px;padding:4px 4px 4px 10px;font-size:14px;font-weight:600;animation:in .2s}@keyframes in{from{transform:scale(.8);opacity:0}}.ms-chip button{border:0;background:none;color:var(--mute);cursor:pointer;width:20px;height:20px;border-radius:6px}.ms-chip button:hover{background:var(--surface)}.ms-input{flex:1;min-width:100px;border:0;background:none;color:var(--ink);font:inherit;outline:none;padding:6px 2px}.ms-clear{border:0;background:none;color:var(--mute);cursor:pointer;font-size:13px}.ms-list{position:absolute;left:0;right:0;top:calc(100% + 6px);list-style:none;margin:0;padding:6px;background:var(--surface);border:1px solid var(--line);border-radius:14px;box-shadow:0 20px 40px -20px rgba(0,0,0,.35);max-height:280px;overflow:auto;z-index:5}.ms-list ul{list-style:none;padding:0;margin:0}.ms-group{font-size:11px;font-weight:800;color:var(--mute);padding:8px 10px 4px;letter-spacing:.06em}.ms-opt{padding:9px 10px;border-radius:9px;cursor:pointer}.ms-opt.act{background:color-mix(in srgb,var(--a) 12%,transparent)}.ms-note{padding:10px;color:var(--mute);font-size:14px}.out{margin-top:14px;color:var(--mute);font-size:14px}`,
    app: `import { useState } from "react";
import { MultiSelect, type Option } from "./MultiSelect";

const options: Option[] = [
  ...["TypeScript", "Python", "Go", "Rust", "Kotlin", "Swift"].map((l) => ({ value: l.toLowerCase(), label: l, group: "Languages" })),
  ...["React", "Vue", "Svelte", "Django", "Laravel", "Rails"].map((l) => ({ value: l.toLowerCase(), label: l, group: "Frameworks" })),
  ...["PostgreSQL", "MySQL", "Redis", "MongoDB"].map((l) => ({ value: l.toLowerCase(), label: l, group: "Databases" })),
];
export default function App() {
  const [skills, setSkills] = useState<string[]>(["typescript"]);
  return (
    <div>
      <label style={{ fontWeight: 700, display: "block", marginBottom: 8 }}>Skills (up to 5)</label>
      <MultiSelect options={options} value={skills} onChange={setSkills} max={5} placeholder="Search skills…" />
      <p className="out" id="out">Selected: {skills.join(", ") || "none"}</p>
    </div>
  );
}
`,
    shot: [{ do: "click", sel: ".ms-control" }], checks: [{ do: "click", sel: ".ms-control" }, { do: "fill", sel: ".ms-input", value: "py" }, { do: "countMax", sel: ".ms-opt", n: 1 }, { do: "press", key: "Enter" }, { do: "text", sel: "#out", has: "python" }, { do: "press", key: "Backspace" }, { do: "press", key: "Backspace" }, { do: "text", sel: "#out", has: "none" }],
  },
  {
    key: "date-range", file: "DateRangePicker", price: 16, tags: ["date picker", "calendar", "react"],
    tagline: "A React date-range picker with two-month view, presets and keyboard-friendly days",
    about: "Click a start day and an end day; the range highlights as you hover. Two months show side by side (one on phones), with previous/next navigation and presets such as Last 7 days and This month. Returns plain Date objects through onChange.",
    features: ["Start/end selection with hover preview", "Two-month view, one on small screens", "Presets: Today, Last 7 days, Last 30 days, This month", "Optional min/max dates", "Locale-aware labels via Intl"],
    props: "value: { start: Date | null, end: Date | null }, onChange: (range) => void, today?: Date, min?: Date, max?: Date, locale?: string",
    tsx: `import { useState } from "react";

export type Range = { start: Date | null; end: Date | null };
type Props = { value: Range; onChange: (r: Range) => void; today?: Date; min?: Date; max?: Date; locale?: string };

const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const same = (a: Date | null, b: Date | null) => !!a && !!b && day(a).getTime() === day(b).getTime();
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export function DateRangePicker({ value, onChange, today = day(new Date()), min, max, locale = "en-GB" }: Props) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [hover, setHover] = useState<Date | null>(null);
  const fmt = (d: Date) => d.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
  const label = value.start ? fmt(value.start) + (value.end ? " – " + fmt(value.end) : " – …") : "Choose dates";

  function pick(d: Date) {
    if (!value.start || value.end) onChange({ start: d, end: null });
    else if (d < value.start) onChange({ start: d, end: value.start });
    else onChange({ start: value.start, end: d });
  }
  function inRange(d: Date) {
    const end = value.end ?? (value.start && hover && hover > value.start ? hover : null);
    return !!value.start && !!end && d > value.start && d < end;
  }
  const presets: [string, () => Range][] = [
    ["Today", () => ({ start: today, end: today })],
    ["Last 7 days", () => ({ start: addDays(today, -6), end: today })],
    ["Last 30 days", () => ({ start: addDays(today, -29), end: today })],
    ["This month", () => ({ start: new Date(today.getFullYear(), today.getMonth(), 1), end: today })],
  ];

  function Month({ offset }: { offset: number }) {
    const m = new Date(view.getFullYear(), view.getMonth() + offset, 1);
    const lead = (m.getDay() + 6) % 7;
    const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => new Date(m.getFullYear(), m.getMonth(), i + 1))];
    return (
      <div className="drp-month">
        <h4>{m.toLocaleDateString(locale, { month: "long", year: "numeric" })}</h4>
        <div className="drp-grid">
          {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((w) => <span key={w} className="drp-wd">{w}</span>)}
          {cells.map((d, i) => d ? (
            <button key={i} className={"drp-day" + (same(d, value.start) || same(d, value.end) ? " edge" : "") + (inRange(d) ? " mid" : "") + (same(d, today) ? " today" : "")}
              disabled={(!!min && d < day(min)) || (!!max && d > day(max))} onClick={() => pick(d)} onMouseEnter={() => setHover(d)} aria-label={fmt(d)} aria-pressed={same(d, value.start) || same(d, value.end)}>{d.getDate()}</button>
          ) : <span key={i} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="drp">
      <button className="drp-trigger" onClick={() => setOpen(!open)} aria-expanded={open}>📅 <span className="drp-value">{label}</span></button>
      {open && (
        <div className="drp-pop" role="dialog" aria-label="Choose a date range">
          <div className="drp-presets">{presets.map(([l, f]) => <button key={l} onClick={() => onChange(f())}>{l}</button>)}</div>
          <div className="drp-cal">
            <div className="drp-nav">
              <button aria-label="Previous month" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))}>‹</button>
              <button aria-label="Next month" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))}>›</button>
            </div>
            <div className="drp-months"><Month offset={0} /><Month offset={1} /></div>
            <div className="drp-actions"><button onClick={() => onChange({ start: null, end: null })}>Clear</button><button className="drp-done" onClick={() => setOpen(false)}>Done</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
`,
    css: `.drp{position:relative;display:inline-block}.drp-trigger{border:1.5px solid var(--line);background:var(--surface);color:var(--ink);border-radius:12px;padding:12px 16px;font:inherit;font-weight:600;cursor:pointer}.drp-pop{position:absolute;top:calc(100% + 8px);left:50%;transform:translateX(-50%);display:flex;background:var(--surface);border:1px solid var(--line);border-radius:18px;box-shadow:0 30px 60px -30px rgba(0,0,0,.4);z-index:5}.drp-presets{display:grid;align-content:start;gap:4px;padding:14px;border-right:1px solid var(--line)}.drp-presets button{border:0;background:none;color:var(--ink);text-align:left;padding:8px 10px;border-radius:8px;cursor:pointer;white-space:nowrap;font:inherit;font-size:14px}.drp-presets button:hover{background:var(--bg)}.drp-cal{padding:14px;position:relative}.drp-nav{position:absolute;left:14px;right:14px;top:12px;display:flex;justify-content:space-between}.drp-nav button{width:32px;height:32px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--ink);cursor:pointer}.drp-months{display:flex;gap:22px}.drp-month h4{text-align:center;margin:6px 0 12px}.drp-grid{display:grid;grid-template-columns:repeat(7,38px);gap:2px 0}.drp-wd{font-size:11px;color:var(--mute);text-align:center;padding-bottom:4px}.drp-day{height:38px;border:0;background:none;color:var(--ink);font:inherit;font-size:14px;cursor:pointer;border-radius:10px}.drp-day:hover{background:var(--bg)}.drp-day.today{font-weight:800;text-decoration:underline}.drp-day.mid{background:color-mix(in srgb,var(--a) 14%,transparent);border-radius:0}.drp-day.edge{background:var(--a);color:var(--surface)}.drp-day:disabled{opacity:.3}.drp-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:10px}.drp-actions button{border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:9px;padding:7px 14px;cursor:pointer}.drp-actions .drp-done{background:var(--a);color:var(--surface);border-color:var(--a)}@media(max-width:720px){.drp-pop{flex-direction:column;left:0;transform:none;position:fixed;left:8px;right:8px;top:80px}.drp-presets{grid-template-columns:1fr 1fr;border-right:0;border-bottom:1px solid var(--line)}.drp-month+.drp-month{display:none}.drp-grid{grid-template-columns:repeat(7,1fr)}}`,
    app: `import { useState } from "react";
import { DateRangePicker, type Range } from "./DateRangePicker";

export default function App() {
  const [range, setRange] = useState<Range>({ start: null, end: null });
  const nights = range.start && range.end ? Math.round((range.end.getTime() - range.start.getTime()) / 86400000) : 0;
  return (
    <div style={{ display: "grid", gap: 14, justifyItems: "center", minHeight: 460 }}>
      <h2>Book your stay</h2>
      <DateRangePicker value={range} onChange={setRange} today={new Date(2026, 2, 12)} />
      <p id="out" style={{ color: "var(--mute)" }}>{nights ? nights + " nights selected" : "Pick check-in and check-out"}</p>
    </div>
  );
}
`,
    shot: [{ do: "click", sel: ".drp-trigger" }, { do: "click", sel: "button[aria-label='3 Mar 2026']" }, { do: "click", sel: "button[aria-label='9 Mar 2026']" }], checks: [{ do: "click", sel: ".drp-trigger" }, { do: "click", sel: "button[aria-label='3 Mar 2026']" }, { do: "click", sel: "button[aria-label='9 Mar 2026']" }, { do: "text", sel: "#out", has: "6 nights" }, { do: "click", sel: ".drp-presets button:nth-child(2)" }, { do: "text", sel: ".drp-value", has: "6 Mar 2026 – 12 Mar 2026" }],
  },
  {
    key: "command-palette", file: "CommandPalette", price: 17, tags: ["command palette", "cmd+k", "react"],
    tagline: "A ⌘K command palette for React with fuzzy search, groups, shortcuts and recent commands",
    about: "A spotlight-style command menu that opens with ⌘K / Ctrl+K. Commands are grouped, matched with a forgiving fuzzy search (letters in order, not necessarily together), navigated with the arrow keys and run with Enter. Recently used commands float to the top.",
    features: ["Opens with ⌘K / Ctrl+K or a button", "Fuzzy matching with highlighted letters", "Grouped commands with shortcut hints", "Arrow keys, Enter and Escape", "Recent commands section"],
    props: "commands: { id, label, group, shortcut?, run }[], open?: boolean, onOpenChange?: (open) => void",
    tsx: `import { useEffect, useMemo, useRef, useState } from "react";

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
`,
    css: `.cp-open{display:flex;gap:40px;align-items:center;border:1.5px solid var(--line);background:var(--surface);color:var(--mute);border-radius:12px;padding:11px 14px;font:inherit;cursor:pointer}kbd{font:12px ui-monospace,monospace;border:1px solid var(--line);border-bottom-width:2px;border-radius:6px;padding:1px 6px;color:var(--mute);background:var(--bg)}.cp-scrim{position:fixed;inset:0;background:rgba(0,0,0,.4);display:grid;justify-items:center;align-items:start;padding-top:12vh;z-index:10;animation:f .15s}@keyframes f{from{opacity:0}}.cp{width:min(580px,94vw);background:var(--surface);border:1px solid var(--line);border-radius:18px;box-shadow:0 40px 80px -30px rgba(0,0,0,.5);overflow:hidden;animation:p .2s cubic-bezier(.3,1.3,.5,1)}@keyframes p{from{transform:scale(.96)}}.cp-input{width:100%;border:0;border-bottom:1px solid var(--line);background:none;color:var(--ink);padding:18px;font:inherit;font-size:17px;outline:none}.cp-list{list-style:none;margin:0;padding:6px;max-height:340px;overflow:auto}.cp-group{font-size:11px;font-weight:800;color:var(--mute);padding:10px 12px 4px;letter-spacing:.06em}.cp-item{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:10px;cursor:pointer}.cp-item.act{background:color-mix(in srgb,var(--a) 14%,transparent)}.cp-item b{color:var(--a)}.cp-empty{padding:24px;text-align:center;color:var(--mute)}.cp-foot{display:flex;gap:16px;padding:10px 16px;border-top:1px solid var(--line);font-size:12px;color:var(--mute)}.log{margin-top:16px;color:var(--mute);text-align:center}`,
    app: `import { useState } from "react";
import { CommandPalette, type Command } from "./CommandPalette";

export default function App() {
  const [log, setLog] = useState("Press ⌘K / Ctrl+K or click the box.");
  const say = (m: string) => () => setLog(m);
  const commands: Command[] = [
    { id: "new-invoice", label: "Create invoice", group: "Actions", shortcut: "N I", run: say("Created a new invoice") },
    { id: "new-customer", label: "Add customer", group: "Actions", shortcut: "N C", run: say("Opened the new customer form") },
    { id: "export", label: "Export report to CSV", group: "Actions", run: say("Exported report.csv") },
    { id: "dash", label: "Go to dashboard", group: "Navigation", shortcut: "G D", run: say("Went to Dashboard") },
    { id: "settings", label: "Go to settings", group: "Navigation", shortcut: "G S", run: say("Went to Settings") },
    { id: "billing", label: "Open billing", group: "Navigation", run: say("Opened Billing") },
    { id: "dark", label: "Toggle dark mode", group: "Preferences", shortcut: "⇧ D", run: () => { document.body.classList.toggle("dark"); setLog("Toggled dark mode"); } },
    { id: "lang", label: "Change language", group: "Preferences", run: say("Opened language settings") },
  ];
  return <div style={{ display: "grid", justifyItems: "center" }}><CommandPalette commands={commands} /><p className="log" id="log">{log}</p></div>;
}
`,
    shot: [{ do: "click", sel: ".cp-open" }], checks: [{ do: "click", sel: ".cp-open" }, { do: "fill", sel: ".cp-input", value: "tgdrk" }, { do: "countMax", sel: ".cp-item", n: 1 }, { do: "press", key: "Enter" }, { do: "text", sel: "#log", has: "Toggled dark mode" }, { do: "press", key: "Control+k" }, { do: "text", sel: ".cp-group", has: "Recent" }],
  },
  {
    key: "kanban", file: "KanbanBoard", price: 19, tags: ["kanban", "drag and drop", "react"],
    tagline: "A React Kanban board with drag-and-drop, keyboard moves, WIP limits and quick add",
    about: "Columns of cards you can drag between (HTML5 drag and drop) or move with the ← → buttons, which also work by keyboard and on touch. Each column shows its count and an optional work-in-progress limit that turns red when exceeded. Add cards inline and filter by assignee.",
    features: ["Drag and drop between columns", "Keyboard and touch-friendly move buttons", "Work-in-progress limits", "Inline quick-add per column", "Filter by assignee"],
    props: "columns: { id, title, limit? }[], cards: { id, title, column, assignee, tag }[], onChange: (cards) => void",
    tsx: `import { useState } from "react";

export type KCard = { id: string; title: string; column: string; assignee: string; tag: string };
export type KColumn = { id: string; title: string; limit?: number };
type Props = { columns: KColumn[]; cards: KCard[]; onChange: (cards: KCard[]) => void };

export function KanbanBoard({ columns, cards, onChange }: Props) {
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [who, setWho] = useState("all");
  const [draft, setDraft] = useState<Record<string, string>>({});
  const people = [...new Set(cards.map((c) => c.assignee))];

  function move(id: string, column: string) { onChange(cards.map((c) => (c.id === id ? { ...c, column } : c))); }
  function shift(card: KCard, dir: -1 | 1) {
    const i = columns.findIndex((c) => c.id === card.column);
    const next = columns[i + dir]; if (next) move(card.id, next.id);
  }
  function add(col: string) {
    const title = (draft[col] ?? "").trim(); if (!title) return;
    onChange([...cards, { id: "c" + Date.now(), title, column: col, assignee: who === "all" ? people[0] ?? "Me" : who, tag: "New" }]);
    setDraft({ ...draft, [col]: "" });
  }

  return (
    <div className="kb">
      <div className="kb-filter">
        <span>Assignee:</span>
        {["all", ...people].map((p) => <button key={p} className={who === p ? "on" : ""} onClick={() => setWho(p)}>{p === "all" ? "Everyone" : p}</button>)}
      </div>
      <div className="kb-cols">
        {columns.map((col, ci) => {
          const list = cards.filter((c) => c.column === col.id);
          const shown = list.filter((c) => who === "all" || c.assignee === who);
          const overLimit = col.limit !== undefined && list.length > col.limit;
          return (
            <section key={col.id} className={"kb-col" + (over === col.id ? " over" : "")}
              onDragOver={(e) => { e.preventDefault(); setOver(col.id); }} onDragLeave={() => setOver(null)}
              onDrop={() => { if (drag) move(drag, col.id); setDrag(null); setOver(null); }}>
              <header><b>{col.title}</b><span className={"kb-count" + (overLimit ? " bad" : "")}>{list.length}{col.limit !== undefined ? " / " + col.limit : ""}</span></header>
              {shown.map((c) => (
                <article key={c.id} className={"kb-card" + (drag === c.id ? " dragging" : "")} draggable onDragStart={() => setDrag(c.id)} onDragEnd={() => setDrag(null)}>
                  <span className="kb-tag">{c.tag}</span>
                  <p>{c.title}</p>
                  <footer>
                    <i title={c.assignee}>{c.assignee.slice(0, 2).toUpperCase()}</i>
                    <span>
                      <button className="kb-left" disabled={ci === 0} onClick={() => shift(c, -1)} aria-label={"Move " + c.title + " left"}>←</button>
                      <button className="kb-right" disabled={ci === columns.length - 1} onClick={() => shift(c, 1)} aria-label={"Move " + c.title + " right"}>→</button>
                    </span>
                  </footer>
                </article>
              ))}
              <form className="kb-new" onSubmit={(e) => { e.preventDefault(); add(col.id); }}>
                <input value={draft[col.id] ?? ""} onChange={(e) => setDraft({ ...draft, [col.id]: e.target.value })} placeholder="+ Add a card" aria-label={"Add card to " + col.title} />
              </form>
            </section>
          );
        })}
      </div>
    </div>
  );
}
`,
    css: `.kb{width:min(1100px,100%)}.kb-filter{display:flex;gap:6px;align-items:center;margin-bottom:14px;flex-wrap:wrap;color:var(--mute);font-size:14px}.kb-filter button{border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:99px;padding:5px 12px;cursor:pointer}.kb-filter .on{background:var(--ink);color:var(--surface)}.kb-cols{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;overflow-x:auto}.kb-col{background:color-mix(in srgb,var(--line) 45%,var(--bg));border-radius:16px;padding:10px;display:grid;gap:8px;align-content:start;min-height:360px;min-width:220px;transition:background .2s}.kb-col.over{background:color-mix(in srgb,var(--a) 16%,var(--bg))}.kb-col header{display:flex;justify-content:space-between;padding:4px 6px}.kb-count{font-size:12px;font-weight:800;color:var(--mute);background:var(--surface);border-radius:99px;padding:2px 8px}.kb-count.bad{background:#fee2e2;color:#b91c1c}.kb-card{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:12px;cursor:grab;display:grid;gap:6px;animation:in .2s}@keyframes in{from{opacity:0;transform:translateY(4px)}}.kb-card.dragging{opacity:.4}.kb-card p{margin:0;font-weight:600;font-size:14px}.kb-tag{justify-self:start;font-size:11px;font-weight:800;color:var(--a);background:color-mix(in srgb,var(--a) 12%,transparent);border-radius:6px;padding:2px 7px}.kb-card footer{display:flex;justify-content:space-between;align-items:center}.kb-card i{font-style:normal;font-size:11px;font-weight:800;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--b);color:#fff}.kb-card footer button{border:1px solid var(--line);background:var(--bg);color:var(--ink);border-radius:7px;width:26px;height:26px;cursor:pointer;margin-left:3px}.kb-card footer button:disabled{opacity:.3}.kb-new input{width:100%;border:1.5px dashed var(--line);background:transparent;color:var(--ink);border-radius:10px;padding:9px;font:inherit;font-size:14px}@media(max-width:800px){.kb-cols{grid-template-columns:repeat(4,240px)}}`,
    app: `import { useState } from "react";
import { KanbanBoard, type KCard, type KColumn } from "./KanbanBoard";

const columns: KColumn[] = [{ id: "todo", title: "To do" }, { id: "doing", title: "In progress", limit: 3 }, { id: "review", title: "Review" }, { id: "done", title: "Done" }];
const start: KCard[] = [
  { id: "1", title: "Write April newsletter", column: "todo", assignee: "Njeri", tag: "Marketing" },
  { id: "2", title: "Fix M-Pesa callback retries", column: "todo", assignee: "Otieno", tag: "Bug" },
  { id: "3", title: "Photograph new stock", column: "todo", assignee: "Amina", tag: "Content" },
  { id: "4", title: "Checkout redesign", column: "doing", assignee: "Amina", tag: "Design" },
  { id: "5", title: "Courier rate API", column: "doing", assignee: "Otieno", tag: "Feature" },
  { id: "6", title: "Price list for Mombasa", column: "doing", assignee: "Njeri", tag: "Ops" },
  { id: "7", title: "Refund policy page", column: "review", assignee: "Njeri", tag: "Content" },
  { id: "8", title: "Set up Paybill", column: "done", assignee: "Otieno", tag: "Ops" },
];
export default function App() {
  const [cards, setCards] = useState(start);
  return <KanbanBoard columns={columns} cards={cards} onChange={setCards} />;
}
`,
    checks: [{ do: "text", sel: ".kb-col:nth-child(2) .kb-count", has: "3 / 3" }, { do: "click", sel: ".kb-col:nth-child(1) .kb-card:nth-of-type(1) .kb-right" }, { do: "text", sel: ".kb-col:nth-child(2) .kb-count", has: "4 / 3" }, { do: "countMin", sel: ".kb-count.bad", n: 1 }, { do: "fill", sel: ".kb-col:nth-child(4) .kb-new input", value: "Ship v2" }, { do: "press", key: "Enter" }, { do: "text", sel: ".kb-col:nth-child(4)", has: "Ship v2" }, { do: "click", sel: ".kb-filter button:nth-child(3)" }],
  },
  {
    key: "notification-center", file: "NotificationCenter", price: 13, tags: ["notifications", "inbox", "react"],
    tagline: "A React notification bell with an inbox panel, tabs, mark-as-read and dismiss",
    about: "A bell icon with an unread badge that opens a panel of notifications grouped into All, Unread and Mentions tabs. Items can be marked read individually or all at once, dismissed with a slide-out animation, and show relative times (‘5 min ago’).",
    features: ["Unread badge that updates live", "All / Unread / Mentions tabs", "Mark one or all as read", "Dismiss with animation", "Relative timestamps via Intl.RelativeTimeFormat"],
    props: "items: { id, title, body, time, read, kind }[], onChange: (items) => void, now?: Date",
    tsx: `import { useEffect, useRef, useState } from "react";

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
`,
    css: `.nc{position:relative}.nc-bell{position:relative;width:48px;height:48px;border-radius:14px;border:1px solid var(--line);background:var(--surface);color:var(--ink);cursor:pointer;display:grid;place-items:center}.nc-badge{position:absolute;top:-6px;right:-6px;min-width:22px;height:22px;border-radius:99px;background:#e5484d;color:#fff;font-size:12px;font-weight:800;display:grid;place-items:center;padding:0 6px;border:2px solid var(--bg);animation:pop .3s cubic-bezier(.3,1.6,.5,1)}@keyframes pop{from{transform:scale(0)}}.nc-panel{position:absolute;right:-140px;top:calc(100% + 10px);width:min(400px,92vw);background:var(--surface);border:1px solid var(--line);border-radius:18px;box-shadow:0 30px 60px -30px rgba(0,0,0,.4);overflow:hidden;z-index:5}.nc-panel header{display:flex;justify-content:space-between;align-items:center;padding:14px 16px}.nc-markall{border:0;background:none;color:var(--a);font-weight:700;cursor:pointer;font-size:13px}.nc-markall:disabled{opacity:.4}.nc-tabs{display:flex;gap:4px;padding:0 12px 8px;border-bottom:1px solid var(--line)}.nc-tabs button{border:0;background:none;color:var(--mute);padding:6px 10px;border-radius:8px;cursor:pointer;font-weight:600;font-size:13px}.nc-tabs .on{background:var(--bg);color:var(--ink)}.nc-panel ul{list-style:none;margin:0;padding:6px;max-height:360px;overflow:auto}.nc-item{display:grid;grid-template-columns:36px 1fr auto;gap:10px;padding:10px;border-radius:12px;cursor:pointer;transition:all .25s;position:relative}.nc-item:hover{background:var(--bg)}.nc-item.unread:before{content:"";position:absolute;left:2px;top:22px;width:6px;height:6px;border-radius:50%;background:var(--a)}.nc-item.out{opacity:0;transform:translateX(40px)}.nc-item p{margin:2px 0;color:var(--mute);font-size:13px}.nc-item small{color:var(--mute);font-size:12px}.nc-ic{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;font-size:11px;font-weight:800;color:#fff}.nc-ic.mention{background:var(--a)}.nc-ic.system{background:var(--mute)}.nc-ic.payment{background:#16a34a}.nc-x{border:0;background:none;color:var(--mute);cursor:pointer;align-self:start}.nc-empty{text-align:center;padding:30px;color:var(--mute)}`,
    app: `import { useState } from "react";
import { NotificationCenter, type Note } from "./NotificationCenter";

const now = new Date(2026, 4, 20, 10, 0);
const at = (min: number) => new Date(now.getTime() - min * 60000);
const start: Note[] = [
  { id: "1", title: "Achieng mentioned you", body: "@you can you check the Q2 numbers?", time: at(4), read: false, kind: "mention" },
  { id: "2", title: "Payment received", body: "KES 12,400 from Tembo Retail via M-Pesa", time: at(38), read: false, kind: "payment" },
  { id: "3", title: "Backup completed", body: "Your nightly backup finished in 2 min.", time: at(180), read: true, kind: "system" },
  { id: "4", title: "Kamau mentioned you", body: "@you the courier invoice is attached", time: at(1500), read: false, kind: "mention" },
  { id: "5", title: "Payment received", body: "KES 3,250 from Zuri Clinics", time: at(2900), read: true, kind: "payment" },
];
export default function App() {
  const [items, setItems] = useState(start);
  return <div style={{ minHeight: 520, display: "grid", justifyItems: "center", alignContent: "start", paddingTop: 20 }}><NotificationCenter items={items} onChange={setItems} now={now} /></div>;
}
`,
    shot: [{ do: "click", sel: ".nc-bell" }], checks: [{ do: "text", sel: ".nc-badge", has: "3" }, { do: "click", sel: ".nc-bell" }, { do: "click", sel: ".nc-tabs button:nth-child(3)" }, { do: "countMax", sel: ".nc-item", n: 2 }, { do: "click", sel: ".nc-markall" }, { do: "countMax", sel: ".nc-badge", n: 0 }, { do: "click", sel: ".nc-item .nc-x" }, { do: "countMax", sel: ".nc-item", n: 1 }],
  },
  {
    key: "use-form", file: "useForm", price: 14, tags: ["form validation", "hook", "react"],
    tagline: "A tiny typed useForm hook with field rules, touched state and async submit — plus a sign-up form",
    about: "A small, dependency-free form hook: declare rules per field (required, email, min length, must match another field, custom functions), get values, errors, touched flags and a submitting state back, and spread register(name) onto inputs. Ships with a complete sign-up form built on it.",
    features: ["Typed values and errors", "Built-in rules plus custom validators", "Errors shown after a field is touched or on submit", "Async submit with submitting state", "Example sign-up form included"],
    props: "useForm<T>({ initial: T, rules: Partial<Record<keyof T, Rule[]>>, onSubmit: (values) => Promise<void> | void })",
    tsx: `import { useState } from "react";

export type Rule = { required?: boolean; email?: boolean; min?: number; match?: string; test?: (v: string) => boolean; message: string };
type Options<T> = { initial: T; rules: Partial<Record<keyof T, Rule[]>>; onSubmit: (values: T) => Promise<void> | void };

export function useForm<T extends Record<string, string>>({ initial, rules, onSubmit }: Options<T>) {
  const [values, setValues] = useState<T>(initial);
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  function check(v: T): Partial<Record<keyof T, string>> {
    const out: Partial<Record<keyof T, string>> = {};
    for (const key of Object.keys(rules) as (keyof T)[]) {
      const val = v[key] ?? "";
      for (const r of rules[key] ?? []) {
        const bad = (r.required && !val.trim()) || (r.email && val && !/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(val)) || (r.min !== undefined && val.length < r.min) || (r.match !== undefined && val !== v[r.match as keyof T]) || (r.test && !r.test(val));
        if (bad) { out[key] = r.message; break; }
      }
    }
    return out;
  }
  const errors = check(values);
  const visibleErrors = Object.fromEntries(Object.entries(errors).filter(([k]) => submitted || touched[k as keyof T])) as Partial<Record<keyof T, string>>;

  return {
    values, errors: visibleErrors, submitting,
    register: (name: keyof T) => ({
      name: String(name), value: values[name],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setValues((v) => ({ ...v, [name]: e.target.value })),
      onBlur: () => setTouched((t) => ({ ...t, [name]: true })),
      "aria-invalid": !!visibleErrors[name],
    }),
    reset: () => { setValues(initial); setTouched({}); setSubmitted(false); },
    handleSubmit: async (e: React.FormEvent) => {
      e.preventDefault(); setSubmitted(true);
      if (Object.keys(check(values)).length) return;
      setSubmitting(true); try { await onSubmit(values); } finally { setSubmitting(false); }
    },
  };
}
`,
    css: `.ff{width:min(440px,100%);background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:28px;display:grid;gap:12px}.ff h2{margin:0}.ff label{display:grid;gap:6px;font-size:13px;font-weight:700}.ff input,.ff select{border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:10px;padding:11px;font:inherit}.ff [aria-invalid=true]{border-color:#e5484d}.ff-err{color:#e5484d;font-size:12px;font-weight:600;min-height:0}.ff button{border:0;border-radius:10px;padding:13px;background:var(--a);color:var(--surface);font:inherit;font-weight:800;cursor:pointer}.ff button:disabled{opacity:.6}.ff-success{color:var(--a);font-weight:800}.ff-row{display:flex;gap:8px;align-items:center;font-weight:500!important}`,
    app: `import { useState } from "react";
import { useForm } from "./useForm";

type SignUp = { name: string; email: string; password: string; confirm: string; plan: string; terms: string };
export default function App() {
  const [done, setDone] = useState("");
  const f = useForm<SignUp>({
    initial: { name: "", email: "", password: "", confirm: "", plan: "", terms: "" },
    rules: {
      name: [{ required: true, message: "Tell us your name." }],
      email: [{ required: true, message: "E-mail is required." }, { email: true, message: "That e-mail doesn't look right." }],
      password: [{ min: 8, message: "Use at least 8 characters." }, { test: (v) => /\\d/.test(v), message: "Add at least one number." }],
      confirm: [{ match: "password", message: "Passwords don't match." }],
      plan: [{ required: true, message: "Pick a plan." }],
      terms: [{ required: true, message: "Please accept the terms." }],
    },
    onSubmit: async (v) => { await new Promise((r) => setTimeout(r, 600)); setDone("Welcome aboard, " + v.name + "! ✓"); },
  });
  const field = (name: keyof SignUp, label: string, type = "text") => (
    <label>{label}<input type={type} {...f.register(name)} />{f.errors[name] && <span className="ff-err">{f.errors[name]}</span>}</label>
  );
  return (
    <form className="ff" onSubmit={f.handleSubmit} noValidate>
      <h2>Create an account</h2>
      {field("name", "Full name")}{field("email", "E-mail", "email")}{field("password", "Password", "password")}{field("confirm", "Confirm password", "password")}
      <label>Plan<select {...f.register("plan")}><option value="">Choose…</option><option value="starter">Starter</option><option value="pro">Pro</option></select>{f.errors.plan && <span className="ff-err">{f.errors.plan}</span>}</label>
      <label className="ff-row"><input type="checkbox" name="terms" checked={f.values.terms === "yes"} onChange={(e) => f.register("terms").onChange({ target: { value: e.target.checked ? "yes" : "" } } as React.ChangeEvent<HTMLInputElement>)} /> I accept the terms</label>
      {f.errors.terms && <span className="ff-err">{f.errors.terms}</span>}
      <button disabled={f.submitting}>{f.submitting ? "Creating…" : "Create account"}</button>
      <p className="ff-success" id="ok">{done}</p>
    </form>
  );
}
`,
    checks: [{ do: "click", sel: ".ff button" }, { do: "countMin", sel: ".ff-err", n: 5 }, { do: "fill", sel: "input[name=name]", value: "Wanjiru" }, { do: "fill", sel: "input[name=email]", value: "w@studio.co" }, { do: "fill", sel: "input[name=password]", value: "safari2026" }, { do: "fill", sel: "input[name=confirm]", value: "safari2026" }, { do: "click", sel: ".ff-row input" }, { do: "countMax", sel: ".ff-err", n: 1 }],
  },
  {
    key: "file-tree", file: "FileTree", price: 13, tags: ["tree view", "file explorer", "react"],
    tagline: "A React file tree with expand/collapse, tri-state checkboxes and arrow-key navigation",
    about: "A recursive tree for folders and files: folders expand and collapse, checkboxes cascade down to children and show an indeterminate state on partly-selected parents, and the tree follows the ARIA tree pattern with arrow keys. Reports the selected file paths.",
    features: ["Recursive folders of any depth", "Tri-state checkboxes that cascade", "Expand/collapse all", "Arrow-key navigation (ARIA tree)", "onSelect returns file paths"],
    props: "data: TreeNode[], onSelect?: (paths: string[]) => void, defaultOpen?: string[]",
    tsx: `import { useEffect, useRef, useState } from "react";

export type TreeNode = { name: string; children?: TreeNode[]; size?: string };
type Props = { data: TreeNode[]; onSelect?: (paths: string[]) => void; defaultOpen?: string[] };

function files(n: TreeNode, base: string): string[] { const p = base + n.name; return n.children ? n.children.flatMap((c) => files(c, p + "/")) : [p]; }

export function FileTree({ data, onSelect, defaultOpen = [] }: Props) {
  const [open, setOpen] = useState<Set<string>>(new Set(defaultOpen));
  const [sel, setSel] = useState<Set<string>>(new Set());
  const root = useRef<HTMLUListElement>(null);
  useEffect(() => { onSelect?.([...sel]); }, [sel, onSelect]);

  function toggleOpen(p: string) { const n = new Set(open); if (n.has(p)) n.delete(p); else n.add(p); setOpen(n); }
  function toggleSel(node: TreeNode, base: string) {
    const fs = files(node, base); const all = fs.every((f) => sel.has(f)); const n = new Set(sel);
    fs.forEach((f) => (all ? n.delete(f) : n.add(f))); setSel(n);
  }
  function allFolders(nodes: TreeNode[], base = ""): string[] { return nodes.flatMap((n) => (n.children ? [base + n.name, ...allFolders(n.children, base + n.name + "/")] : [])); }
  function onKey(e: React.KeyboardEvent) {
    const items = [...(root.current?.querySelectorAll<HTMLElement>("[role=treeitem] > .ft-row") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown") { e.preventDefault(); items[Math.min(items.length - 1, i + 1)]?.focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); items[Math.max(0, i - 1)]?.focus(); }
  }

  function render(nodes: TreeNode[], base: string, depth: number) {
    return nodes.map((n) => {
      const p = base + n.name; const fs = files(n, base); const count = fs.filter((f) => sel.has(f)).length;
      const state = count === 0 ? false : count === fs.length ? true : "mixed";
      const isOpen = open.has(p);
      return (
        <li key={p} role="treeitem" aria-expanded={n.children ? isOpen : undefined} aria-checked={state === "mixed" ? "mixed" : state}>
          <div className="ft-row" tabIndex={0} style={{ paddingLeft: 8 + depth * 18 }}
            onKeyDown={(e) => { if (n.children && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { e.preventDefault(); if ((e.key === "ArrowRight") !== isOpen) toggleOpen(p); } if (e.key === " ") { e.preventDefault(); toggleSel(n, base); } }}>
            {n.children ? <button className="ft-caret" onClick={() => toggleOpen(p)} aria-label={(isOpen ? "Collapse " : "Expand ") + n.name}>{isOpen ? "▾" : "▸"}</button> : <span className="ft-caret" />}
            <input type="checkbox" checked={state === true} ref={(el) => { if (el) el.indeterminate = state === "mixed"; }} onChange={() => toggleSel(n, base)} aria-label={"Select " + n.name} tabIndex={-1} />
            <span className="ft-ic">{n.children ? (isOpen ? "📂" : "📁") : "📄"}</span>
            <span className="ft-name">{n.name}</span>{n.size && <small>{n.size}</small>}
          </div>
          {n.children && isOpen && <ul role="group">{render(n.children, p + "/", depth + 1)}</ul>}
        </li>
      );
    });
  }
  return (
    <div className="ft">
      <div className="ft-bar"><button onClick={() => setOpen(new Set(allFolders(data)))}>Expand all</button><button onClick={() => setOpen(new Set())}>Collapse all</button></div>
      <ul className="ft-tree" role="tree" ref={root} onKeyDown={onKey} aria-multiselectable="true">{render(data, "", 0)}</ul>
      <p className="ft-sum">{sel.size} {sel.size === 1 ? "file" : "files"} selected</p>
    </div>
  );
}
`,
    css: `.ft{width:min(460px,100%);background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:14px}.ft-bar{display:flex;gap:6px;margin-bottom:8px}.ft-bar button{border:1px solid var(--line);background:var(--bg);color:var(--ink);border-radius:8px;padding:5px 10px;cursor:pointer;font-size:13px}.ft ul{list-style:none;margin:0;padding:0}.ft-row{display:flex;align-items:center;gap:6px;padding:5px 8px;border-radius:8px;outline:none;font-size:14px}.ft-row:hover{background:var(--bg)}.ft-row:focus-visible{box-shadow:inset 0 0 0 2px var(--a)}.ft-caret{width:18px;border:0;background:none;color:var(--mute);cursor:pointer;padding:0;font-size:12px}.ft-row input{accent-color:var(--a)}.ft-name{flex:1}.ft-row small{color:var(--mute);font-size:12px}.ft-sum{margin:10px 8px 0;color:var(--a);font-weight:700;font-size:14px}.paths{margin-top:12px;font:12px ui-monospace,monospace;color:var(--mute);max-width:460px;word-break:break-all}`,
    app: `import { useCallback, useState } from "react";
import { FileTree, type TreeNode } from "./FileTree";

const data: TreeNode[] = [
  { name: "src", children: [
    { name: "components", children: [{ name: "Button.tsx", size: "2 KB" }, { name: "Modal.tsx", size: "5 KB" }, { name: "Table.tsx", size: "9 KB" }] },
    { name: "pages", children: [{ name: "index.tsx", size: "3 KB" }, { name: "checkout.tsx", size: "7 KB" }] },
    { name: "main.tsx", size: "1 KB" },
  ] },
  { name: "public", children: [{ name: "logo.svg", size: "4 KB" }, { name: "robots.txt", size: "1 KB" }] },
  { name: "package.json", size: "1 KB" },
  { name: "README.md", size: "2 KB" },
];
export default function App() {
  const [paths, setPaths] = useState<string[]>([]);
  const onSelect = useCallback((p: string[]) => setPaths(p), []);
  return <div><FileTree data={data} onSelect={onSelect} defaultOpen={["src"]} /><p className="paths">{paths.join(" · ")}</p></div>;
}
`,
    checks: [{ do: "click", sel: "button[aria-label='Expand components']" }, { do: "countMin", sel: ".ft-name", n: 8 }, { do: "click", sel: "input[aria-label='Select components']" }, { do: "text", sel: ".ft-sum", has: "3 files" }, { do: "countMin", sel: "[aria-checked=mixed]", n: 1 }, { do: "click", sel: "input[aria-label='Select src']" }, { do: "text", sel: ".ft-sum", has: "6 files" }],
  },
  {
    key: "lightbox", file: "Lightbox", price: 12, tags: ["gallery", "lightbox", "react"],
    tagline: "A React photo gallery with a keyboard and swipe-friendly lightbox and thumbnail strip",
    about: "A responsive masonry-style grid that opens any photo in a full-screen lightbox with captions, a counter, previous/next arrows, a thumbnail strip, arrow-key and swipe navigation, and Escape to close. Focus returns to the thumbnail you opened.",
    features: ["Responsive photo grid", "Full-screen lightbox with captions", "Arrow keys, swipe and thumbnail strip", "Escape closes, focus returns", "Works with any image URLs"],
    props: "images: { src, alt, caption? }[]",
    tsx: `import { useEffect, useRef, useState } from "react";

export type Photo = { src: string; alt: string; caption?: string };

export function Lightbox({ images }: { images: Photo[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const x0 = useRef<number | null>(null);
  const go = (d: number) => setIndex((i) => (i === null ? i : (i + d + images.length) % images.length));
  const close = () => { setIndex(null); setTimeout(() => opener.current?.focus(), 0); };
  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey); document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [index]);

  return (
    <>
      <div className="lb-grid">
        {images.map((im, i) => (
          <button key={im.src} className="lb-thumb" onClick={(e) => { opener.current = e.currentTarget; setIndex(i); }} aria-label={"Open " + im.alt}>
            <img src={im.src} alt={im.alt} loading="lazy" />
          </button>
        ))}
      </div>
      {index !== null && (
        <div className="lb-modal" role="dialog" aria-modal="true" aria-label={images[index].alt}
          onPointerDown={(e) => (x0.current = e.clientX)} onPointerUp={(e) => { if (x0.current !== null && Math.abs(e.clientX - x0.current) > 50) go(e.clientX < x0.current ? 1 : -1); x0.current = null; }}>
          <button className="lb-close" onClick={close} aria-label="Close">✕</button>
          <button className="lb-nav prev" onClick={() => go(-1)} aria-label="Previous photo">‹</button>
          <figure><img key={index} src={images[index].src} alt={images[index].alt} /><figcaption>{images[index].caption ?? images[index].alt}<span className="lb-count">{index + 1} / {images.length}</span></figcaption></figure>
          <button className="lb-nav next" onClick={() => go(1)} aria-label="Next photo">›</button>
          <div className="lb-strip">{images.map((im, i) => <button key={im.src} className={i === index ? "on" : ""} onClick={() => setIndex(i)} aria-label={"Show " + im.alt}><img src={im.src} alt="" /></button>)}</div>
        </div>
      )}
    </>
  );
}
`,
    css: `.lb-grid{columns:3 220px;column-gap:10px;width:min(960px,100%)}.lb-thumb{display:block;width:100%;margin:0 0 10px;padding:0;border:0;border-radius:14px;overflow:hidden;cursor:zoom-in;break-inside:avoid;background:var(--line)}.lb-thumb img{width:100%;display:block;transition:transform .4s}.lb-thumb:hover img{transform:scale(1.04)}.lb-modal{position:fixed;inset:0;background:rgba(8,8,12,.94);display:grid;grid-template-columns:60px 1fr 60px;grid-template-rows:1fr auto;align-items:center;z-index:20;animation:f .2s;touch-action:pan-y}@keyframes f{from{opacity:0}}.lb-modal figure{margin:0;display:grid;justify-items:center;gap:10px;grid-column:2}.lb-modal figure img{max-width:100%;max-height:74vh;border-radius:10px;animation:z .3s}@keyframes z{from{transform:scale(.96);opacity:.4}}figcaption{color:#ddd;display:flex;gap:16px}.lb-count{color:#999}.lb-nav,.lb-close{border:0;background:rgba(255,255,255,.1);color:#fff;width:46px;height:46px;border-radius:50%;font-size:24px;cursor:pointer;justify-self:center}.lb-close{position:absolute;top:16px;right:16px;font-size:18px}.lb-strip{grid-column:1/-1;display:flex;gap:6px;justify-content:center;padding:14px;overflow-x:auto}.lb-strip button{border:2px solid transparent;padding:0;border-radius:8px;overflow:hidden;opacity:.5;cursor:pointer;flex:none}.lb-strip button.on{border-color:#fff;opacity:1}.lb-strip img{width:56px;height:40px;object-fit:cover;display:block}`,
    app: `import { Lightbox, type Photo } from "./Lightbox";

// Demo photos are generated SVG landscapes so the demo has no external image requests.
function scene(i: number, w: number, h: number) {
  const hue = (i * 47) % 360;
  const svg = "<svg xmlns='http://www.w3.org/2000/svg' width='" + w + "' height='" + h + "'><defs><linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='hsl(" + hue + ",70%,72%)'/><stop offset='1' stop-color='hsl(" + ((hue + 40) % 360) + ",80%,88%)'/></linearGradient></defs><rect width='100%' height='100%' fill='url(#s)'/><circle cx='" + w * 0.72 + "' cy='" + h * 0.3 + "' r='" + h * 0.09 + "' fill='hsl(" + ((hue + 180) % 360) + ",90%,92%)'/><path d='M0 " + h * 0.7 + " L" + w * 0.3 + " " + h * 0.42 + " L" + w * 0.55 + " " + h * 0.65 + " L" + w * 0.78 + " " + h * 0.48 + " L" + w + " " + h * 0.7 + " V" + h + " H0Z' fill='hsl(" + hue + ",35%,32%)'/><path d='M0 " + h * 0.85 + " Q" + w * 0.5 + " " + h * 0.7 + " " + w + " " + h * 0.86 + " V" + h + " H0Z' fill='hsl(" + hue + ",30%,20%)'/></svg>";
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}
const places = ["Lamu Old Town", "Hell's Gate", "Diani Beach", "Mount Longonot", "Lake Nakuru", "Chalbi Desert", "Kakamega Forest", "Tsavo East", "Amboseli", "Watamu", "Ngong Hills", "Lake Bogoria"];
const images: Photo[] = places.map((p, i) => ({ src: scene(i, 800, i % 3 === 0 ? 1000 : 560), alt: p, caption: p + " · Kenya" }));
export default function App() { return <Lightbox images={images} />; }
`,
    checks: [{ do: "countMin", sel: ".lb-thumb", n: 12 }, { do: "click", sel: ".lb-thumb:nth-child(3)" }, { do: "visible", sel: ".lb-modal" }, { do: "text", sel: ".lb-count", has: "3 / 12" }, { do: "press", key: "ArrowRight" }, { do: "text", sel: ".lb-count", has: "4 / 12" }, { do: "press", key: "Escape" }, { do: "countMax", sel: ".lb-modal", n: 0 }],
  },
  {
    key: "virtual-list", file: "VirtualList", price: 15, tags: ["virtual scroll", "performance", "react"],
    tagline: "A React virtual list that renders 10,000+ rows smoothly, with search and jump-to-row",
    about: "Only the rows in view (plus a small overscan) are in the DOM, so a list of tens of thousands of items scrolls smoothly. Fixed row height, a render-prop for each row, scrollToIndex via a ref, and a demo with search and ‘jump to row’.",
    features: ["Renders only visible rows", "Handles 10,000+ items", "Render-prop rows", "scrollToIndex through a ref", "Configurable overscan and row height"],
    props: "count: number, rowHeight: number, height: number, overscan?: number, children: (index) => ReactNode, ref → { scrollToIndex(i) }",
    tsx: `import { forwardRef, useImperativeHandle, useRef, useState, type ReactNode } from "react";

export type VirtualListHandle = { scrollToIndex: (i: number) => void };
type Props = { count: number; rowHeight: number; height: number; overscan?: number; children: (index: number) => ReactNode };

export const VirtualList = forwardRef<VirtualListHandle, Props>(function VirtualList({ count, rowHeight, height, overscan = 6, children }, ref) {
  const box = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(0);
  useImperativeHandle(ref, () => ({ scrollToIndex: (i) => { if (box.current) box.current.scrollTop = Math.max(0, i * rowHeight - height / 2 + rowHeight / 2); } }), [rowHeight, height]);
  const first = Math.max(0, Math.floor(top / rowHeight) - overscan);
  const last = Math.min(count - 1, Math.ceil((top + height) / rowHeight) + overscan);
  const rows = [];
  for (let i = first; i <= last; i++) rows.push(<div key={i} className="vl-row" style={{ position: "absolute", top: i * rowHeight, height: rowHeight, left: 0, right: 0 }}>{children(i)}</div>);
  return (
    <div className="vl-list" ref={box} style={{ height, overflowY: "auto", position: "relative" }} onScroll={(e) => setTop(e.currentTarget.scrollTop)} role="list" aria-rowcount={count}>
      <div style={{ height: count * rowHeight, position: "relative" }}>{rows}</div>
    </div>
  );
});
`,
    css: `.vl{width:min(560px,100%);display:grid;gap:10px}.vl-bar{display:flex;gap:8px}.vl-bar input{flex:1;border:1.5px solid var(--line);background:var(--surface);color:var(--ink);border-radius:10px;padding:10px;font:inherit}.vl-bar button{border:0;border-radius:10px;padding:0 16px;background:var(--a);color:var(--surface);font-weight:800;cursor:pointer}.vl-list{background:var(--surface);border:1px solid var(--line);border-radius:16px}.vl-row{display:flex;align-items:center;gap:12px;padding:0 14px;border-bottom:1px solid var(--line);font-size:14px}.vl-row b{width:64px;color:var(--mute);font-weight:600;font-family:ui-monospace,monospace}.vl-row span{flex:1}.vl-row em{font-style:normal;font-weight:700}.vl-row.hit{background:color-mix(in srgb,var(--a) 14%,transparent)}.vl-meta{color:var(--mute);font-size:13px}`,
    app: `import { useMemo, useRef, useState } from "react";
import { VirtualList, type VirtualListHandle } from "./VirtualList";

const FIRST = ["Amina", "Otieno", "Njeri", "Baraka", "Zawadi", "Kiprop", "Fatuma", "Mwangi", "Leah", "Daniel"];
const LAST = ["Mutua", "Odhiambo", "Wambui", "Kariuki", "Chebet", "Njoroge", "Hassan", "Okafor"];
const ALL = Array.from({ length: 10000 }, (_, i) => ({ n: i + 1, name: FIRST[(i * 7) % 10] + " " + LAST[(i * 3) % 8], amt: 100 + ((i * 7919) % 99000) }));
export default function App() {
  const ref = useRef<VirtualListHandle>(null);
  const [q, setQ] = useState("");
  const [jump, setJump] = useState("");
  const [hit, setHit] = useState(-1);
  const rows = useMemo(() => (q ? ALL.filter((r) => r.name.toLowerCase().includes(q.toLowerCase())) : ALL), [q]);
  return (
    <div className="vl">
      <div className="vl-bar"><input className="vl-search" placeholder="Filter by name…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <form className="vl-bar" onSubmit={(e) => { e.preventDefault(); const i = rows.findIndex((r) => r.n === Number(jump)); setHit(i); if (i >= 0) ref.current?.scrollToIndex(i); }}>
        <input className="vl-jump" inputMode="numeric" placeholder="Jump to row #" value={jump} onChange={(e) => setJump(e.target.value)} /><button>Go</button>
      </form>
      <p className="vl-meta">{rows.length.toLocaleString("en")} rows · only the visible ones are rendered</p>
      <VirtualList ref={ref} count={rows.length} rowHeight={44} height={420}>
        {(i) => <div className={"vl-inner" + (i === hit ? " hit" : "")} style={{ display: "contents" }}><b>#{rows[i].n}</b><span>{rows[i].name}</span><em>KES {rows[i].amt.toLocaleString("en")}</em></div>}
      </VirtualList>
    </div>
  );
}
`,
    checks: [{ do: "countMax", sel: ".vl-row", n: 40 }, { do: "fill", sel: ".vl-jump", value: "5000" }, { do: "click", sel: ".vl-bar button" }, { do: "text", sel: ".vl-list", has: "#5000" }, { do: "fill", sel: ".vl-search", value: "Leah" }, { do: "text", sel: ".vl-meta", has: "1,000 rows" }],
  },
  {
    key: "color-picker", file: "ColorPicker", price: 14, tags: ["color picker", "design tool", "react"],
    tagline: "A React colour picker with saturation area, hue slider, hex input, swatches and contrast check",
    about: "Drag in the saturation/brightness square and along the hue bar, type a hex code, or pick a saved swatch. The picker shows the colour in HEX, RGB and HSL and the WCAG contrast ratio against white and black text, with AA/AAA badges.",
    features: ["Saturation/brightness area and hue slider (pointer and keyboard)", "Hex input with validation", "HEX, RGB and HSL readouts", "WCAG contrast ratio with AA/AAA badges", "Saved swatches"],
    props: "value: string (hex), onChange: (hex) => void, swatches?: string[]",
    tsx: `import { useRef } from "react";

type Props = { value: string; onChange: (hex: string) => void; swatches?: string[] };
type HSV = { h: number; s: number; v: number };

export const hexToRgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgbToHex = (r: number, g: number, b: number) => "#" + [r, g, b].map((x) => Math.round(x).toString(16).padStart(2, "0")).join("");
function hexToHsv(hex: string): HSV { const [r, g, b] = hexToRgb(hex).map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return { h: (h * 60 + 360) % 360, s: mx ? d / mx : 0, v: mx }; }
function hsvToHex({ h, s, v }: HSV) { const f = (n: number) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return rgbToHex(f(5) * 255, f(3) * 255, f(1) * 255); }
function lum(hex: string) { const [r, g, b] = hexToRgb(hex).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
export function contrast(a: string, b: string) { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }
function hsl(hex: string) { const [r, g, b] = hexToRgb(hex).map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0; return Math.round(hexToHsv(hex).h) + "°, " + Math.round(s * 100) + "%, " + Math.round(l * 100) + "%"; }

export function ColorPicker({ value, onChange, swatches = [] }: Props) {
  const hsv = hexToHsv(value);
  const area = useRef<HTMLDivElement>(null);
  function drag(e: React.PointerEvent, el: HTMLElement | null, fn: (x: number, y: number) => void) {
    if (!el) return; const r = el.getBoundingClientRect();
    const move = (ev: PointerEvent | React.PointerEvent) => fn(Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height)));
    move(e); const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  }
  const badge = (c: number) => (c >= 7 ? "AAA" : c >= 4.5 ? "AA" : c >= 3 ? "AA large" : "Fail");
  const cw = contrast(value, "#ffffff"), cb = contrast(value, "#000000");
  return (
    <div className="clr">
      <div className="clr-area" ref={area} style={{ background: "hsl(" + hsv.h + ",100%,50%)" }} onPointerDown={(e) => drag(e, area.current, (x, y) => onChange(hsvToHex({ ...hsv, s: x, v: 1 - y })))}
        tabIndex={0} role="slider" aria-label="Saturation and brightness" aria-valuetext={Math.round(hsv.s * 100) + "% saturation, " + Math.round(hsv.v * 100) + "% brightness"}
        onKeyDown={(e) => { const d = e.shiftKey ? 0.1 : 0.02; const m: Record<string, Partial<HSV>> = { ArrowRight: { s: Math.min(1, hsv.s + d) }, ArrowLeft: { s: Math.max(0, hsv.s - d) }, ArrowUp: { v: Math.min(1, hsv.v + d) }, ArrowDown: { v: Math.max(0, hsv.v - d) } }; if (m[e.key]) { e.preventDefault(); onChange(hsvToHex({ ...hsv, ...m[e.key] })); } }}>
        <i style={{ left: hsv.s * 100 + "%", top: (1 - hsv.v) * 100 + "%", background: value }} />
      </div>
      <input className="clr-hue" type="range" min={0} max={359} value={Math.round(hsv.h)} onChange={(e) => onChange(hsvToHex({ ...hsv, h: Number(e.target.value), s: hsv.s || 0.6, v: hsv.v || 0.6 }))} aria-label="Hue" />
      <div className="clr-row">
        <span className="clr-prev" style={{ background: value }} />
        <input className="clr-hex" defaultValue={value} key={value} aria-label="Hex colour" onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
          onBlur={(e) => { const v = e.target.value.trim().replace(/^([^#])/, "#$1"); if (/^#[0-9a-f]{6}$/i.test(v)) onChange(v.toLowerCase()); else e.target.value = value; }} />
      </div>
      <dl className="clr-info"><dt>RGB</dt><dd>{hexToRgb(value).join(", ")}</dd><dt>HSL</dt><dd>{hsl(value)}</dd></dl>
      <div className="clr-contrast">
        <span style={{ background: value, color: "#fff" }}>Aa {cw.toFixed(2)}:1 <b>{badge(cw)}</b></span>
        <span style={{ background: value, color: "#000" }}>Aa {cb.toFixed(2)}:1 <b>{badge(cb)}</b></span>
      </div>
      {swatches.length > 0 && <div className="clr-sw">{swatches.map((s) => <button key={s} style={{ background: s }} onClick={() => onChange(s)} aria-label={"Use " + s} className={s === value ? "on" : ""} />)}</div>}
    </div>
  );
}
`,
    css: `.clr{width:min(300px,100%);background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:14px;display:grid;gap:12px}.clr-area{position:relative;height:180px;border-radius:12px;cursor:crosshair;touch-action:none;outline:none}.clr-area:before,.clr-area:after{content:"";position:absolute;inset:0;border-radius:inherit}.clr-area:before{background:linear-gradient(90deg,#fff,transparent)}.clr-area:after{background:linear-gradient(0deg,#000,transparent)}.clr-area:focus-visible{box-shadow:0 0 0 3px var(--a)}.clr-area i{position:absolute;z-index:1;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.3),0 2px 6px rgba(0,0,0,.3);pointer-events:none}.clr-hue{-webkit-appearance:none;appearance:none;width:100%;height:14px;border-radius:99px;background:linear-gradient(90deg,red,#ff0,lime,cyan,blue,#f0f,red)}.clr-hue::-webkit-slider-thumb{-webkit-appearance:none;width:20px;height:20px;border-radius:50%;background:#fff;border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.3)}.clr-row{display:flex;gap:8px}.clr-prev{width:42px;border-radius:10px;border:1px solid var(--line)}.clr-hex{flex:1;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:10px;padding:9px;font:14px ui-monospace,monospace}.clr-info{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;font-size:13px;margin:0}.clr-info dt{color:var(--mute)}.clr-info dd{margin:0;font-family:ui-monospace,monospace}.clr-contrast{display:grid;gap:6px}.clr-contrast span{border-radius:10px;padding:8px 10px;font-size:13px;font-weight:600;display:flex;justify-content:space-between}.clr-sw{display:flex;gap:6px;flex-wrap:wrap}.clr-sw button{width:26px;height:26px;border-radius:8px;border:2px solid var(--surface);box-shadow:0 0 0 1px var(--line);cursor:pointer}.clr-sw .on{box-shadow:0 0 0 2px var(--ink)}`,
    app: `import { useState } from "react";
import { ColorPicker } from "./ColorPicker";

export default function App() {
  const [c, setC] = useState("#1e7a55");
  return (
    <div style={{ display: "flex", gap: 24, flexWrap: "wrap", justifyContent: "center", alignItems: "center" }}>
      <ColorPicker value={c} onChange={setC} swatches={["#1e7a55", "#e8603c", "#8b7cff", "#f2b33d", "#0ea5e9", "#111111"]} />
      <div style={{ width: 240, padding: 22, borderRadius: 18, background: c, color: "#fff" }}><b>Preview card</b><p id="cur">{c}</p></div>
    </div>
  );
}
`,
    checks: [{ do: "click", sel: ".clr-sw button:nth-child(2)" }, { do: "text", sel: "#cur", has: "#e8603c" }, { do: "fill", sel: ".clr-hex", value: "#0ea5e9" }, { do: "press", key: "Enter" }, { do: "text", sel: "#cur", has: "#0ea5e9" }, { do: "text", sel: ".clr-contrast", has: ":1" }, { do: "fill", sel: ".clr-hue", value: "120" }, { do: "text", sel: ".clr-info", has: "120°" }],
  },
  {
    key: "chat-thread", file: "ChatThread", price: 16, tags: ["chat", "messaging", "react"],
    tagline: "A React chat thread with day separators, grouped bubbles, reactions and a smart composer",
    about: "A complete chat view: messages grouped by sender and day, read ticks, emoji reactions on hover or long-press, auto-scroll that doesn't fight you when you've scrolled up, and a composer where Enter sends and Shift+Enter adds a line. The demo replies after a short typing indicator.",
    features: ["Day separators and grouped bubbles", "Emoji reactions per message", "Smart auto-scroll with ‘new messages’ pill", "Enter to send, Shift+Enter for a new line", "Typing indicator"],
    props: "me: string, messages: { id, from, text, time, reactions? }[], onSend: (text) => void, typing?: string | null",
    tsx: `import { useEffect, useLayoutEffect, useRef, useState } from "react";

export type Msg = { id: string; from: string; text: string; time: Date; reactions?: Record<string, number> };
type Props = { me: string; messages: Msg[]; onSend: (text: string) => void; onReact?: (id: string, emoji: string) => void; typing?: string | null };
const EMOJI = ["👍", "❤️", "😂", "🎉"];

export function ChatThread({ me, messages, onSend, onReact, typing }: Props) {
  const [text, setText] = useState("");
  const [pinned, setPinned] = useState(true);
  const [unseen, setUnseen] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const prev = useRef(messages.length);

  useLayoutEffect(() => {
    const added = messages.length - prev.current; prev.current = messages.length;
    if (pinned) box.current?.scrollTo({ top: box.current.scrollHeight }); else if (added > 0) setUnseen((u) => u + added);
  }, [messages, typing, pinned]);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }); }, []);
  const onScroll = () => { const el = box.current!; const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40; setPinned(atBottom); if (atBottom) setUnseen(0); };
  function send() { const t = text.trim(); if (!t) return; onSend(t); setText(""); setPinned(true); }

  const dayLabel = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });
  return (
    <div className="ct">
      <div className="ct-scroll" ref={box} onScroll={onScroll}>
        {messages.map((m, i) => {
          const p = messages[i - 1];
          const newDay = !p || p.time.toDateString() !== m.time.toDateString();
          const first = newDay || p.from !== m.from;
          return (
            <div key={m.id}>
              {newDay && <div className="ct-day"><span>{dayLabel(m.time)}</span></div>}
              <div className={"ct-msg " + (m.from === me ? "me" : "them") + (first ? " first" : "")}>
                {first && m.from !== me && <small className="ct-name">{m.from}</small>}
                <div className="ct-bubble">
                  {m.text}
                  <span className="ct-time">{m.time.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}{m.from === me && " ✓✓"}</span>
                  <span className="ct-react">{EMOJI.map((e) => <button key={e} onClick={() => onReact?.(m.id, e)} aria-label={"React " + e}>{e}</button>)}</span>
                </div>
                {m.reactions && Object.keys(m.reactions).length > 0 && <div className="ct-reactions">{Object.entries(m.reactions).map(([e, n]) => <span key={e}>{e} {n}</span>)}</div>}
              </div>
            </div>
          );
        })}
        {typing && <div className="ct-msg them"><div className="ct-bubble ct-typing" aria-label={typing + " is typing"}><i /><i /><i /></div></div>}
      </div>
      {unseen > 0 && <button className="ct-pill" onClick={() => { setPinned(true); setUnseen(0); box.current?.scrollTo({ top: box.current.scrollHeight, behavior: "smooth" }); }}>{unseen} new ↓</button>}
      <div className="ct-compose">
        <textarea className="ct-input" rows={1} value={text} placeholder="Write a message…" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} aria-label="Message" />
        <button className="ct-send" onClick={send} disabled={!text.trim()} aria-label="Send">➤</button>
      </div>
    </div>
  );
}
`,
    css: `.ct{position:relative;width:min(460px,100%);height:600px;background:var(--surface);border:1px solid var(--line);border-radius:22px;display:flex;flex-direction:column;overflow:hidden}.ct-scroll{flex:1;overflow-y:auto;padding:14px}.ct-day{text-align:center;margin:14px 0 8px}.ct-day span{font-size:12px;color:var(--mute);background:var(--bg);border-radius:99px;padding:3px 10px}.ct-msg{display:flex;flex-direction:column;margin-top:3px}.ct-msg.first{margin-top:12px}.ct-msg.me{align-items:flex-end}.ct-name{color:var(--mute);font-size:12px;margin:0 0 3px 10px}.ct-bubble{position:relative;max-width:78%;padding:9px 12px 18px;border-radius:18px;background:var(--bg);white-space:pre-wrap;word-wrap:break-word;font-size:15px}.me .ct-bubble{background:var(--a);color:var(--surface)}.ct-time{position:absolute;right:10px;bottom:3px;font-size:10px;opacity:.7}.ct-react{position:absolute;top:-30px;right:0;display:none;background:var(--surface);border:1px solid var(--line);border-radius:99px;padding:2px 4px;box-shadow:0 6px 14px -6px rgba(0,0,0,.3);z-index:2}.ct-bubble:hover .ct-react{display:flex}.ct-react button{border:0;background:none;cursor:pointer;font-size:16px;padding:2px 4px}.ct-reactions{display:flex;gap:4px;margin-top:-6px;z-index:1}.ct-reactions span{background:var(--surface);border:1px solid var(--line);border-radius:99px;padding:0 7px;font-size:12px}.ct-typing{display:flex;gap:4px;padding:13px 14px}.ct-typing i{width:7px;height:7px;border-radius:50%;background:var(--mute);animation:b 1.2s infinite}.ct-typing i:nth-child(2){animation-delay:.15s}.ct-typing i:nth-child(3){animation-delay:.3s}@keyframes b{30%{transform:translateY(-5px)}}.ct-pill{position:absolute;bottom:80px;left:50%;transform:translateX(-50%);border:0;background:var(--ink);color:var(--surface);border-radius:99px;padding:6px 14px;font-weight:700;cursor:pointer}.ct-compose{display:flex;gap:8px;padding:10px;border-top:1px solid var(--line)}.ct-input{flex:1;resize:none;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:18px;padding:10px 14px;font:inherit;max-height:120px}.ct-send{width:44px;border:0;border-radius:50%;background:var(--a);color:var(--surface);cursor:pointer;font-size:16px}.ct-send:disabled{opacity:.4}`,
    app: `import { useState } from "react";
import { ChatThread, type Msg } from "./ChatThread";

const d = (day: number, h: number, m: number) => new Date(2026, 5, day, h, m);
const start: Msg[] = [
  { id: "1", from: "Baraka", text: "Hi! Is the 2-bedroom in Kilimani still available?", time: d(14, 9, 12) },
  { id: "2", from: "You", text: "Yes it is 🙂 Viewing slots are open on Saturday.", time: d(14, 9, 20) },
  { id: "3", from: "Baraka", text: "Great. Is parking included?", time: d(15, 8, 2) },
  { id: "4", from: "Baraka", text: "And is water billed separately?", time: d(15, 8, 3), reactions: { "👍": 1 } },
];
const REPLIES = ["Perfect, thank you!", "Can I bring my partner to the viewing?", "Sounds good 👍"];
export default function App() {
  const [msgs, setMsgs] = useState(start);
  const [typing, setTyping] = useState<string | null>(null);
  function send(text: string) {
    setMsgs((m) => [...m, { id: String(Date.now()), from: "You", text, time: new Date(2026, 5, 15, 8, 10) }]);
    setTimeout(() => setTyping("Baraka"), 400);
    setTimeout(() => { setTyping(null); setMsgs((m) => [...m, { id: "r" + Date.now(), from: "Baraka", text: REPLIES[m.length % 3], time: new Date(2026, 5, 15, 8, 11) }]); }, 1700);
  }
  function react(id: string, e: string) { setMsgs((m) => m.map((x) => (x.id === id ? { ...x, reactions: { ...x.reactions, [e]: (x.reactions?.[e] ?? 0) + 1 } } : x))); }
  return <ChatThread me="You" messages={msgs} onSend={send} onReact={react} typing={typing} />;
}
`,
    checks: [{ do: "countMin", sel: ".ct-day", n: 2 }, { do: "fill", sel: ".ct-input", value: "Yes, one parking slot is included." }, { do: "press", key: "Enter" }, { do: "countMin", sel: ".ct-msg.me", n: 2 }, { do: "visible", sel: ".ct-typing" }, { do: "countMin", sel: ".ct-msg.them", n: 4 }],
  },
  {
    key: "pricing-calculator", file: "PricingCalculator", price: 13, tags: ["pricing calculator", "slider", "react"],
    tagline: "A React pricing calculator with usage sliders, add-ons, billing period and currency switch",
    about: "Let visitors work out their price: sliders for seats and storage with tiered unit pricing, add-on toggles, monthly or annual billing (with discount), and USD or KES display. The breakdown lists every line, and the plan logic lives in one typed config object.",
    features: ["Tiered pricing per seat", "Usage sliders with live totals", "Add-on toggles", "Monthly / annual with discount", "USD and KES with Intl number formatting"],
    props: "config: { seatTiers, storagePerGb, addOns, annualDiscount, kesRate }, onCheckout?: (quote) => void",
    tsx: `import { useMemo, useState } from "react";

export type PriceConfig = { seatTiers: { upTo: number; price: number }[]; storagePerGb: number; includedGb: number; addOns: { id: string; label: string; price: number }[]; annualDiscount: number; kesRate: number };
export type Quote = { seats: number; gb: number; addOns: string[]; annual: boolean; currency: "USD" | "KES"; monthly: number };

function seatCost(n: number, tiers: PriceConfig["seatTiers"]) {
  let left = n, prev = 0, total = 0;
  for (const t of tiers) { const inTier = Math.min(left, t.upTo - prev); if (inTier <= 0) break; total += inTier * t.price; left -= inTier; prev = t.upTo; }
  return total;
}

export function PricingCalculator({ config, onCheckout }: { config: PriceConfig; onCheckout?: (q: Quote) => void }) {
  const [seats, setSeats] = useState(10);
  const [gb, setGb] = useState(50);
  const [addOns, setAddOns] = useState<string[]>([]);
  const [annual, setAnnual] = useState(false);
  const [currency, setCurrency] = useState<"USD" | "KES">("USD");

  const lines = useMemo(() => {
    const l: [string, number][] = [["Seats (" + seats + ")", seatCost(seats, config.seatTiers)], ["Extra storage (" + Math.max(0, gb - config.includedGb) + " GB)", Math.max(0, gb - config.includedGb) * config.storagePerGb]];
    config.addOns.filter((a) => addOns.includes(a.id)).forEach((a) => l.push([a.label, a.price]));
    if (annual) l.push(["Annual discount (" + config.annualDiscount * 100 + "%)", -l.reduce((s, x) => s + x[1], 0) * config.annualDiscount]);
    return l;
  }, [seats, gb, addOns, annual, config]);
  const monthly = lines.reduce((s, x) => s + x[1], 0);
  const fx = currency === "KES" ? config.kesRate : 1;
  const money = (n: number) => new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: currency === "KES" ? 0 : 2 }).format(n * fx);

  return (
    <div className="pcalc">
      <div className="pc-controls">
        <div className="pc-switches">
          <div className="pc-seg">{[false, true].map((a) => <button key={String(a)} className={annual === a ? "on" : ""} onClick={() => setAnnual(a)}>{a ? "Annual −" + config.annualDiscount * 100 + "%" : "Monthly"}</button>)}</div>
          <div className="pc-seg">{(["USD", "KES"] as const).map((c) => <button key={c} className={currency === c ? "on" : ""} onClick={() => setCurrency(c)}>{c}</button>)}</div>
        </div>
        <label>Team members <b>{seats}</b><input className="pc-seats" type="range" min={1} max={200} value={seats} onChange={(e) => setSeats(Number(e.target.value))} /></label>
        <label>Storage <b>{gb} GB</b><input className="pc-gb" type="range" min={10} max={2000} step={10} value={gb} onChange={(e) => setGb(Number(e.target.value))} /></label>
        <fieldset><legend>Add-ons</legend>{config.addOns.map((a) => (
          <label key={a.id} className="pc-add"><input type="checkbox" checked={addOns.includes(a.id)} onChange={() => setAddOns((x) => (x.includes(a.id) ? x.filter((y) => y !== a.id) : [...x, a.id]))} />{a.label}<span>{money(a.price)}/mo</span></label>
        ))}</fieldset>
      </div>
      <aside className="pc-sum">
        <h3>Your plan</h3>
        <ul>{lines.map(([l, v]) => <li key={l}><span>{l}</span><span>{money(v)}</span></li>)}</ul>
        <p className="pc-total">{money(monthly)}<small> / month</small></p>
        {annual && <p className="pc-year">{money(monthly * 12)} billed yearly</p>}
        <button className="pc-go" onClick={() => onCheckout?.({ seats, gb, addOns, annual, currency, monthly })}>Continue</button>
      </aside>
    </div>
  );
}
`,
    css: `.pcalc{width:min(880px,100%);display:grid;grid-template-columns:1.4fr 1fr;gap:16px}.pc-controls,.pc-sum{background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:22px;display:grid;gap:18px;align-content:start}.pc-switches{display:flex;gap:10px;flex-wrap:wrap}.pc-seg{display:flex;background:var(--bg);border-radius:10px;padding:3px}.pc-seg button{border:0;background:none;color:var(--mute);padding:7px 12px;border-radius:8px;cursor:pointer;font-weight:700}.pc-seg .on{background:var(--surface);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.12)}.pc-controls label{display:grid;grid-template-columns:1fr auto;gap:8px;font-weight:600}.pc-controls input[type=range]{grid-column:1/-1;accent-color:var(--a)}fieldset{border:0;padding:0;display:grid;gap:8px}legend{font-weight:700;margin-bottom:6px}.pc-add{display:flex!important;align-items:center;gap:8px;font-weight:500!important}.pc-add span{margin-left:auto;color:var(--mute);font-size:14px}.pc-add input{accent-color:var(--a)}.pc-sum ul{list-style:none;padding:0;margin:0;display:grid;gap:8px;font-size:14px}.pc-sum li{display:flex;justify-content:space-between;color:var(--mute)}.pc-total{font-size:36px;font-weight:900;margin:0;letter-spacing:-.02em}.pc-total small{font-size:14px;color:var(--mute);font-weight:600}.pc-year{margin:-12px 0 0;color:var(--mute);font-size:14px}.pc-go{border:0;border-radius:12px;padding:13px;background:var(--a);color:var(--surface);font-weight:800;cursor:pointer}.pc-out{grid-column:1/-1;color:var(--a);font-weight:700;text-align:center}@media(max-width:760px){.pcalc{grid-template-columns:1fr}}`,
    app: `import { useState } from "react";
import { PricingCalculator, type PriceConfig } from "./PricingCalculator";

const config: PriceConfig = {
  seatTiers: [{ upTo: 10, price: 12 }, { upTo: 50, price: 9 }, { upTo: 100000, price: 6 }],
  storagePerGb: 0.05, includedGb: 50,
  addOns: [{ id: "sso", label: "Single sign-on", price: 40 }, { id: "audit", label: "Audit log", price: 25 }, { id: "support", label: "Priority support", price: 60 }],
  annualDiscount: 0.2, kesRate: 129,
};
export default function App() {
  const [out, setOut] = useState("");
  return <div style={{ display: "grid", gap: 12, justifyItems: "center" }}><PricingCalculator config={config} onCheckout={(q) => setOut("Quote saved: " + q.seats + " seats, " + q.currency)} /><p className="pc-out" id="out">{out}</p></div>;
}
`,
    checks: [{ do: "text", sel: ".pc-total", has: "$120.00" }, { do: "fill", sel: ".pc-seats", value: "20" }, { do: "text", sel: ".pc-total", has: "$210.00" }, { do: "click", sel: ".pc-add input" }, { do: "text", sel: ".pc-total", has: "$250.00" }, { do: "click", sel: ".pc-seg:nth-child(1) button:nth-child(2)" }, { do: "text", sel: ".pc-total", has: "$200.00" }, { do: "click", sel: ".pc-seg:nth-child(2) button:nth-child(2)" }, { do: "text", sel: ".pc-total", has: "KES" }, { do: "click", sel: ".pc-go" }, { do: "text", sel: "#out", has: "20 seats" }],
  },
  {
    key: "event-calendar", file: "EventCalendar", price: 18, tags: ["calendar", "events", "scheduler", "react"],
    tagline: "A React month calendar with colour-coded events, add/delete, category filters and agenda view",
    about: "A month grid that shows events as coloured chips, with a ‘+N more’ overflow, previous/next/today navigation, category filters, and an agenda list for the selected day. Click a day to add an event with a title, time and category; delete from the agenda.",
    features: ["Month grid with event chips and overflow", "Add events per day, delete from agenda", "Category colours and filters", "Today highlight and navigation", "Agenda side panel"],
    props: "events: { id, date: 'YYYY-MM-DD', time, title, category }[], onChange: (events) => void, today?: Date",
    tsx: `import { useState } from "react";

export type CalEvent = { id: string; date: string; time: string; title: string; category: "work" | "personal" | "travel" };
type Props = { events: CalEvent[]; onChange: (e: CalEvent[]) => void; today?: Date };
const iso = (d: Date) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const CATS = ["work", "personal", "travel"] as const;

export function EventCalendar({ events, onChange, today = new Date() }: Props) {
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(iso(today));
  const [cats, setCats] = useState<string[]>([...CATS]);
  const [draft, setDraft] = useState({ title: "", time: "09:00", category: "work" as CalEvent["category"] });

  const lead = (month.getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i - lead + 1));
  const visible = events.filter((e) => cats.includes(e.category));
  const on = (d: string) => visible.filter((e) => e.date === d).sort((a, b) => a.time.localeCompare(b.time));

  function add(e: React.FormEvent) {
    e.preventDefault(); if (!draft.title.trim()) return;
    onChange([...events, { id: String(Date.now()), date: selected, ...draft, title: draft.title.trim() }]);
    setDraft({ ...draft, title: "" });
  }
  return (
    <div className="ec">
      <div className="ec-main">
        <header className="ec-head">
          <h3>{month.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</h3>
          <div><button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Previous month">‹</button><button onClick={() => { setMonth(new Date(today.getFullYear(), today.getMonth(), 1)); setSelected(iso(today)); }}>Today</button><button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Next month">›</button></div>
        </header>
        <div className="ec-filters">{CATS.map((c) => <label key={c} className={"ec-f " + c}><input type="checkbox" checked={cats.includes(c)} onChange={() => setCats((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]))} />{c}</label>)}</div>
        <div className="ec-grid">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((w) => <span key={w} className="ec-wd">{w}</span>)}
          {cells.map((d) => {
            const k = iso(d); const list = on(k);
            return (
              <button key={k} className={"ec-day" + (d.getMonth() !== month.getMonth() ? " out" : "") + (k === iso(today) ? " today" : "") + (k === selected ? " sel" : "")} onClick={() => setSelected(k)} aria-label={d.toDateString() + ", " + list.length + " events"}>
                <span className="ec-n">{d.getDate()}</span>
                {list.slice(0, 2).map((e) => <span key={e.id} className={"ec-chip " + e.category}>{e.title}</span>)}
                {list.length > 2 && <span className="ec-more">+{list.length - 2} more</span>}
              </button>
            );
          })}
        </div>
      </div>
      <aside className="ec-agenda">
        <h4>{new Date(selected + "T00:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</h4>
        <ul>{on(selected).map((e) => <li key={e.id} className={e.category}><b>{e.time}</b><span>{e.title}</span><button onClick={() => onChange(events.filter((x) => x.id !== e.id))} aria-label={"Delete " + e.title}>✕</button></li>)}
          {!on(selected).length && <li className="ec-none">Nothing planned.</li>}</ul>
        <form className="ec-add" onSubmit={add}>
          <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="New event" aria-label="Event title" />
          <div><input type="time" value={draft.time} onChange={(e) => setDraft({ ...draft, time: e.target.value })} aria-label="Time" />
            <select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as CalEvent["category"] })} aria-label="Category">{CATS.map((c) => <option key={c}>{c}</option>)}</select></div>
          <button>Add event</button>
        </form>
      </aside>
    </div>
  );
}
`,
    css: `.ec{width:min(1040px,100%);display:grid;grid-template-columns:1fr 280px;gap:14px}.ec-main,.ec-agenda{background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:16px}.ec-head{display:flex;justify-content:space-between;align-items:center}.ec-head h3{margin:0}.ec-head button{border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:8px;padding:6px 11px;margin-left:4px;cursor:pointer}.ec-filters{display:flex;gap:10px;margin:10px 0;font-size:13px;text-transform:capitalize}.ec-f{display:flex;gap:5px;align-items:center}.ec-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}.ec-wd{font-size:11px;color:var(--mute);text-align:center;padding:4px}.ec-day{min-height:86px;border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:10px;padding:5px;display:flex;flex-direction:column;gap:2px;align-items:stretch;text-align:left;cursor:pointer;font:inherit;overflow:hidden}.ec-day.out{opacity:.4}.ec-day.today .ec-n{background:var(--a);color:var(--surface);border-radius:99px;padding:0 6px;align-self:flex-start}.ec-day.sel{border-color:var(--a);box-shadow:inset 0 0 0 1px var(--a)}.ec-n{font-size:12px;font-weight:700}.ec-chip{font-size:11px;border-radius:5px;padding:1px 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fff}.work,.ec-chip.work{--c:#2563eb}.personal,.ec-chip.personal{--c:#db2777}.travel,.ec-chip.travel{--c:#16a34a}.ec-chip{background:var(--c)}.ec-more{font-size:11px;color:var(--mute)}.ec-agenda h4{margin:4px 0 10px}.ec-agenda ul{list-style:none;padding:0;margin:0 0 14px;display:grid;gap:6px}.ec-agenda li{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center;font-size:14px;border-left:3px solid var(--c,var(--line));padding:6px 8px;background:var(--bg);border-radius:0 8px 8px 0}.ec-agenda li button{border:0;background:none;color:var(--mute);cursor:pointer}.ec-none{color:var(--mute);border:0!important;background:none!important}.ec-add{display:grid;gap:8px}.ec-add input,.ec-add select{border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:9px;padding:8px;font:inherit;font-size:14px}.ec-add div{display:grid;grid-template-columns:1fr 1fr;gap:6px}.ec-add>button{border:0;border-radius:9px;padding:10px;background:var(--a);color:var(--surface);font-weight:800;cursor:pointer}@media(max-width:820px){.ec{grid-template-columns:1fr}.ec-day{min-height:58px}.ec-chip{font-size:0;height:6px;padding:0}}`,
    app: `import { useState } from "react";
import { EventCalendar, type CalEvent } from "./EventCalendar";

const start: CalEvent[] = [
  { id: "1", date: "2026-07-03", time: "10:00", title: "Supplier call", category: "work" },
  { id: "2", date: "2026-07-07", time: "09:00", title: "Board meeting", category: "work" },
  { id: "3", date: "2026-07-07", time: "13:00", title: "Lunch with Leah", category: "personal" },
  { id: "4", date: "2026-07-07", time: "16:30", title: "Dentist", category: "personal" },
  { id: "5", date: "2026-07-14", time: "06:40", title: "Flight to Kisumu", category: "travel" },
  { id: "6", date: "2026-07-15", time: "11:00", title: "Kisumu store visit", category: "work" },
  { id: "7", date: "2026-07-22", time: "18:00", title: "Football", category: "personal" },
];
export default function App() {
  const [events, setEvents] = useState(start);
  return <EventCalendar events={events} onChange={setEvents} today={new Date(2026, 6, 7)} />;
}
`,
    checks: [{ do: "countMin", sel: ".ec-more", n: 1 }, { do: "countMin", sel: ".ec-agenda li:not(.ec-none)", n: 3 }, { do: "fill", sel: ".ec-add input[aria-label='Event title']", value: "Pay rent" }, { do: "click", sel: ".ec-add > button" }, { do: "countMin", sel: ".ec-agenda li:not(.ec-none)", n: 4 }, { do: "click", sel: ".ec-f.personal input" }, { do: "countMax", sel: ".ec-agenda li:not(.ec-none)", n: 2 }],
  },
  {
    key: "tag-input", file: "TagInput", price: 9, tags: ["tag input", "chips", "react"],
    tagline: "A React tag input with suggestions, paste-to-split, duplicate checks and a limit",
    about: "Type a tag and press Enter, Tab or comma to add it. Pasting ‘design, ux, research’ adds three tags at once. Duplicates are refused with a little shake, tags can be removed with ✕ or Backspace, suggestions appear as you type, and a counter shows how many are left.",
    features: ["Enter, Tab and comma add tags", "Paste a comma-separated list", "Duplicate and length checks with feedback", "Suggestions dropdown", "Maximum tag count with counter"],
    props: "value: string[], onChange: (tags) => void, suggestions?: string[], max?: number, maxLength?: number",
    tsx: `import { useState } from "react";

type Props = { value: string[]; onChange: (tags: string[]) => void; suggestions?: string[]; max?: number; maxLength?: number; placeholder?: string };

export function TagInput({ value, onChange, suggestions = [], max = 10, maxLength = 24, placeholder = "Add a tag…" }: Props) {
  const [text, setText] = useState("");
  const [shake, setShake] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const norm = (t: string) => t.trim().toLowerCase().replace(/\\s+/g, "-");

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
          onPaste={(e) => { const p = e.clipboardData.getData("text"); if (/[,\\n]/.test(p)) { e.preventDefault(); add(p.split(/[,\\n]/)); } }} aria-label="Tags" />
      </div>
      {matches.length > 0 && <ul className="ti-sug">{matches.map((s) => <li key={s}><button onMouseDown={(e) => { e.preventDefault(); add([s]); }}>#{s}</button></li>)}</ul>}
      <div className="ti-foot"><span className="ti-msg" role="status">{msg}</span><span>{value.length} / {max}</span></div>
    </div>
  );
}
`,
    css: `.ti{width:min(520px,100%);position:relative}.ti-box{display:flex;flex-wrap:wrap;gap:6px;border:1.5px solid var(--line);background:var(--surface);border-radius:14px;padding:8px}.ti-box:focus-within{border-color:var(--a)}.ti-tag{display:flex;align-items:center;gap:4px;background:var(--ink);color:var(--surface);border-radius:8px;padding:4px 4px 4px 10px;font-size:14px;font-weight:600;animation:in .2s}@keyframes in{from{transform:scale(.7)}}.ti-tag.shake{animation:sh .4s;background:#e5484d}@keyframes sh{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}.ti-tag button{border:0;background:none;color:inherit;opacity:.7;cursor:pointer}.ti-input{flex:1;min-width:120px;border:0;background:none;color:var(--ink);font:inherit;outline:none;padding:4px}.ti-sug{position:absolute;left:0;right:0;list-style:none;margin:6px 0 0;padding:6px;background:var(--surface);border:1px solid var(--line);border-radius:12px;box-shadow:0 14px 30px -14px rgba(0,0,0,.3);z-index:3}.ti-sug button{width:100%;text-align:left;border:0;background:none;color:var(--ink);padding:8px;border-radius:8px;cursor:pointer;font:inherit}.ti-sug button:hover{background:var(--bg)}.ti-foot{display:flex;justify-content:space-between;margin-top:6px;font-size:13px;color:var(--mute)}.ti-msg{color:#e5484d}`,
    app: `import { useState } from "react";
import { TagInput } from "./TagInput";

export default function App() {
  const [tags, setTags] = useState(["design", "nairobi"]);
  return (
    <div style={{ width: "min(520px,100%)" }}>
      <label style={{ fontWeight: 700, display: "block", marginBottom: 8 }}>Post tags</label>
      <TagInput value={tags} onChange={setTags} max={6} suggestions={["design", "development", "devops", "data", "research", "react", "remote", "nairobi", "startups"]} />
      <p id="out" style={{ color: "var(--mute)", marginTop: 14 }}>{tags.join(" · ")}</p>
    </div>
  );
}
`,
    checks: [{ do: "fill", sel: ".ti-input", value: "UX Writing" }, { do: "press", key: "Enter" }, { do: "text", sel: "#out", has: "ux-writing" }, { do: "fill", sel: ".ti-input", value: "design" }, { do: "press", key: "Enter" }, { do: "text", sel: ".ti-msg", has: "already" }, { do: "fill", sel: ".ti-input", value: "re" }, { do: "countMin", sel: ".ti-sug li", n: 2 }, { do: "fill", sel: ".ti-input", value: "a,b,c" }, { do: "text", sel: ".ti-foot", has: "6 / 6" }],
  },
  {
    key: "range-slider", file: "RangeSlider", price: 11, tags: ["range slider", "price filter", "react"],
    tagline: "A dual-thumb React range slider with a histogram, keyboard steps and synced inputs",
    about: "Two thumbs on one track for picking a range (prices, ages, dates). A histogram above the track shows how many items fall in each band and lights up inside the range. Thumbs can't cross, respect a minimum gap, move with arrow keys and Page Up/Down, and stay in sync with the number inputs.",
    features: ["Two thumbs with minimum gap", "Histogram that highlights the selection", "Pointer, touch and keyboard (arrows, Page Up/Down, Home/End)", "Synced number inputs", "Custom formatter for labels"],
    props: "min, max, step, value: [number, number], onChange: (range) => void, histogram?: number[], minGap?: number, format?: (n) => string",
    tsx: `import { useRef } from "react";

type Props = { min: number; max: number; step?: number; value: [number, number]; onChange: (v: [number, number]) => void; histogram?: number[]; minGap?: number; format?: (n: number) => string };

export function RangeSlider({ min, max, step = 1, value, onChange, histogram = [], minGap = step, format = String }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const pct = (v: number) => ((v - min) / (max - min)) * 100;
  const snap = (v: number) => Math.min(max, Math.max(min, Math.round((v - min) / step) * step + min));
  function set(i: 0 | 1, v: number) {
    const next: [number, number] = [...value] as [number, number];
    next[i] = i === 0 ? Math.min(snap(v), value[1] - minGap) : Math.max(snap(v), value[0] + minGap);
    onChange(next);
  }
  function drag(i: 0 | 1, e: React.PointerEvent) {
    const r = track.current!.getBoundingClientRect();
    const move = (ev: PointerEvent | React.PointerEvent) => set(i, min + ((ev.clientX - r.left) / r.width) * (max - min));
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  }
  function key(i: 0 | 1, e: React.KeyboardEvent) {
    const big = (max - min) / 10;
    const d: Record<string, number> = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: big, PageDown: -big };
    if (e.key in d) { e.preventDefault(); set(i, value[i] + d[e.key]); }
    if (e.key === "Home") { e.preventDefault(); set(i, min); }
    if (e.key === "End") { e.preventDefault(); set(i, max); }
  }
  const top = Math.max(1, ...histogram);
  return (
    <div className="rs">
      {histogram.length > 0 && <div className="rs-hist" aria-hidden="true">{histogram.map((h, i) => { const mid = min + ((i + 0.5) / histogram.length) * (max - min); return <i key={i} style={{ height: (h / top) * 100 + "%" }} className={mid >= value[0] && mid <= value[1] ? "in" : ""} />; })}</div>}
      <div className="rs-track" ref={track} onPointerDown={(e) => { const r = track.current!.getBoundingClientRect(); const v = min + ((e.clientX - r.left) / r.width) * (max - min); const i = Math.abs(v - value[0]) < Math.abs(v - value[1]) ? 0 : 1; set(i, v); drag(i, e); }}>
        <span className="rs-fill" style={{ left: pct(value[0]) + "%", width: pct(value[1]) - pct(value[0]) + "%" }} />
        {([0, 1] as const).map((i) => (
          <span key={i} className="rs-thumb" role="slider" tabIndex={0} aria-label={i ? "Maximum" : "Minimum"} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value[i]} aria-valuetext={format(value[i])}
            style={{ left: pct(value[i]) + "%" }} onPointerDown={(e) => { e.stopPropagation(); drag(i, e); }} onKeyDown={(e) => key(i, e)}><b>{format(value[i])}</b></span>
        ))}
      </div>
      <div className="rs-inputs">
        <label>Min<input type="number" value={value[0]} step={step} onChange={(e) => set(0, Number(e.target.value))} /></label>
        <label>Max<input type="number" value={value[1]} step={step} onChange={(e) => set(1, Number(e.target.value))} /></label>
      </div>
    </div>
  );
}
`,
    css: `.rs{width:min(520px,100%);background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:24px 24px 18px}.rs-hist{display:flex;align-items:flex-end;gap:2px;height:70px;margin-bottom:-2px}.rs-hist i{flex:1;background:var(--line);border-radius:3px 3px 0 0;transition:background .2s}.rs-hist i.in{background:color-mix(in srgb,var(--a) 55%,var(--line))}.rs-track{position:relative;height:6px;background:var(--line);border-radius:99px;margin:4px 0 46px;cursor:pointer;touch-action:none}.rs-fill{position:absolute;top:0;bottom:0;background:var(--a);border-radius:99px}.rs-thumb{position:absolute;top:50%;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;background:var(--surface);border:3px solid var(--a);box-shadow:0 2px 6px rgba(0,0,0,.2);cursor:grab;outline:none;touch-action:none}.rs-thumb:focus-visible{box-shadow:0 0 0 5px color-mix(in srgb,var(--a) 30%,transparent)}.rs-thumb b{position:absolute;top:30px;left:50%;transform:translateX(-50%);font-size:12px;white-space:nowrap;background:var(--ink);color:var(--surface);padding:2px 7px;border-radius:6px}.rs-inputs{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}.rs-inputs label{display:grid;gap:4px;font-size:12px;color:var(--mute);font-weight:700}.rs-inputs input{width:100%;min-width:0;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:9px;padding:8px;font:inherit}.rs-out{color:var(--mute);margin-top:12px;text-align:center}`,
    app: `import { useState } from "react";
import { RangeSlider } from "./RangeSlider";

const hist = [2, 5, 9, 14, 22, 30, 27, 21, 17, 13, 10, 8, 6, 5, 3, 2, 2, 1, 1, 1];
export default function App() {
  const [range, setRange] = useState<[number, number]>([2000, 9000]);
  const fmt = (n: number) => "KES " + n.toLocaleString("en");
  const count = hist.reduce((s, h, i) => { const mid = (i + 0.5) * 1000; return s + (mid >= range[0] && mid <= range[1] ? h : 0); }, 0);
  return (
    <div style={{ width: "min(520px,100%)" }}>
      <h3>Nightly price</h3>
      <RangeSlider min={0} max={20000} step={500} minGap={1000} value={range} onChange={setRange} histogram={hist} format={fmt} />
      <p className="rs-out" id="out">{count} stays between {fmt(range[0])} and {fmt(range[1])}</p>
    </div>
  );
}
`,
    checks: [{ do: "text", sel: "#out", has: "KES 2,000 and KES 9,000" }, { do: "click", sel: ".rs-thumb[aria-label='Maximum']" }, { do: "press", key: "ArrowRight" }, { do: "press", key: "ArrowRight" }, { do: "text", sel: "#out", has: "KES 10,000" }, { do: "fill", sel: ".rs-inputs label:first-child input", value: "9500" }, { do: "text", sel: "#out", has: "KES 9,000 and" }],
  },
  {
    key: "sortable-list", file: "SortableList", price: 13, tags: ["sortable", "drag to reorder", "react"],
    tagline: "A React sortable list with pointer drag, keyboard reordering and live announcements",
    about: "Reorder items by dragging the handle (mouse, touch or pen), or pick one up with Space and move it with the arrow keys. A placeholder shows where it will drop, items glide into place, and a live region announces each move for screen-reader users.",
    features: ["Pointer drag with smooth reflow", "Keyboard: Space to lift, arrows to move, Space to drop", "Live-region announcements", "Move up/down buttons", "Generic item type with render-prop"],
    props: "items: T[], getKey: (item) => string, onChange: (items) => void, render: (item, index) => ReactNode",
    tsx: `import { useRef, useState, type ReactNode } from "react";

type Props<T> = { items: T[]; getKey: (item: T) => string; onChange: (items: T[]) => void; render: (item: T, index: number) => ReactNode; label?: (item: T) => string };

function moveItem<T>(arr: T[], from: number, to: number) { const a = [...arr]; const [x] = a.splice(from, 1); a.splice(to, 0, x); return a; }

export function SortableList<T>({ items, getKey, onChange, render, label = (i) => String(i) }: Props<T>) {
  const [lifted, setLifted] = useState<number | null>(null);
  const [drag, setDrag] = useState<{ from: number; over: number; dy: number } | null>(null);
  const [say, setSay] = useState("");
  const list = useRef<HTMLOListElement>(null);
  const ROW = 64;

  function move(from: number, to: number) {
    if (to < 0 || to >= items.length || from === to) return;
    onChange(moveItem(items, from, to)); setSay(label(items[from]) + " moved to position " + (to + 1) + " of " + items.length);
  }
  function startDrag(i: number, e: React.PointerEvent) {
    e.preventDefault(); const y0 = e.clientY;
    setDrag({ from: i, over: i, dy: 0 });
    const onMove = (ev: PointerEvent) => { const dy = ev.clientY - y0; const over = Math.max(0, Math.min(items.length - 1, i + Math.round(dy / ROW))); setDrag({ from: i, over, dy }); };
    const onUp = (ev: PointerEvent) => { window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); const over = Math.max(0, Math.min(items.length - 1, i + Math.round((ev.clientY - y0) / ROW))); setDrag(null); move(i, over); };
    window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", onUp);
  }
  function offset(i: number) {
    if (!drag) return 0; if (i === drag.from) return drag.dy;
    if (drag.from < drag.over && i > drag.from && i <= drag.over) return -ROW;
    if (drag.from > drag.over && i < drag.from && i >= drag.over) return ROW;
    return 0;
  }
  return (
    <>
      <ol className="sl" ref={list} aria-describedby="sl-help">
        {items.map((it, i) => (
          <li key={getKey(it)} className={"sl-item" + (lifted === i ? " lifted" : "") + (drag?.from === i ? " dragging" : "")} style={{ transform: "translateY(" + offset(i) + "px)", height: ROW - 8 }}
            tabIndex={0} aria-grabbed={lifted === i}
            onKeyDown={(e) => {
              if (e.key === " ") { e.preventDefault(); setLifted(lifted === i ? null : i); setSay(lifted === i ? label(it) + " dropped" : label(it) + " lifted. Use arrow keys to move."); }
              if (lifted === i && (e.key === "ArrowUp" || e.key === "ArrowDown")) { e.preventDefault(); const to = i + (e.key === "ArrowUp" ? -1 : 1); if (to >= 0 && to < items.length) { move(i, to); setLifted(to); setTimeout(() => (list.current?.children[to] as HTMLElement)?.focus(), 0); } }
              if (e.key === "Escape") setLifted(null);
            }}>
            <span className="sl-handle" onPointerDown={(e) => startDrag(i, e)} aria-hidden="true">⋮⋮</span>
            <span className="sl-rank">{i + 1}</span>
            <div className="sl-body">{render(it, i)}</div>
            <span className="sl-btns"><button className="sl-up" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={"Move " + label(it) + " up"}>↑</button><button className="sl-down" onClick={() => move(i, i + 1)} disabled={i === items.length - 1} aria-label={"Move " + label(it) + " down"}>↓</button></span>
          </li>
        ))}
      </ol>
      <p id="sl-help" className="sl-help">Drag the handle, or focus a row and press Space, then the arrow keys.</p>
      <p className="sl-live" role="status" aria-live="assertive">{say}</p>
    </>
  );
}
`,
    css: `.sl{list-style:none;padding:0;margin:0;width:min(480px,100%);display:grid;gap:8px}.sl-item{display:flex;align-items:center;gap:12px;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:0 12px;transition:transform .2s,box-shadow .2s;outline:none;user-select:none}.sl-item.dragging{transition:none;z-index:2;box-shadow:0 16px 30px -12px rgba(0,0,0,.35);position:relative}.sl-item.lifted{box-shadow:0 0 0 2px var(--a)}.sl-item:focus-visible{box-shadow:0 0 0 2px var(--a)}.sl-handle{cursor:grab;color:var(--mute);letter-spacing:-3px;touch-action:none;padding:8px 4px}.sl-rank{width:26px;height:26px;border-radius:8px;background:var(--bg);display:grid;place-items:center;font-weight:800;font-size:13px}.sl-body{flex:1}.sl-body small{display:block;color:var(--mute);font-size:12px}.sl-btns button{border:1px solid var(--line);background:var(--bg);color:var(--ink);border-radius:7px;width:28px;height:28px;cursor:pointer;margin-left:3px}.sl-btns button:disabled{opacity:.3}.sl-help{color:var(--mute);font-size:13px;margin-top:12px}.sl-live{color:var(--a);font-weight:700;font-size:14px;min-height:1.2em}`,
    app: `import { useState } from "react";
import { SortableList } from "./SortableList";

type Task = { id: string; title: string; note: string };
const start: Task[] = [
  { id: "a", title: "Restock best-sellers", note: "Before the weekend rush" },
  { id: "b", title: "Reply to wholesale enquiry", note: "Kisumu supermarket chain" },
  { id: "c", title: "Update delivery prices", note: "New courier rates from Monday" },
  { id: "d", title: "Shoot product photos", note: "Twelve new items" },
  { id: "e", title: "Send April invoices", note: "Seven clients outstanding" },
];
export default function App() {
  const [items, setItems] = useState(start);
  return (
    <div>
      <h3>Priorities this week</h3>
      <SortableList items={items} getKey={(t) => t.id} onChange={setItems} label={(t) => t.title} render={(t) => <><b>{t.title}</b><small>{t.note}</small></>} />
    </div>
  );
}
`,
    checks: [{ do: "click", sel: ".sl-item:nth-child(3) .sl-up" }, { do: "text", sel: ".sl-item:nth-child(2) .sl-body", has: "Update delivery" }, { do: "text", sel: ".sl-live", has: "position 2" }, { do: "click", sel: ".sl-item:nth-child(1) .sl-body" }, { do: "press", key: " " }, { do: "press", key: "ArrowDown" }, { do: "text", sel: ".sl-item:nth-child(2) .sl-body", has: "Restock" }],
  },
  {
    key: "markdown-editor", file: "MarkdownEditor", price: 15, tags: ["markdown", "editor", "react"],
    tagline: "A React Markdown editor with toolbar, keyboard shortcuts, safe live preview and word count",
    about: "A split-pane writing component: Markdown on the left, a live preview on the right (or tabs on phones). The toolbar and Ctrl/⌘+B, I and K shortcuts wrap the selection. The preview uses a small built-in parser that escapes HTML first, so pasted scripts can't run.",
    features: ["Live preview with a safe, escaping parser", "Toolbar: bold, italic, heading, list, quote, code, link", "Ctrl/⌘ + B, I, K shortcuts", "Word count and reading time", "Split view on desktop, tabs on phones"],
    props: "value: string, onChange: (markdown) => void",
    tsx: `import { useRef, useState } from "react";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function inline(s: string) {
  return s.replace(/\\x60([^\\x60]+)\\x60/g, "<code>$1</code>").replace(/\\*\\*([^*]+)\\*\\*/g, "<strong>$1</strong>").replace(/\\*([^*]+)\\*/g, "<em>$1</em>")
    .replace(/\\[([^\\]]+)\\]\\((https?:[^)\\s]+)\\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
}
export function toHtml(md: string) {
  const out: string[] = []; let list: string | null = null;
  const close = () => { if (list) { out.push("</" + list + ">"); list = null; } };
  for (const raw of esc(md).split("\\n")) {
    const line = raw.trimEnd(); let m;
    if ((m = line.match(/^(#{1,3}) (.*)/))) { close(); out.push("<h" + m[1].length + ">" + inline(m[2]) + "</h" + m[1].length + ">"); }
    else if ((m = line.match(/^[-*] (.*)/))) { if (list !== "ul") { close(); out.push("<ul>"); list = "ul"; } out.push("<li>" + inline(m[1]) + "</li>"); }
    else if ((m = line.match(/^\\d+\\. (.*)/))) { if (list !== "ol") { close(); out.push("<ol>"); list = "ol"; } out.push("<li>" + inline(m[1]) + "</li>"); }
    else if ((m = line.match(/^&gt; (.*)/))) { close(); out.push("<blockquote>" + inline(m[1]) + "</blockquote>"); }
    else if (!line.trim()) close();
    else { close(); out.push("<p>" + inline(line) + "</p>"); }
  }
  close(); return out.join("\\n");
}

export function MarkdownEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const [tab, setTab] = useState<"write" | "preview">("write");
  function wrap(before: string, after = before, placeholder = "text") {
    const el = ta.current!; const s = el.selectionStart, e = el.selectionEnd; const sel = value.slice(s, e) || placeholder;
    const next = value.slice(0, s) + before + sel + after + value.slice(e); onChange(next);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + before.length, s + before.length + sel.length); });
  }
  function prefix(p: string) {
    const el = ta.current!; const s = value.lastIndexOf("\\n", el.selectionStart - 1) + 1;
    onChange(value.slice(0, s) + p + value.slice(s)); requestAnimationFrame(() => el.focus());
  }
  const words = value.trim() ? value.trim().split(/\\s+/).length : 0;
  const tools: [string, string, () => void][] = [["B", "Bold (Ctrl+B)", () => wrap("**")], ["I", "Italic (Ctrl+I)", () => wrap("*")], ["H", "Heading", () => prefix("## ")], ["•", "List", () => prefix("- ")], ["❝", "Quote", () => prefix("> ")], ["</>", "Code", () => wrap(String.fromCharCode(96))], ["🔗", "Link (Ctrl+K)", () => wrap("[", "](https://)", "link text")]];
  return (
    <div className={"md tab-" + tab}>
      <div className="md-bar">
        {tools.map(([l, t, f], i) => <button key={l} className={"md-tool md-t" + i} title={t} aria-label={t} onClick={f}>{l}</button>)}
        <span className="md-tabs"><button className={tab === "write" ? "on" : ""} onClick={() => setTab("write")}>Write</button><button className={tab === "preview" ? "on" : ""} onClick={() => setTab("preview")}>Preview</button></span>
      </div>
      <div className="md-panes">
        <textarea ref={ta} className="md-input" value={value} onChange={(e) => onChange(e.target.value)} aria-label="Markdown"
          onKeyDown={(e) => { if (!(e.ctrlKey || e.metaKey)) return; const k = e.key.toLowerCase(); if (k === "b") { e.preventDefault(); wrap("**"); } if (k === "i") { e.preventDefault(); wrap("*"); } if (k === "k") { e.preventDefault(); wrap("[", "](https://)", "link text"); } }} />
        <article className="md-preview" dangerouslySetInnerHTML={{ __html: toHtml(value) }} />
      </div>
      <footer className="md-foot">{words} words · {Math.max(1, Math.round(words / 200))} min read</footer>
    </div>
  );
}
`,
    css: `.md{width:min(1000px,100%);background:var(--surface);border:1px solid var(--line);border-radius:18px;overflow:hidden}.md-bar{display:flex;gap:4px;align-items:center;padding:8px;border-bottom:1px solid var(--line)}.md-tool{min-width:34px;height:32px;border:0;border-radius:8px;background:none;color:var(--ink);cursor:pointer;font-weight:800}.md-tool:hover{background:var(--bg)}.md-t1{font-style:italic}.md-tabs{margin-left:auto;display:none;background:var(--bg);border-radius:8px;padding:2px}.md-tabs button{border:0;background:none;color:var(--mute);padding:5px 10px;border-radius:6px;cursor:pointer;font-weight:700}.md-tabs .on{background:var(--surface);color:var(--ink)}.md-panes{display:grid;grid-template-columns:1fr 1fr;min-height:420px}.md-input{border:0;border-right:1px solid var(--line);resize:none;padding:18px;font:14px/1.7 ui-monospace,monospace;background:var(--bg);color:var(--ink);outline:none}.md-preview{padding:18px 22px;overflow:auto;line-height:1.65}.md-preview h1,.md-preview h2,.md-preview h3{margin:.4em 0 .3em}.md-preview blockquote{margin:0;border-left:3px solid var(--a);padding-left:12px;color:var(--mute)}.md-preview code{background:var(--bg);padding:1px 5px;border-radius:5px;font-size:.9em}.md-preview a{color:var(--a)}.md-foot{padding:8px 14px;border-top:1px solid var(--line);font-size:12px;color:var(--mute)}@media(max-width:720px){.md-tabs{display:flex}.md-panes{grid-template-columns:1fr}.tab-write .md-preview,.tab-preview .md-input{display:none}.md-input{border-right:0}}`,
    app: `import { useState } from "react";
import { MarkdownEditor } from "./MarkdownEditor";

const START = ["# Opening hours", "", "We're open **Monday to Saturday**, 8 am to 6 pm.", "", "## This week", "- New *seasonal* menu on Friday", "- Card and M-Pesa payments", "", "> Closed on public holidays.", "", "Questions? [Message us](https://example.com)."].join("\\n");
export default function App() {
  const [md, setMd] = useState(START);
  return <MarkdownEditor value={md} onChange={setMd} />;
}
`,
    checks: [{ do: "countMin", sel: ".md-preview h1", n: 1 }, { do: "countMin", sel: ".md-preview li", n: 2 }, { do: "fill", sel: ".md-input", value: "Hello <script>alert(1)</script> world" }, { do: "countMax", sel: ".md-preview script", n: 0 }, { do: "click", sel: ".md-t0" }, { do: "countMin", sel: ".md-preview strong", n: 1 }, { do: "text", sel: ".md-foot", has: "words" }],
  },
  {
    key: "bar-chart", file: "BarChart", price: 16, tags: ["chart", "svg", "data viz", "react"],
    tagline: "A responsive React SVG bar chart with grouped series, tooltips, legend toggles and a table view",
    about: "A dependency-free chart component: grouped bars for up to four series, a nice-number y-axis, hover and keyboard tooltips, a legend that toggles series on and off, animated bar growth, and a ‘View as table’ switch so the data is accessible. Resizes with its container.",
    features: ["Grouped bars for multiple series", "Nice-number axis and gridlines", "Tooltips on hover and focus", "Legend toggles series", "Accessible table view", "Responsive with ResizeObserver"],
    props: "labels: string[], series: { name, color, values: number[] }[], height?: number, format?: (n) => string",
    tsx: `import { useEffect, useRef, useState } from "react";

export type Series = { name: string; color: string; values: number[] };
type Props = { labels: string[]; series: Series[]; height?: number; format?: (n: number) => string; title?: string };

function niceMax(v: number) { const p = Math.pow(10, Math.floor(Math.log10(v || 1))); const f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }

export function BarChart({ labels, series, height = 300, format = (n) => n.toLocaleString("en"), title = "Chart" }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(640);
  const [hidden, setHidden] = useState<string[]>([]);
  const [tip, setTip] = useState<{ x: number; y: number; text: string } | null>(null);
  const [table, setTable] = useState(false);
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); if (box.current) ro.observe(box.current); return () => ro.disconnect(); }, []);

  const shown = series.filter((s) => !hidden.includes(s.name));
  const max = niceMax(Math.max(1, ...shown.flatMap((s) => s.values)));
  const pad = { l: 52, r: 12, t: 12, b: 28 };
  const iw = Math.max(100, w - pad.l - pad.r), ih = height - pad.t - pad.b;
  const band = iw / labels.length, bw = Math.max(4, (band * 0.72) / Math.max(1, shown.length));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);

  return (
    <figure className="bc" ref={box}>
      <figcaption className="bc-head"><b>{title}</b>
        <span className="bc-legend">{series.map((s) => <button key={s.name} className={hidden.includes(s.name) ? "off" : ""} onClick={() => setHidden((h) => (h.includes(s.name) ? h.filter((x) => x !== s.name) : [...h, s.name]))} aria-pressed={!hidden.includes(s.name)}><i style={{ background: s.color }} />{s.name}</button>)}</span>
        <button className="bc-toggle" onClick={() => setTable(!table)}>{table ? "View as chart" : "View as table"}</button>
      </figcaption>
      {table ? (
        <table className="bc-table"><thead><tr><th />{series.map((s) => <th key={s.name}>{s.name}</th>)}</tr></thead><tbody>{labels.map((l, i) => <tr key={l}><th>{l}</th>{series.map((s) => <td key={s.name}>{format(s.values[i])}</td>)}</tr>)}</tbody></table>
      ) : (
        <svg width="100%" height={height} role="img" aria-label={title + ": " + shown.map((s) => s.name).join(", ")}>
          <g transform={"translate(" + pad.l + "," + pad.t + ")"}>
            {ticks.map((t) => <g key={t} transform={"translate(0," + (ih - (t / max) * ih) + ")"}><line x2={iw} className="bc-grid" /><text x={-8} dy="0.32em" textAnchor="end" className="bc-axis">{format(t)}</text></g>)}
            {labels.map((l, i) => (
              <g key={l} transform={"translate(" + (i * band + band * 0.14) + ",0)"}>
                {shown.map((s, k) => { const h = (s.values[i] / max) * ih; return (
                  <rect key={s.name} className="bc-bar" x={k * bw} y={ih - h} width={bw - 2} height={h} rx={3} fill={s.color} tabIndex={0} style={{ animationDelay: i * 30 + "ms" }}
                    aria-label={l + ", " + s.name + ": " + format(s.values[i])}
                    onMouseEnter={() => setTip({ x: pad.l + i * band + band * 0.14 + k * bw + bw / 2, y: pad.t + ih - h, text: l + " · " + s.name + ": " + format(s.values[i]) })} onMouseLeave={() => setTip(null)}
                    onFocus={() => setTip({ x: pad.l + i * band + band * 0.14 + k * bw + bw / 2, y: pad.t + ih - h, text: l + " · " + s.name + ": " + format(s.values[i]) })} onBlur={() => setTip(null)} />
                ); })}
                <text x={band * 0.36} y={ih + 18} textAnchor="middle" className="bc-axis">{l}</text>
              </g>
            ))}
          </g>
        </svg>
      )}
      {tip && !table && <div className="bc-tip" style={{ left: tip.x, top: tip.y }}>{tip.text}</div>}
    </figure>
  );
}
`,
    css: `.bc{position:relative;width:min(900px,100%);margin:0;background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:16px}.bc-head{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:10px}.bc-legend{display:flex;gap:6px;margin-left:auto}.bc-legend button{display:flex;align-items:center;gap:6px;border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:99px;padding:4px 10px;font-size:13px;cursor:pointer}.bc-legend button.off{opacity:.4;text-decoration:line-through}.bc-legend i{width:10px;height:10px;border-radius:3px}.bc-toggle{border:0;background:none;color:var(--a);font-weight:700;cursor:pointer}.bc-grid{stroke:var(--line)}.bc-axis{fill:var(--mute);font-size:11px}.bc-bar{transform-box:fill-box;transform-origin:bottom;animation:grow .6s cubic-bezier(.2,.8,.2,1) both;outline:none;cursor:pointer}.bc-bar:hover,.bc-bar:focus{filter:brightness(1.12)}@keyframes grow{from{transform:scaleY(0)}}.bc-tip{position:absolute;transform:translate(-50%,calc(-100% - 8px));background:var(--ink);color:var(--surface);font-size:12px;font-weight:600;padding:5px 9px;border-radius:7px;pointer-events:none;white-space:nowrap}.bc-table{width:100%;border-collapse:collapse;font-size:14px}.bc-table th,.bc-table td{padding:8px;border-bottom:1px solid var(--line);text-align:right}.bc-table th:first-child{text-align:left}@media(prefers-reduced-motion:reduce){.bc-bar{animation:none}}`,
    app: `import { BarChart } from "./BarChart";

export default function App() {
  return (
    <BarChart title="Monthly revenue by channel (KES '000)" labels={["Jan", "Feb", "Mar", "Apr", "May", "Jun"]}
      series={[
        { name: "Shop", color: "var(--a)", values: [420, 380, 510, 560, 610, 690] },
        { name: "Online", color: "var(--b)", values: [180, 240, 260, 330, 410, 470] },
        { name: "Wholesale", color: "var(--c)", values: [90, 120, 110, 150, 140, 210] },
      ]} />
  );
}
`,
    checks: [{ do: "countMin", sel: ".bc-bar", n: 18 }, { do: "click", sel: ".bc-legend button:nth-child(3)" }, { do: "countMax", sel: ".bc-bar", n: 12 }, { do: "click", sel: ".bc-toggle" }, { do: "text", sel: ".bc-table", has: "690" }],
  },
];
