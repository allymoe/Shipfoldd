import { useState } from "react";
import { NotificationCenter, type Note } from "./NotificationCenter";

const now = new Date(2026, 4, 20, 10, 0);
const at = (min: number) => new Date(now.getTime() - min * 60000);
const start: Note[] = [
  { id: "1", title: "Achieng mentioned you", body: "@you can you check the Q2 numbers?", time: at(4), read: false, kind: "mention" },
  { id: "2", title: "Payment received", body: "KES 12,400 from Tembo Retail via M-Pesa", time: at(38), read: false, kind: "payment" },
  { id: "3", title: "Backup completed", body: "Your nightly backup finished in 2 min.", time: at(180), read: true, kind: "system" },
  { id: "4", title: "Kamau mentioned you", body: "@you the courier invoice is attached", time: at(1500), read: false, kind: "mention" },
  { id: "5", title: "Payment received", body: "KES 3,250 from Zuri Clinics", time: at(2900), read: true, kind: "payment" },
];
export default function App() {
  const [items, setItems] = useState(start);
  return <div style={{ minHeight: 520, display: "grid", justifyItems: "center", alignContent: "start", paddingTop: 20 }}><NotificationCenter items={items} onChange={setItems} now={now} /></div>;
}
