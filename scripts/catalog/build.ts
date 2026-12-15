/**
 * Generates the full catalogue: every product gets real demo files, a downloadable source
 * folder, and store metadata. Output: seed-assets/catalog/<slug>/ + seed-assets/catalog/manifest.json
 *
 *   npx tsx scripts/catalog/build.ts
 */
import fs from "node:fs";
import path from "node:path";
import { coinName, rng, slugOf, type GeneratedProduct } from "./kit";
import { buildDashboard, type DashSpec, type Col } from "./engines/dashboard";
import { buildOthers } from "./engines/others";
import { buildComponents } from "./engines/components";

const OUT = path.resolve("seed-assets/catalog");
const STATIC_INSTALL = `1. Unzip the download and open the folder in your editor.
2. Open \`index.html\` in a browser — or run \`npm install\` then \`npm run dev\` for a live-reloading preview.
3. Change the colours in the \`:root\` block at the top of \`style.css\`.
4. Replace the sample data in \`script.js\` with your own (or a \`fetch()\` to your API).`;

export const STATIC_DOCS = (extra = "") => `## Files
- \`index.html\` — markup
- \`style.css\` — all styles; colours and radius are CSS variables at the top
- \`script.js\` — behaviour and sample data

## Browser support
Current Chrome, Edge, Firefox and Safari (desktop and mobile).
${extra}`;

function splitTop(s: string, sep: string) {
  const out: string[] = []; let depth = 0, cur = "";
  for (const ch of s) {
    if (ch === "(") depth++; if (ch === ")") depth--;
    if (ch === sep && depth === 0) { out.push(cur); cur = ""; } else cur += ch;
  }
  out.push(cur); return out;
}
function parseCols(s: string): Col[] {
  return splitTop(s, ";").map((c) => {
    const m = c.match(/^([^=]+)=(\w+)(?:\(([^)]*)\))?$/);
    if (!m) throw new Error(`bad column ${c}`);
    return [m[1], m[2], m[3]];
  });
}

