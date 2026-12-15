import { useState } from "react";
import { MultiSelect, type Option } from "./MultiSelect";

const options: Option[] = [
  ...["TypeScript", "Python", "Go", "Rust", "Kotlin", "Swift"].map((l) => ({ value: l.toLowerCase(), label: l, group: "Languages" })),
  ...["React", "Vue", "Svelte", "Django", "Laravel", "Rails"].map((l) => ({ value: l.toLowerCase(), label: l, group: "Frameworks" })),
  ...["PostgreSQL", "MySQL", "Redis", "MongoDB"].map((l) => ({ value: l.toLowerCase(), label: l, group: "Databases" })),
];
export default function App() {
  const [skills, setSkills] = useState<string[]>(["typescript"]);
  return (
    <div>
      <label style={{ fontWeight: 700, display: "block", marginBottom: 8 }}>Skills (up to 5)</label>
      <MultiSelect options={options} value={skills} onChange={setSkills} max={5} placeholder="Search skills…" />
      <p className="out" id="out">Selected: {skills.join(", ") || "none"}</p>
    </div>
  );
}
