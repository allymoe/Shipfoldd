import { useState } from "react";
import { createRoot } from "react-dom/client";
import { CommandMenu, type Command } from "./CommandMenu";
import "./styles.css";

function Demo() {
  const [open, setOpen] = useState(true);
  const [log, setLog] = useState<string[]>([]);
  const say = (s: string) => () => setLog((l) => [s, ...l].slice(0, 5));
  const commands: Command[] = [
    { id: "new", label: "Create new project", group: "Actions", hint: "N", run: say("Created a project") },
    { id: "invite", label: "Invite teammate", group: "Actions", hint: "I", keywords: ["add member", "share"], run: say("Invite sent") },
    { id: "theme", label: "Toggle dark mode", group: "Actions", hint: "T", run: () => document.documentElement.classList.toggle("dark") },
    { id: "dash", label: "Go to dashboard", group: "Navigation", hint: "G D", run: say("→ Dashboard") },
    { id: "bill", label: "Go to billing", group: "Navigation", hint: "G B", keywords: ["invoices", "payment"], run: say("→ Billing") },
    { id: "set", label: "Open settings", group: "Navigation", hint: ",", run: say("→ Settings") },
    { id: "docs", label: "Search documentation", group: "Help", run: say("Opened docs") },
    { id: "short", label: "Keyboard shortcuts", group: "Help", hint: "?", run: say("Shortcuts") },
  ];
  return (
    <main className="demo">
      <h1>Quickdeck</h1>
      <p>Press <kbd>⌘</kbd> <kbd>K</kbd> (or Ctrl K) — or <button onClick={() => setOpen(true)}>open it</button>.</p>
      <ul>{log.map((l, i) => <li key={i}>{l}</li>)}</ul>
      <CommandMenu commands={commands} open={open} onOpenChange={setOpen} />
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<Demo />);
