import { useEffect, useRef, useState } from "react";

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
