import { useState } from "react";

export type CalEvent = { id: string; date: string; time: string; title: string; category: "work" | "personal" | "travel" };
type Props = { events: CalEvent[]; onChange: (e: CalEvent[]) => void; today?: Date };
const iso = (d: Date) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const CATS = ["work", "personal", "travel"] as const;

export function EventCalendar({ events, onChange, today = new Date() }: Props) {
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(iso(today));
  const [cats, setCats] = useState<string[]>([...CATS]);
  const [draft, setDraft] = useState({ title: "", time: "09:00", category: "work" as CalEvent["category"] });

  const lead = (month.getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i - lead + 1));
  const visible = events.filter((e) => cats.includes(e.category));
  const on = (d: string) => visible.filter((e) => e.date === d).sort((a, b) => a.time.localeCompare(b.time));

  function add(e: React.FormEvent) {
    e.preventDefault(); if (!draft.title.trim()) return;
    onChange([...events, { id: String(Date.now()), date: selected, ...draft, title: draft.title.trim() }]);
    setDraft({ ...draft, title: "" });
  }
  return (
    <div className="ec">
      <div className="ec-main">
        <header className="ec-head">
          <h3>{month.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</h3>
          <div><button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Previous month">‹</button><button onClick={() => { setMonth(new Date(today.getFullYear(), today.getMonth(), 1)); setSelected(iso(today)); }}>Today</button><button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Next month">›</button></div>
        </header>
        <div className="ec-filters">{CATS.map((c) => <label key={c} className={"ec-f " + c}><input type="checkbox" checked={cats.includes(c)} onChange={() => setCats((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]))} />{c}</label>)}</div>
        <div className="ec-grid">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((w) => <span key={w} className="ec-wd">{w}</span>)}
          {cells.map((d) => {
            const k = iso(d); const list = on(k);
            return (
              <button key={k} className={"ec-day" + (d.getMonth() !== month.getMonth() ? " out" : "") + (k === iso(today) ? " today" : "") + (k === selected ? " sel" : "")} onClick={() => setSelected(k)} aria-label={d.toDateString() + ", " + list.length + " events"}>
                <span className="ec-n">{d.getDate()}</span>
                {list.slice(0, 2).map((e) => <span key={e.id} className={"ec-chip " + e.category}>{e.title}</span>)}
                {list.length > 2 && <span className="ec-more">+{list.length - 2} more</span>}
              </button>
            );
          })}
        </div>
      </div>
      <aside className="ec-agenda">
        <h4>{new Date(selected + "T00:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</h4>
        <ul>{on(selected).map((e) => <li key={e.id} className={e.category}><b>{e.time}</b><span>{e.title}</span><button onClick={() => onChange(events.filter((x) => x.id !== e.id))} aria-label={"Delete " + e.title}>✕</button></li>)}
          {!on(selected).length && <li className="ec-none">Nothing planned.</li>}</ul>
        <form className="ec-add" onSubmit={add}>
          <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="New event" aria-label="Event title" />
          <div><input type="time" value={draft.time} onChange={(e) => setDraft({ ...draft, time: e.target.value })} aria-label="Time" />
            <select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as CalEvent["category"] })} aria-label="Category">{CATS.map((c) => <option key={c}>{c}</option>)}</select></div>
          <button>Add event</button>
        </form>
      </aside>
    </div>
  );
}
