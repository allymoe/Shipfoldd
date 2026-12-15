import { useRef, useState } from "react";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function inline(s: string) {
  return s.replace(/\x60([^\x60]+)\x60/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
}
export function toHtml(md: string) {
  const out: string[] = []; let list: string | null = null;
  const close = () => { if (list) { out.push("</" + list + ">"); list = null; } };
  for (const raw of esc(md).split("\n")) {
    const line = raw.trimEnd(); let m;
    if ((m = line.match(/^(#{1,3}) (.*)/))) { close(); out.push("<h" + m[1].length + ">" + inline(m[2]) + "</h" + m[1].length + ">"); }
    else if ((m = line.match(/^[-*] (.*)/))) { if (list !== "ul") { close(); out.push("<ul>"); list = "ul"; } out.push("<li>" + inline(m[1]) + "</li>"); }
    else if ((m = line.match(/^\d+\. (.*)/))) { if (list !== "ol") { close(); out.push("<ol>"); list = "ol"; } out.push("<li>" + inline(m[1]) + "</li>"); }
    else if ((m = line.match(/^&gt; (.*)/))) { close(); out.push("<blockquote>" + inline(m[1]) + "</blockquote>"); }
    else if (!line.trim()) close();
    else { close(); out.push("<p>" + inline(line) + "</p>"); }
  }
  close(); return out.join("\n");
}

export function MarkdownEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const [tab, setTab] = useState<"write" | "preview">("write");
  function wrap(before: string, after = before, placeholder = "text") {
    const el = ta.current!; const s = el.selectionStart, e = el.selectionEnd; const sel = value.slice(s, e) || placeholder;
    const next = value.slice(0, s) + before + sel + after + value.slice(e); onChange(next);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + before.length, s + before.length + sel.length); });
  }
  function prefix(p: string) {
    const el = ta.current!; const s = value.lastIndexOf("\n", el.selectionStart - 1) + 1;
    onChange(value.slice(0, s) + p + value.slice(s)); requestAnimationFrame(() => el.focus());
  }
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;
  const tools: [string, string, () => void][] = [["B", "Bold (Ctrl+B)", () => wrap("**")], ["I", "Italic (Ctrl+I)", () => wrap("*")], ["H", "Heading", () => prefix("## ")], ["•", "List", () => prefix("- ")], ["❝", "Quote", () => prefix("> ")], ["</>", "Code", () => wrap(String.fromCharCode(96))], ["🔗", "Link (Ctrl+K)", () => wrap("[", "](https://)", "link text")]];
  return (
    <div className={"md tab-" + tab}>
      <div className="md-bar">
        {tools.map(([l, t, f], i) => <button key={l} className={"md-tool md-t" + i} title={t} aria-label={t} onClick={f}>{l}</button>)}
        <span className="md-tabs"><button className={tab === "write" ? "on" : ""} onClick={() => setTab("write")}>Write</button><button className={tab === "preview" ? "on" : ""} onClick={() => setTab("preview")}>Preview</button></span>
      </div>
      <div className="md-panes">
        <textarea ref={ta} className="md-input" value={value} onChange={(e) => onChange(e.target.value)} aria-label="Markdown"
          onKeyDown={(e) => { if (!(e.ctrlKey || e.metaKey)) return; const k = e.key.toLowerCase(); if (k === "b") { e.preventDefault(); wrap("**"); } if (k === "i") { e.preventDefault(); wrap("*"); } if (k === "k") { e.preventDefault(); wrap("[", "](https://)", "link text"); } }} />
        <article className="md-preview" dangerouslySetInnerHTML={{ __html: toHtml(value) }} />
      </div>
      <footer className="md-foot">{words} words · {Math.max(1, Math.round(words / 200))} min read</footer>
    </div>
  );
}
