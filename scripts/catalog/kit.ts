/**
 * Shared toolkit for the catalogue generator: deterministic randomness, original names,
 * data pools for realistic demo content, and visual themes.
 */
import fs from "node:fs";

export function rng(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  const next = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return {
    next,
    int: (min: number, max: number) => Math.floor(next() * (max - min + 1)) + min,
    pick: <T,>(arr: readonly T[]) => arr[Math.floor(next() * arr.length)],
    shuffle: <T,>(arr: readonly T[]) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  };
}
export type Rng = ReturnType<typeof rng>;

/* ── Original product names ───────────────────────────────────────────────
   Coined from syllables; checked against the reference store's names, the existing
   catalogue and each other, so every product name is unique and our own. */
const ONSETS = ["b", "br", "c", "cl", "d", "dr", "f", "fl", "g", "gl", "h", "j", "k", "kl", "l", "m", "n", "p", "pl", "qu", "r", "s", "sk", "st", "t", "tr", "v", "w", "z", "th", "sh"];
const VOWELS = ["a", "e", "i", "o", "u", "a", "e", "o", "ai", "ea"];
const CODAS = ["", "l", "n", "r", "s", "m", "nd", "rk", "lt", "st", "v", "d", "t", "ll"];
const ENDINGS = ["a", "o", "ix", "ara", "ello", "ina", "en", "on", "ly", "ora", "io", "ia", "et", "ova", "ane", "is", "ar", "ery", "eo", "ana", "ette", "ory", "ex"];
const banned = new Set<string>(JSON.parse(fs.readFileSync(new URL("./reference-names.json", import.meta.url), "utf8")));
for (const n of ["ledgerline", "pipewise", "orbit", "basketry", "launchpad", "pressable", "toggle", "quickdeck", "tiered", "bookly", "stockroom", "studio", "foundry", "signal", "shipfold"]) banned.add(n);
const used = new Set<string>();
const AWKWARD = /(.)\1\1|aa|ii|uu|qu[^aeio]|[^aeiou]{4}|xx|ww|uo|iu|ae$|pork|pest|fart|dead|dumb|kill|sex|nazi|shit|cum|ass|anal|rap|poo|porn|dick|tit|cock|butt|deanery|planet|monan|wank|piss|crap|slut|hell|damn|drug|gun|bomb|war/;

export function coinName(r: Rng): string {
  for (let tries = 0; tries < 500; tries++) {
    const body = r.pick(ONSETS) + r.pick(VOWELS) + r.pick(CODAS);
    const ending = r.pick(ENDINGS);
    if (/[aeiou]$/.test(body) && /^[aeiou]/.test(ending)) continue; // no vowel pile-ups at the joint
    const word = body + ending;
    if (/[aeiou]{3}/.test(word) || /[^aeiouy]{3}/.test(word.slice(1)) || /(ai|ea)[^aeiou]?$/.test(word) && word.length < 5) continue;
    if (word.length < 4 || word.length > 9 || AWKWARD.test(word)) continue;
    if (banned.has(word) || used.has(word) || [...banned].some((b) => b.length > 4 && (word.startsWith(b) || b.startsWith(word)))) continue;
    used.add(word);
    return word[0].toUpperCase() + word.slice(1);
  }
  throw new Error("could not coin a unique name");
}
export const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/* ── Data pools for demo content ─────────────────────────────────────── */
export const FIRST = ["Amina", "Wanjiru", "Otieno", "Kamau", "Achieng", "Mwangi", "Njeri", "Baraka", "Zawadi", "Kiprop", "Fatuma", "Omondi", "Leah", "Daniel", "Priya", "Arjun", "Sofia", "Mateo", "Hannah", "Lukas", "Chloe", "Noah", "Aisha", "Tunde", "Ngozi", "Kwame", "Yuki", "Mei", "Elif", "Omar", "Sara", "Jonas", "Grace", "Samuel", "Imani", "Halima", "Felix", "Ines", "Rafael", "Nadia"];
export const LAST = ["Mutua", "Odhiambo", "Wambui", "Kariuki", "Chebet", "Njoroge", "Hassan", "Okafor", "Mensah", "Patel", "Garcia", "Schmidt", "Muller", "Rossi", "Kim", "Tanaka", "Silva", "Novak", "Dubois", "Haddad", "Ali", "Banda", "Phiri", "Nkosi", "Owusu", "Kowalski", "Larsen", "Cohen", "Reyes", "Ibrahim"];
export const CO_A = ["Acacia", "Baobab", "Cedar", "Delta", "Ember", "Falcon", "Granite", "Harbor", "Indigo", "Jasper", "Kilima", "Lumo", "Maji", "Nyota", "Orchid", "Pioneer", "Quarry", "Rift", "Savanna", "Tembo", "Upland", "Vista", "Willow", "Zuri", "Northway", "Bluepeak", "Ironwood", "Sunbird", "Tidewell", "Greenline"];
export const CO_B = ["Labs", "Holdings", "Logistics", "Health", "Foods", "Studio", "Partners", "Ventures", "Systems", "Group", "Energy", "Capital", "Retail", "Works", "Media", "Farms", "Motors", "Analytics", "Supply", "Clinics"];
export const CITIES = ["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Eldoret", "Kampala", "Kigali", "Lagos", "Accra", "Johannesburg", "Cairo", "London", "Berlin", "Lisbon", "Austin", "Toronto", "Dubai", "Mumbai", "Singapore", "Sydney"];

