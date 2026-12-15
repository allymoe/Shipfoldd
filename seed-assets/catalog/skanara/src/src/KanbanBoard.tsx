import { useState } from "react";

export type KCard = { id: string; title: string; column: string; assignee: string; tag: string };
export type KColumn = { id: string; title: string; limit?: number };
type Props = { columns: KColumn[]; cards: KCard[]; onChange: (cards: KCard[]) => void };

export function KanbanBoard({ columns, cards, onChange }: Props) {
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [who, setWho] = useState("all");
  const [draft, setDraft] = useState<Record<string, string>>({});
  const people = [...new Set(cards.map((c) => c.assignee))];

  function move(id: string, column: string) { onChange(cards.map((c) => (c.id === id ? { ...c, column } : c))); }
  function shift(card: KCard, dir: -1 | 1) {
    const i = columns.findIndex((c) => c.id === card.column);
    const next = columns[i + dir]; if (next) move(card.id, next.id);
  }
  function add(col: string) {
    const title = (draft[col] ?? "").trim(); if (!title) return;
    onChange([...cards, { id: "c" + Date.now(), title, column: col, assignee: who === "all" ? people[0] ?? "Me" : who, tag: "New" }]);
    setDraft({ ...draft, [col]: "" });
  }

  return (
    <div className="kb">
      <div className="kb-filter">
        <span>Assignee:</span>
        {["all", ...people].map((p) => <button key={p} className={who === p ? "on" : ""} onClick={() => setWho(p)}>{p === "all" ? "Everyone" : p}</button>)}
      </div>
      <div className="kb-cols">
        {columns.map((col, ci) => {
          const list = cards.filter((c) => c.column === col.id);
          const shown = list.filter((c) => who === "all" || c.assignee === who);
          const overLimit = col.limit !== undefined && list.length > col.limit;
          return (
            <section key={col.id} className={"kb-col" + (over === col.id ? " over" : "")}
              onDragOver={(e) => { e.preventDefault(); setOver(col.id); }} onDragLeave={() => setOver(null)}
              onDrop={() => { if (drag) move(drag, col.id); setDrag(null); setOver(null); }}>
              <header><b>{col.title}</b><span className={"kb-count" + (overLimit ? " bad" : "")}>{list.length}{col.limit !== undefined ? " / " + col.limit : ""}</span></header>
              {shown.map((c) => (
                <article key={c.id} className={"kb-card" + (drag === c.id ? " dragging" : "")} draggable onDragStart={() => setDrag(c.id)} onDragEnd={() => setDrag(null)}>
                  <span className="kb-tag">{c.tag}</span>
                  <p>{c.title}</p>
                  <footer>
                    <i title={c.assignee}>{c.assignee.slice(0, 2).toUpperCase()}</i>
                    <span>
                      <button className="kb-left" disabled={ci === 0} onClick={() => shift(c, -1)} aria-label={"Move " + c.title + " left"}>←</button>
                      <button className="kb-right" disabled={ci === columns.length - 1} onClick={() => shift(c, 1)} aria-label={"Move " + c.title + " right"}>→</button>
                    </span>
                  </footer>
                </article>
              ))}
              <form className="kb-new" onSubmit={(e) => { e.preventDefault(); add(col.id); }}>
                <input value={draft[col.id] ?? ""} onChange={(e) => setDraft({ ...draft, [col.id]: e.target.value })} placeholder="+ Add a card" aria-label={"Add card to " + col.title} />
              </form>
            </section>
          );
        })}
      </div>
    </div>
  );
}
