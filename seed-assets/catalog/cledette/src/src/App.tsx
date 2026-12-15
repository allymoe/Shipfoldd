import { useState } from "react";
import { CommandPalette, type Command } from "./CommandPalette";

export default function App() {
  const [log, setLog] = useState("Press ⌘K / Ctrl+K or click the box.");
  const say = (m: string) => () => setLog(m);
  const commands: Command[] = [
    { id: "new-invoice", label: "Create invoice", group: "Actions", shortcut: "N I", run: say("Created a new invoice") },
    { id: "new-customer", label: "Add customer", group: "Actions", shortcut: "N C", run: say("Opened the new customer form") },
    { id: "export", label: "Export report to CSV", group: "Actions", run: say("Exported report.csv") },
    { id: "dash", label: "Go to dashboard", group: "Navigation", shortcut: "G D", run: say("Went to Dashboard") },
    { id: "settings", label: "Go to settings", group: "Navigation", shortcut: "G S", run: say("Went to Settings") },
    { id: "billing", label: "Open billing", group: "Navigation", run: say("Opened Billing") },
    { id: "dark", label: "Toggle dark mode", group: "Preferences", shortcut: "⇧ D", run: () => { document.body.classList.toggle("dark"); setLog("Toggled dark mode"); } },
    { id: "lang", label: "Change language", group: "Preferences", run: say("Opened language settings") },
  ];
  return <div style={{ display: "grid", justifyItems: "center" }}><CommandPalette commands={commands} /><p className="log" id="log">{log}</p></div>;
}
