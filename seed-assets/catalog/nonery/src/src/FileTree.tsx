import { useEffect, useRef, useState } from "react";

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
