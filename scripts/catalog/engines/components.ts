/**
 * Component products: 44 framework-free UI components, 26 animated UI pieces and 19 React + TypeScript components.
 * HTML products ship index.html/style.css/script.js; React products ship a Vite + TS project, and their
 * live demo is bundled here with esbuild so the preview runs exactly the source the buyer downloads.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildSync } from "esbuild";
import { coinName, esc, rng, slugOf, themeVars, THEMES, type GeneratedProduct, type Theme } from "../kit";
import { HTML_COMPONENTS, type Comp } from "./comp-html";
import { ANIM_COMPONENTS } from "./comp-anim";
import { REACT_COMPONENTS, type ReactComp } from "./comp-react";

const BASE = (t: Theme) => `:root{${themeVars(t)}}
*{box-sizing:border-box;margin:0}
body{font:16px/1.5 var(--font);background:var(--bg);color:var(--ink);min-height:100vh;display:grid;grid-template-columns:minmax(0,1fr);place-items:center;padding:48px 20px;-webkit-font-smoothing:antialiased}
body.dark{--bg:#0f1115;--surface:#181b22;--ink:#eceef3;--mute:#8d93a3;--line:#272b35}
button,input,select,textarea{font:inherit;color:inherit}
h1,h2,h3,h4{letter-spacing:-.02em;line-height:1.15}
:focus-visible{outline:2px solid var(--a);outline-offset:2px}
`;

const page = (title: string, t: Theme, body: string, css = "style.css", js = "script.js") => `<!doctype html>
<html lang="en" data-mode="${t.mode}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>${esc(title)}</title><link rel="stylesheet" href="${css}"></head>
<body>
${body}
<script src="${js}"></script>
</body>
</html>
`;

const HTML_INSTALL = `1. Unzip the download.
2. Open \`index.html\` in a browser to see the component working — or run \`npm install\` then \`npm run dev\` for live reload.
3. Copy the markup from \`index.html\`, the rules from \`style.css\` and the code from \`script.js\` into your project.
4. Change the colours, radius and font in the \`:root\` block at the top of \`style.css\`.`;
const REACT_INSTALL = (file: string) => `1. Unzip the download and run \`npm install\`.
2. Run \`npm run dev\` to open the demo (\`src/App.tsx\`).
3. Copy \`src/${file}.tsx\` and the rules in \`src/styles.css\` into your app (React 18 or 19, TypeScript optional).
4. Theme it through the CSS variables in the \`:root\` block of \`styles.css\`.`;

function nameFor(seed: string, used: Set<string>) {
  for (let k = 0; ; k++) {
    const n = coinName(rng(seed + (k ? "-" + k : "")));
    if (!used.has(n)) { used.add(n); return n; }
  }
}

function htmlProduct(c: Comp, used: Set<string>): GeneratedProduct {
  const r = rng("comp-" + c.key);
  const t = r.pick(THEMES);
  const name = nameFor("comp-" + c.key, used);
  const css = BASE(t) + c.css + "\n";
  const js = `const $ = (s) => document.querySelector(s);\n${c.js}\n`;
  const files = { "index.html": page(`${name} — ${c.tagline}`, t, c.html), "style.css": css, "script.js": js };
  const animated = c.cat === "animated-ui";
  return {
    slug: slugOf(name), name, category: c.cat, batchGroup: c.cat, type: "component", priceUsd: c.price * 100,
    tagline: c.tagline,
    description: `${c.about}

It's written in plain HTML, CSS and JavaScript — no framework, no build step and no external requests — so it drops into any site, from a static page to a React or Laravel app. The demo is styled in ${t.label}; every colour, the corner radius and the font come from CSS variables you can change in one place.${animated ? " Motion is kept short and purposeful, and is reduced or switched off where the visitor has asked for less motion." : ""}`,
    features: c.features, techStack: ["HTML", "CSS", "JavaScript"], tags: [...c.tags, animated ? "animation" : "ui component"], dependencies: 0,
    included: ["`index.html`, `style.css` and `script.js` — the complete component and demo", "README with setup and customisation notes", "`package.json` with a Vite dev server (optional)", "Licence for unlimited personal and client projects"],
    documentation: `## Files
- \`index.html\` — the component markup inside a small demo page
- \`style.css\` — theme variables in \`:root\`, then the component's styles
- \`script.js\` — the component's behaviour (\`$\` is a one-line \`querySelector\` helper)

## Customising
Change \`--a\` (accent), \`--bg\`, \`--surface\`, \`--ink\`, \`--mute\`, \`--line\`, \`--r\` (radius) and \`--font\` in \`style.css\`. Copy text and sample data live in \`index.html\` and at the top of \`script.js\`.

## Accessibility
Uses real buttons, inputs and labels, visible focus styles and ARIA attributes where the pattern needs them.

## Browser support
Current Chrome, Edge, Firefox and Safari, desktop and mobile.`,
    installation: HTML_INSTALL, files, codeFiles: ["index.html", "script.js", "style.css"], checks: c.checks, shot: c.shot,
  };
}

const NODE_MODULES = path.resolve("node_modules");
const PKG = (slug: string) => JSON.stringify({ name: slug, private: true, version: "1.0.0", type: "module", scripts: { dev: "vite", build: "tsc --noEmit && vite build", preview: "vite preview" }, dependencies: { react: "^19.0.0", "react-dom": "^19.0.0" }, devDependencies: { "@types/react": "^19.0.0", "@types/react-dom": "^19.0.0", "@vitejs/plugin-react": "^5.0.0", typescript: "^5.6.0", vite: "^7.0.0" } }, null, 2) + "\n";
const TSCONFIG = JSON.stringify({ compilerOptions: { target: "ES2022", lib: ["ES2022", "DOM", "DOM.Iterable"], module: "ESNext", moduleResolution: "bundler", jsx: "react-jsx", strict: true, noEmit: true, skipLibCheck: true, allowUmdGlobalAccess: true, isolatedModules: true }, include: ["src"] }, null, 2) + "\n";
const VITE = `import { defineConfig } from "vite";\nimport react from "@vitejs/plugin-react";\n\nexport default defineConfig({ plugins: [react()] });\n`;
const MAIN = `import { StrictMode } from "react";\nimport { createRoot } from "react-dom/client";\nimport App from "./App";\nimport "./styles.css";\n\ncreateRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);\n`;

function reactProduct(c: ReactComp, used: Set<string>): GeneratedProduct {
  const r = rng("react-" + c.key);
  const t = r.pick(THEMES);
  const name = nameFor("react-" + c.key, used);
  const slug = slugOf(name);
  const css = BASE(t) + "#root{display:grid;grid-template-columns:minmax(0,1fr);justify-items:center;width:100%}\n" + c.css + "\n";
  const src: Record<string, string> = { [`src/${c.file}.tsx`]: c.tsx, "src/App.tsx": c.app, "src/main.tsx": MAIN, "src/styles.css": css };
  const files = {
    ...src,
    "index.html": `<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>${esc(name)}</title></head>\n<body>\n<div id="root"></div>\n<script type="module" src="/src/main.tsx"></script>\n</body>\n</html>\n`,
    "src/vite-env.d.ts": '/// <reference types="vite/client" />\n', "package.json": PKG(slug), "tsconfig.json": TSCONFIG, "vite.config.ts": VITE,
  };
  // Bundle the exact source above into the live demo.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rc-"));
  for (const [rel, body] of Object.entries(src)) { fs.mkdirSync(path.dirname(path.join(tmp, rel)), { recursive: true }); fs.writeFileSync(path.join(tmp, rel), body); }
  const out = buildSync({ entryPoints: [path.join(tmp, "src/main.tsx")], bundle: true, minify: true, format: "iife", jsx: "automatic", target: "es2020", outdir: path.join(tmp, "out"), entryNames: "app", write: false, nodePaths: [NODE_MODULES], define: { "process.env.NODE_ENV": '"production"' }, logLevel: "silent" });
  const demoFiles: Record<string, string> = {};
  for (const f of out.outputFiles) demoFiles[path.basename(f.path)] = f.text;
  fs.rmSync(tmp, { recursive: true, force: true });
  demoFiles["index.html"] = `<!doctype html>\n<html lang="en" data-mode="${t.mode}">\n<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>${esc(name)} — ${esc(c.tagline)}</title><link rel="stylesheet" href="app.css"></head>\n<body>\n<div id="root"></div>\n<script src="app.js"></script>\n</body>\n</html>\n`;
  if (!demoFiles["app.js"] || !demoFiles["app.css"]) throw new Error(`bundle failed for ${c.key}`);

  return {
    slug, name, category: "react-components", batchGroup: "react-components", type: "component", priceUsd: c.price * 100,
    tagline: c.tagline,
    description: `${c.about}

\`${c.file}\` is a single typed React component file with no runtime dependencies beyond React itself. It's styled with plain CSS (theme colours, radius and font are CSS variables), so it works alongside Tailwind, CSS modules or any design system. The download is a ready-to-run Vite + TypeScript project with the demo shown here in \`src/App.tsx\`.`,
    features: c.features, techStack: ["React", "TypeScript", "CSS"], tags: [...c.tags, "typescript"], dependencies: 2,
    included: [`\`src/${c.file}.tsx\` — the typed component`, "`src/App.tsx` — the demo, as a usage example", "`src/styles.css` — theme variables and component styles", "Vite + TypeScript project files (`package.json`, `tsconfig.json`, `vite.config.ts`)", "README with props and setup", "Licence for unlimited personal and client projects"],
    documentation: `## Props
\`${c.props}\`

## Files
- \`src/${c.file}.tsx\` — the component
- \`src/App.tsx\` — a working example with sample data
- \`src/styles.css\` — theme variables in \`:root\`, then the component's styles
- \`src/main.tsx\`, \`index.html\`, \`vite.config.ts\`, \`tsconfig.json\` — the demo project

## Requirements
React 18 or 19. TypeScript is optional — delete the type annotations to use it from plain JSX.

## Accessibility
Keyboard support and ARIA roles follow the matching WAI-ARIA pattern for this kind of widget.`,
    installation: REACT_INSTALL(c.file), files, demoFiles, codeFiles: [`src/${c.file}.tsx`, "src/App.tsx", "src/styles.css"], checks: c.checks, shot: c.shot,
  };
}

export function buildComponents(): GeneratedProduct[] {
  if (HTML_COMPONENTS.length !== 44 || ANIM_COMPONENTS.length !== 26 || REACT_COMPONENTS.length !== 19) throw new Error(`component counts ${HTML_COMPONENTS.length}/${ANIM_COMPONENTS.length}/${REACT_COMPONENTS.length}`);
  const keys = new Set<string>();
  for (const c of [...HTML_COMPONENTS, ...ANIM_COMPONENTS, ...REACT_COMPONENTS]) { if (keys.has(c.key)) throw new Error(`duplicate key ${c.key}`); keys.add(c.key); }
  // Names already taken by the other engines are reserved by build.ts's duplicate check; this set keeps components unique among themselves.
  const used = new Set<string>(globalThis.__catalogNames ?? []);
  return [...HTML_COMPONENTS.map((c) => htmlProduct(c, used)), ...ANIM_COMPONENTS.map((c) => htmlProduct(c, used)), ...REACT_COMPONENTS.map((c) => reactProduct(c, used))];
}
declare global { var __catalogNames: string[] | undefined; }