const lc = (t: string) => t.split(" ").map((w) => (/^[A-Z0-9&().:-]{2,}$/.test(w) || /^[A-Z][a-z]+[A-Z]/.test(w) ? w : w.toLowerCase())).join(" ");
function dashboards(): GeneratedProduct[] {
  const lines = fs.readFileSync(path.resolve("scripts/catalog/specs-dashboards.txt"), "utf8").split("\n").filter((l) => l.trim() && !l.startsWith("#"));
  return lines.map((line, i) => {
    const [category, subject, audience, nav, kpis, chart, table, panel, currency] = splitTop(line, "|");
    const [chartTitle, series] = chart.split(":");
    const tIdx = table.indexOf(":");
    const [pKind, pTitle, pItems] = panel.split(":");
    const spec: DashSpec = {
      category, subject, audience, currency: (currency as DashSpec["currency"]) || "$",
      nav: nav.split(","),
      kpis: kpis.split(";").map((k) => { const [l, kind, base] = k.split(":"); return [l, kind as "m", Number(base)]; }),
      chart: { title: chartTitle, series: series.split(",") },
      table: { title: table.slice(0, tIdx), cols: parseCols(table.slice(tIdx + 1)) },
      panel: { kind: pKind as DashSpec["panel"]["kind"], title: pTitle, items: pItems.split(",") },
    };
    const r = rng(`dash-${i}-${subject}`);
    const name = coinName(r);
    const slug = slugOf(name);
    const d = buildDashboard(slug, spec, r);
    const isApp = category === "business-apps";
    const price = isApp ? r.pick([39, 45, 49, 55, 59]) : r.pick([29, 35, 39, 45, 49]);
    const kpiList = spec.kpis.map((k) => lc(k[0]));
    const subjectLc = /^[A-Z]{2}/.test(spec.subject) ? spec.subject : spec.subject.charAt(0).toLowerCase() + spec.subject.slice(1);
    const an = (w: string) => (/^[aeiou]/i.test(w) && !/^(uni|use|eu)/i.test(w) ? "an" : "a");
    const aud = audience.toLowerCase().replace(/\b(team|office|desk|team lead)$/, "$1s").replace(/^(sre|it|hr|fp&a|cfo)\b/, (m) => m.toUpperCase()).replace(/\bcsms\b/i, "CSMs").replace(/\bceos?\b/i, (m) => m.toUpperCase());
    return {
      slug, name, category, type: isApp ? "app" : "template", priceUsd: price * 100,
      tagline: `${an(subjectLc)[0].toUpperCase()}${an(subjectLc).slice(1)} ${subjectLc} dashboard for ${aud}, with ${lc(spec.panel.title)} and a live ${lc(spec.table.title)} table`,
      description: `${name} is ${an(subjectLc)} ${subjectLc} dashboard for ${aud}. It puts ${kpiList.slice(0, -1).join(", ")} and ${kpiList.at(-1)} at the top, charts ${lc(spec.chart.title)} over 7, 30 or 90 days, and shows ${lc(spec.panel.title)} as ${d.panelWord}.

Below that, the ${lc(spec.table.title)} table can be searched and sorted by any column, with coloured status badges. It's one HTML page with its own CSS and JavaScript — no framework and no build step — styled in ${d.theme.label} (${d.theme.mode} by default) with a built-in light/dark switch.

The demo runs on sample data held in \`script.js\`; swap it for a call to your own API.`,
      features: d.features,
      included: ["`index.html`, `style.css` and `script.js` — the complete source", "README with setup and how to connect real data", "`package.json` with a Vite dev server (optional)", "Licence for unlimited personal and client projects"],
      techStack: ["HTML", "CSS", "JavaScript", "SVG"],
      tags: [...new Set([...subject.toLowerCase().split(" "), ...audience.toLowerCase().split(" "), "dashboard", category.replace("-dashboards", "")])].filter((t) => t.length > 2),
      dependencies: 0,
      documentation: STATIC_DOCS(`
## Connecting your data
All demo data is the \`D\` object at the top of \`script.js\`: \`kpis\`, \`chart\`, \`table.rows\` and \`panel.items\`. Load it from your backend and call \`kpis()\`, \`chart()\`, \`panel()\` and \`table()\` again.

## Currency
Change \`D.currency\` (currently "${spec.currency}") to format money values.`),
      installation: STATIC_INSTALL,
      files: d.files,
      codeFiles: ["index.html", "script.js", "style.css"],
      batchGroup: `${category}`,
      checks: [
        { do: "countMin", sel: ".kpi", n: 4 }, { do: "countMin", sel: "#tbl tbody tr", n: 12 }, { do: "countMin", sel: "#chart *", n: 5 },
        { do: "fill", sel: "#q", value: d.firstCell }, { do: "countMax", sel: "#tbl tbody tr", n: 11 }, { do: "fill", sel: "#q", value: "" },
        { do: "click", sel: "#tbl th" }, { do: "changed", sel: "#chart", after: [{ do: "click", sel: ".range button[data-r='7']" }] },
        { do: "changed", sel: "html", after: [{ do: "click", sel: "#mode" }] },
        ...(spec.panel.kind === "kanban" ? [{ do: "countMin", sel: ".kc", n: 4 } as const] : [{ do: "countMin", sel: "#panel *", n: 3 } as const]),
      ],
    } satisfies GeneratedProduct;
  });
}

const first: GeneratedProduct[] = [...dashboards(), ...buildOthers()];
globalThis.__catalogNames = first.map((p) => p.name);
const all: GeneratedProduct[] = [...first, ...buildComponents()];
const slugs = new Set<string>(); const names = new Set<string>();
for (const p of all) {
  if (slugs.has(p.slug) || names.has(p.name)) throw new Error(`duplicate ${p.slug}`);
  slugs.add(p.slug); names.add(p.name);
}
for (const p of all) {
  const dir = path.join(OUT, p.slug);
  fs.rmSync(path.join(dir, "src"), { recursive: true, force: true });
  fs.rmSync(path.join(dir, "demo"), { recursive: true, force: true });
  for (const [rel, content] of Object.entries(p.files)) { fs.mkdirSync(path.dirname(path.join(dir, "src", rel)), { recursive: true }); fs.writeFileSync(path.join(dir, "src", rel), content); }
  for (const [rel, content] of Object.entries(p.demoFiles ?? p.files)) { fs.mkdirSync(path.dirname(path.join(dir, "demo", rel)), { recursive: true }); fs.writeFileSync(path.join(dir, "demo", rel), content); }
}
const manifest = all.map(({ files, demoFiles, ...meta }) => meta);
fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify(manifest, null, 1));
const byCat: Record<string, number> = {};
for (const p of all) byCat[p.category] = (byCat[p.category] ?? 0) + 1;
console.log(`generated ${all.length} products`, byCat);
