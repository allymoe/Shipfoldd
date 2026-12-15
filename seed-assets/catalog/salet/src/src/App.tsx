import { useState } from "react";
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
