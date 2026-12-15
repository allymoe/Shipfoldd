import { useState } from "react";
import { TagInput } from "./TagInput";

export default function App() {
  const [tags, setTags] = useState(["design", "nairobi"]);
  return (
    <div style={{ width: "min(520px,100%)" }}>
      <label style={{ fontWeight: 700, display: "block", marginBottom: 8 }}>Post tags</label>
      <TagInput value={tags} onChange={setTags} max={6} suggestions={["design", "development", "devops", "data", "research", "react", "remote", "nairobi", "startups"]} />
      <p id="out" style={{ color: "var(--mute)", marginTop: 14 }}>{tags.join(" · ")}</p>
    </div>
  );
}
