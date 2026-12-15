import { useEffect, useLayoutEffect, useRef, useState } from "react";

export type Msg = { id: string; from: string; text: string; time: Date; reactions?: Record<string, number> };
type Props = { me: string; messages: Msg[]; onSend: (text: string) => void; onReact?: (id: string, emoji: string) => void; typing?: string | null };
const EMOJI = ["👍", "❤️", "😂", "🎉"];

export function ChatThread({ me, messages, onSend, onReact, typing }: Props) {
  const [text, setText] = useState("");
  const [pinned, setPinned] = useState(true);
  const [unseen, setUnseen] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const prev = useRef(messages.length);

  useLayoutEffect(() => {
    const added = messages.length - prev.current; prev.current = messages.length;
    if (pinned) box.current?.scrollTo({ top: box.current.scrollHeight }); else if (added > 0) setUnseen((u) => u + added);
  }, [messages, typing, pinned]);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }); }, []);
  const onScroll = () => { const el = box.current!; const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40; setPinned(atBottom); if (atBottom) setUnseen(0); };
  function send() { const t = text.trim(); if (!t) return; onSend(t); setText(""); setPinned(true); }

  const dayLabel = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });
  return (
    <div className="ct">
      <div className="ct-scroll" ref={box} onScroll={onScroll}>
        {messages.map((m, i) => {
          const p = messages[i - 1];
          const newDay = !p || p.time.toDateString() !== m.time.toDateString();
          const first = newDay || p.from !== m.from;
          return (
            <div key={m.id}>
              {newDay && <div className="ct-day"><span>{dayLabel(m.time)}</span></div>}
              <div className={"ct-msg " + (m.from === me ? "me" : "them") + (first ? " first" : "")}>
                {first && m.from !== me && <small className="ct-name">{m.from}</small>}
                <div className="ct-bubble">
                  {m.text}
                  <span className="ct-time">{m.time.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}{m.from === me && " ✓✓"}</span>
                  <span className="ct-react">{EMOJI.map((e) => <button key={e} onClick={() => onReact?.(m.id, e)} aria-label={"React " + e}>{e}</button>)}</span>
                </div>
                {m.reactions && Object.keys(m.reactions).length > 0 && <div className="ct-reactions">{Object.entries(m.reactions).map(([e, n]) => <span key={e}>{e} {n}</span>)}</div>}
              </div>
            </div>
          );
        })}
        {typing && <div className="ct-msg them"><div className="ct-bubble ct-typing" aria-label={typing + " is typing"}><i /><i /><i /></div></div>}
      </div>
      {unseen > 0 && <button className="ct-pill" onClick={() => { setPinned(true); setUnseen(0); box.current?.scrollTo({ top: box.current.scrollHeight, behavior: "smooth" }); }}>{unseen} new ↓</button>}
      <div className="ct-compose">
        <textarea className="ct-input" rows={1} value={text} placeholder="Write a message…" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} aria-label="Message" />
        <button className="ct-send" onClick={send} disabled={!text.trim()} aria-label="Send">➤</button>
      </div>
    </div>
  );
}
