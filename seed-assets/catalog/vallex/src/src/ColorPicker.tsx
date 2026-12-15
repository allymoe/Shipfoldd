import { useRef } from "react";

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
