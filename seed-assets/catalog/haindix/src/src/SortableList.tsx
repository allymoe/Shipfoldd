import { useRef, useState, type ReactNode } from "react";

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
