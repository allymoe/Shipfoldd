import { useState } from "react";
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
