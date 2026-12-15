import { useRef } from "react";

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
