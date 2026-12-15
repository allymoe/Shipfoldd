import { useState } from "react";
import { EventCalendar, type CalEvent } from "./EventCalendar";

const start: CalEvent[] = [
  { id: "1", date: "2026-07-03", time: "10:00", title: "Supplier call", category: "work" },
  { id: "2", date: "2026-07-07", time: "09:00", title: "Board meeting", category: "work" },
  { id: "3", date: "2026-07-07", time: "13:00", title: "Lunch with Leah", category: "personal" },
  { id: "4", date: "2026-07-07", time: "16:30", title: "Dentist", category: "personal" },
  { id: "5", date: "2026-07-14", time: "06:40", title: "Flight to Kisumu", category: "travel" },
  { id: "6", date: "2026-07-15", time: "11:00", title: "Kisumu store visit", category: "work" },
  { id: "7", date: "2026-07-22", time: "18:00", title: "Football", category: "personal" },
];
export default function App() {
  const [events, setEvents] = useState(start);
  return <EventCalendar events={events} onChange={setEvents} today={new Date(2026, 6, 7)} />;
}
