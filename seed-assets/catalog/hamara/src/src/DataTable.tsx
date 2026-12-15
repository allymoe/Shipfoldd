import { useMemo, useState, type ReactNode } from "react";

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
