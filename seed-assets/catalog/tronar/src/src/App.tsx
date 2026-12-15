import { useState } from "react";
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