export function gen(r: Rng, kind: string, arg = ""): string | number {
  const [a, b] = arg.split("-").map(Number);
  switch (kind) {
    case "person": return `${r.pick(FIRST)} ${r.pick(LAST)}`;
    case "company": return `${r.pick(CO_A)} ${r.pick(CO_B)}`;
    case "city": return r.pick(CITIES);
    case "money": return r.int(a || 50, b || 5000);
    case "int": return r.int(a || 1, b || 100);
    case "pct": return r.int(a || 5, b || 99);
    case "id": return `${arg || "ID"}-${r.int(1000, 9999)}`;
    case "date": { const d = new Date(Date.UTC(2026, 10, 1) + r.int(0, 44) * 864e5); return d.toISOString().slice(0, 10); }
    case "time": return `${String(r.int(7, 18)).padStart(2, "0")}:${r.pick(["00", "15", "30", "45"])}`;
    case "email": return `${r.pick(FIRST).toLowerCase()}@${r.pick(CO_A).toLowerCase()}.co`;
    case "dur": return `${r.int(a || 1, b || 60)} min`;
    case "rating": return (r.int(35, 50) / 10).toFixed(1);
    case "status": case "pick": { const opts = arg.split(";"); return r.pick(opts); }
    default: return arg || kind;
  }
}

