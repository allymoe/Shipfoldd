import { useState } from "react";
import { SortableList } from "./SortableList";

type Task = { id: string; title: string; note: string };
const start: Task[] = [
  { id: "a", title: "Restock best-sellers", note: "Before the weekend rush" },
  { id: "b", title: "Reply to wholesale enquiry", note: "Kisumu supermarket chain" },
  { id: "c", title: "Update delivery prices", note: "New courier rates from Monday" },
  { id: "d", title: "Shoot product photos", note: "Twelve new items" },
  { id: "e", title: "Send April invoices", note: "Seven clients outstanding" },
];
export default function App() {
  const [items, setItems] = useState(start);
  return (
    <div>
      <h3>Priorities this week</h3>
      <SortableList items={items} getKey={(t) => t.id} onChange={setItems} label={(t) => t.title} render={(t) => <><b>{t.title}</b><small>{t.note}</small></>} />
    </div>
  );
}
