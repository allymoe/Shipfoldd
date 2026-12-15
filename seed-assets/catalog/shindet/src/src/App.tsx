import { useMemo, useRef, useState } from "react";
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