/* ── Visual themes ──────────────────────────────────────────────────── */
export type Theme = { id: string; label: string; mode: "light" | "dark"; bg: string; surface: string; ink: string; mute: string; line: string; accent: string; accent2: string; accent3: string; font: string; radius: number };
const SANS = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const ROUND = 'ui-rounded, "SF Pro Rounded", "Nunito", system-ui, sans-serif';
const SERIF = 'Georgia, "Iowan Old Style", "Times New Roman", serif';
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
export const THEMES: Theme[] = [
  { id: "pine", label: "pine green on mist", mode: "light", bg: "#f3f6f4", surface: "#ffffff", ink: "#132219", mute: "#64746b", line: "#e1e8e3", accent: "#1e7a55", accent2: "#e2a33f", accent3: "#6c8cff", font: SANS, radius: 14 },
  { id: "indigo-night", label: "indigo on midnight", mode: "dark", bg: "#0c0e19", surface: "#151829", ink: "#e9ebfa", mute: "#8b90b2", line: "#252a45", accent: "#8b7cff", accent2: "#5eead4", accent3: "#f472b6", font: SANS, radius: 14 },
  { id: "coral", label: "coral and cream", mode: "light", bg: "#fbf6f1", surface: "#ffffff", ink: "#2b1c16", mute: "#86716a", line: "#f0e3da", accent: "#e8603c", accent2: "#2c8c8c", accent3: "#f2b33d", font: ROUND, radius: 18 },
  { id: "graphite", label: "graphite and lime", mode: "dark", bg: "#0f1110", surface: "#181b19", ink: "#eef2ee", mute: "#8e978f", line: "#262b28", accent: "#b6f25a", accent2: "#60a5fa", accent3: "#f59e0b", font: SANS, radius: 10 },
  { id: "ocean", label: "ocean blue", mode: "light", bg: "#f2f6fb", surface: "#ffffff", ink: "#0f1d33", mute: "#617089", line: "#e0e7f1", accent: "#2563eb", accent2: "#14b8a6", accent3: "#f97316", font: SANS, radius: 12 },
  { id: "plum", label: "plum and gold", mode: "dark", bg: "#160f1c", surface: "#21172a", ink: "#f4ecf8", mute: "#a593b3", line: "#33243f", accent: "#d8a7ff", accent2: "#f2c14e", accent3: "#6ee7b7", font: SERIF, radius: 16 },
  { id: "sand", label: "sand and terracotta", mode: "light", bg: "#f6f1e9", surface: "#fffdf9", ink: "#2d241a", mute: "#857867", line: "#e9dfd0", accent: "#b55a30", accent2: "#5b7f5b", accent3: "#3b6ea8", font: SERIF, radius: 8 },
  { id: "teal-dark", label: "deep teal", mode: "dark", bg: "#071415", surface: "#0e1f21", ink: "#e3f4f2", mute: "#82a3a0", line: "#18302f", accent: "#2dd4bf", accent2: "#fbbf24", accent3: "#a78bfa", font: SANS, radius: 12 },
  { id: "rose", label: "rose and slate", mode: "light", bg: "#fbf5f7", surface: "#ffffff", ink: "#26171d", mute: "#7d6870", line: "#f1e2e8", accent: "#db2777", accent2: "#0ea5e9", accent3: "#84cc16", font: ROUND, radius: 20 },
  { id: "mono", label: "monochrome with signal red", mode: "light", bg: "#f4f4f2", surface: "#ffffff", ink: "#111111", mute: "#6e6e6e", line: "#e4e4e0", accent: "#e5341c", accent2: "#111111", accent3: "#9a9a9a", font: MONO, radius: 4 },
  { id: "aurora", label: "aurora gradients", mode: "dark", bg: "#08101f", surface: "#101a2e", ink: "#e6f0ff", mute: "#8395b5", line: "#1d2a44", accent: "#38bdf8", accent2: "#c084fc", accent3: "#34d399", font: SANS, radius: 16 },
  { id: "saffron", label: "saffron and ink", mode: "light", bg: "#fdf8ee", surface: "#ffffff", ink: "#1c1a14", mute: "#7a7465", line: "#efe6d2", accent: "#e09b13", accent2: "#1f3a5f", accent3: "#c2410c", font: SANS, radius: 12 },
  { id: "forest-dark", label: "forest night", mode: "dark", bg: "#0b1410", surface: "#122019", ink: "#e5f2ea", mute: "#86a092", line: "#1d3026", accent: "#4ade80", accent2: "#facc15", accent3: "#38bdf8", font: ROUND, radius: 14 },
  { id: "lavender", label: "lavender haze", mode: "light", bg: "#f6f4fd", surface: "#ffffff", ink: "#1e1838", mute: "#726b93", line: "#e6e1f7", accent: "#6d4aff", accent2: "#ff8a5b", accent3: "#20c997", font: SANS, radius: 16 },
  { id: "copper-dark", label: "copper on charcoal", mode: "dark", bg: "#121011", surface: "#1c191a", ink: "#f3ece8", mute: "#a0918a", line: "#2c2627", accent: "#f08a4b", accent2: "#7dd3fc", accent3: "#a3e635", font: SERIF, radius: 10 },
  { id: "mint", label: "fresh mint", mode: "light", bg: "#f1faf6", surface: "#ffffff", ink: "#102a22", mute: "#5f7d73", line: "#dbefe6", accent: "#0f9d76", accent2: "#6366f1", accent3: "#f43f5e", font: ROUND, radius: 18 },
];

export const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
export const themeVars = (t: Theme) => `--bg:${t.bg};--surface:${t.surface};--ink:${t.ink};--mute:${t.mute};--line:${t.line};--a:${t.accent};--b:${t.accent2};--c:${t.accent3};--r:${t.radius}px;--font:${t.font}`;

/** Everything a product needs for the store + its downloadable files. */
export type GeneratedProduct = {
  slug: string; name: string; tagline: string; type: "template" | "component" | "app"; category: string;
  priceUsd: number; description: string; features: string[]; included: string[]; techStack: string[]; tags: string[];
  dependencies: number; documentation: string; installation: string;
  files: Record<string, string>; // demo + source files (paths relative to the product folder)
  demoFiles?: Record<string, string>; // if the demo differs from the source (React bundles)
  codeFiles: string[];
  /** Automated interaction checks run against the live demo before a product is marked complete. */
  checks: Check[];
  /** Optional actions run before the preview screenshots (e.g. open a dropdown so the thumbnail shows it). */
  shot?: Check[];
  batchGroup: string;
};
export type Check =
  | { do: "click"; sel: string } | { do: "fill"; sel: string; value: string } | { do: "press"; key: string }
  | { do: "countMin"; sel: string; n: number } | { do: "countMax"; sel: string; n: number }
  | { do: "visible"; sel: string } | { do: "text"; sel: string; has: string } | { do: "changed"; sel: string; after: Check[] };
