import { useState } from "react";
import { KanbanBoard, type KCard, type KColumn } from "./KanbanBoard";

const columns: KColumn[] = [{ id: "todo", title: "To do" }, { id: "doing", title: "In progress", limit: 3 }, { id: "review", title: "Review" }, { id: "done", title: "Done" }];
const start: KCard[] = [
  { id: "1", title: "Write April newsletter", column: "todo", assignee: "Njeri", tag: "Marketing" },
  { id: "2", title: "Fix M-Pesa callback retries", column: "todo", assignee: "Otieno", tag: "Bug" },
  { id: "3", title: "Photograph new stock", column: "todo", assignee: "Amina", tag: "Content" },
  { id: "4", title: "Checkout redesign", column: "doing", assignee: "Amina", tag: "Design" },
  { id: "5", title: "Courier rate API", column: "doing", assignee: "Otieno", tag: "Feature" },
  { id: "6", title: "Price list for Mombasa", column: "doing", assignee: "Njeri", tag: "Ops" },
  { id: "7", title: "Refund policy page", column: "review", assignee: "Njeri", tag: "Content" },
  { id: "8", title: "Set up Paybill", column: "done", assignee: "Otieno", tag: "Ops" },
];
export default function App() {
  const [cards, setCards] = useState(start);
  return <KanbanBoard columns={columns} cards={cards} onChange={setCards} />;
}
