import { useState } from "react";
import { ChatThread, type Msg } from "./ChatThread";

const d = (day: number, h: number, m: number) => new Date(2026, 5, day, h, m);
const start: Msg[] = [
  { id: "1", from: "Baraka", text: "Hi! Is the 2-bedroom in Kilimani still available?", time: d(14, 9, 12) },
  { id: "2", from: "You", text: "Yes it is 🙂 Viewing slots are open on Saturday.", time: d(14, 9, 20) },
  { id: "3", from: "Baraka", text: "Great. Is parking included?", time: d(15, 8, 2) },
  { id: "4", from: "Baraka", text: "And is water billed separately?", time: d(15, 8, 3), reactions: { "👍": 1 } },
];
const REPLIES = ["Perfect, thank you!", "Can I bring my partner to the viewing?", "Sounds good 👍"];
export default function App() {
  const [msgs, setMsgs] = useState(start);
  const [typing, setTyping] = useState<string | null>(null);
  function send(text: string) {
    setMsgs((m) => [...m, { id: String(Date.now()), from: "You", text, time: new Date(2026, 5, 15, 8, 10) }]);
    setTimeout(() => setTyping("Baraka"), 400);
    setTimeout(() => { setTyping(null); setMsgs((m) => [...m, { id: "r" + Date.now(), from: "Baraka", text: REPLIES[m.length % 3], time: new Date(2026, 5, 15, 8, 11) }]); }, 1700);
  }
  function react(id: string, e: string) { setMsgs((m) => m.map((x) => (x.id === id ? { ...x, reactions: { ...x.reactions, [e]: (x.reactions?.[e] ?? 0) + 1 } } : x))); }
  return <ChatThread me="You" messages={msgs} onSend={send} onReact={react} typing={typing} />;
}
