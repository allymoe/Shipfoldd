/**
 * Engines for landing pages, multi-section websites, shop templates, mobile app screens and SaaS kits.
 * Each spec line in specs-others.txt becomes one complete, working product.
 */
import fs from "node:fs";
import path from "node:path";
import { coinName, esc, gen, rng, slugOf, themeVars, THEMES, type Check, type GeneratedProduct, type Rng, type Theme } from "../kit";

const STATIC_INSTALL = `1. Unzip the download and open the folder in your editor.
2. Open \`index.html\` in a browser — or run \`npm install\` then \`npm run dev\` for a live-reloading preview.
3. Change the colours in the \`:root\` block at the top of \`style.css\`.
4. Edit the text in \`index.html\` and the sample data at the top of \`script.js\`.`;
const DOCS = (extra: string) => `## Files
- \`index.html\` — markup and content
- \`style.css\` — styles; colours, radius and font are CSS variables in \`:root\`
- \`script.js\` — interactions and sample data

## Browser support
Current Chrome, Edge, Firefox and Safari, desktop and mobile.

${extra}`;
const INCLUDED = ["`index.html`, `style.css` and `script.js` — the complete source", "README with setup and customisation notes", "`package.json` with a Vite dev server (optional)", "Licence for unlimited personal and client projects"];

const page = (title: string, theme: Theme, body: string) => `<!doctype html>
<html lang="en" data-mode="${theme.mode}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>${esc(title)}</title><link rel="stylesheet" href="style.css"></head>
<body>
${body}
<script src="script.js"></script>
</body>
</html>
`;
const BASE_CSS = (t: Theme) => `:root{${themeVars(t)}}
*{box-sizing:border-box;margin:0}html{scroll-behavior:smooth}body{font:16px/1.6 var(--font);background:var(--bg);color:var(--ink);-webkit-font-smoothing:antialiased}
a{color:inherit}img,svg{display:block;max-width:100%}button,input,select,textarea{font:inherit;color:inherit}
.wrap{max-width:1120px;margin:0 auto;padding:0 24px}.btn{display:inline-flex;align-items:center;gap:8px;border:0;border-radius:calc(var(--r) - 2px);padding:12px 20px;font-weight:700;cursor:pointer;background:var(--a);color:var(--surface);text-decoration:none;transition:transform .15s,filter .15s}
.btn:hover{transform:translateY(-1px);filter:brightness(1.05)}.btn.ghost{background:transparent;color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--line)}
.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:22px}
input,select,textarea{width:100%;background:var(--surface);border:1.5px solid var(--line);border-radius:calc(var(--r) - 4px);padding:11px 13px}input:focus,select:focus,textarea:focus{outline:none;border-color:var(--a)}
label{display:grid;gap:6px;font-size:14px;font-weight:600}.muted{color:var(--mute)}h1,h2,h3{line-height:1.15;letter-spacing:-.02em}
section{padding:72px 0}.eyebrow{color:var(--a);font-weight:700;font-size:14px;margin-bottom:8px}
.reveal{opacity:0;transform:translateY(16px);transition:opacity .6s,transform .6s}.reveal.in{opacity:1;transform:none}
.msg{font-size:14px;margin-top:8px;min-height:1.2em}.msg.ok{color:var(--a)}.msg.err{color:#d64545}
.nav{position:sticky;top:0;z-index:10;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.nav .wrap{display:flex;align-items:center;gap:28px;height:68px}.nav .logo{font-weight:800;font-size:20px;text-decoration:none}.nav .links{display:flex;gap:22px;margin-left:auto}.nav .links a{text-decoration:none;color:var(--mute);font-weight:600;font-size:15px}.nav .links a:hover{color:var(--ink)}
.menu-btn{display:none;margin-left:auto;background:none;border:1.5px solid var(--line);border-radius:10px;width:42px;height:40px;cursor:pointer}
@media (max-width:760px){.nav .links{display:none;position:absolute;top:68px;left:0;right:0;flex-direction:column;background:var(--surface);padding:18px 24px;border-bottom:1px solid var(--line)}.nav .links.open{display:flex}.menu-btn{display:block}.nav .cta{display:none}section{padding:52px 0}}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}.reveal{opacity:1;transform:none}}
`;
const BASE_JS = `const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const menuBtn=$(".menu-btn");if(menuBtn)menuBtn.onclick=()=>$(".nav .links").classList.toggle("open");
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.12});$$(".reveal").forEach(el=>io.observe(el));
function formMsg(form,ok,text){const m=form.querySelector(".msg");m.className="msg "+(ok?"ok":"err");m.textContent=text}
`;
const spl = (s: string, sep = ";") => s.split(sep).map((x) => x.trim()).filter(Boolean);
const kv = (s: string) => spl(s).map((x) => { const i = x.indexOf("="); return { t: x.slice(0, i), d: x.slice(i + 1) }; });
const navHtml = (brand: string, links: string[], cta: string) => `<header class="nav"><div class="wrap"><a class="logo" href="#">${esc(brand)}</a><nav class="links">${links.map((l) => `<a href="#${slugOf(l)}">${esc(l)}</a>`).join("")}</nav><a class="btn cta" href="#contact">${esc(cta)}</a><button class="menu-btn" aria-label="Open menu">☰</button></div></header>`;
const icon = (i: number) => ["M4 12l5 5L20 6", "M12 3v18M3 12h18", "M4 6h16M4 12h10M4 18h16", "M12 2l3 7h7l-5.5 4 2 7L12 16l-6.5 4 2-7L2 9h7z", "M3 12a9 9 0 1018 0 9 9 0 00-18 0M12 7v5l3 3", "M5 12h14M13 6l6 6-6 6"][i % 6];
const svgIcon = (i: number) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${icon(i)}"/></svg>`;
const GLYPHS: Record<string, string> = {
  cup: "M4 8h13v5a6 6 0 01-6 6H10a6 6 0 01-6-6zM17 10h2a2 2 0 010 4h-2M8 3v2M12 3v2", shoe: "M3 15l2-7 4 2 3 3h6a3 3 0 013 3v1H3zM3 18h18",
  plant: "M12 21v-8M12 13c0-4 3-7 7-7 0 4-3 7-7 7zM12 15c0-3-2-5-6-5 0 3 2 5 6 5zM7 21h10", book: "M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19V5M8 7h7",
  bottle: "M10 3h4v4l2 3v10a1 1 0 01-1 1H9a1 1 0 01-1-1V10l2-3zM8 13h8", chair: "M7 3h10v9H7zM5 12h14v3H5zM7 15v6M17 15v6",
  bike: "M5.5 14a3.5 3.5 0 110 7 3.5 3.5 0 010-7zM18.5 14a3.5 3.5 0 110 7 3.5 3.5 0 010-7zM5.5 17.5L9 9h6l3.5 8.5M9 9l3 8.5M14 6h3", teapot: "M5 10h11v5a5 5 0 01-5 5h-1a5 5 0 01-5-5zM16 12l4-2v4l-4 2M9 7h3M10.5 5v2",
  phone: "M7 2h10a1 1 0 011 1v18a1 1 0 01-1 1H7a1 1 0 01-1-1V3a1 1 0 011-1zM11 18h2", ring: "M12 21a7 7 0 100-14 7 7 0 000 14zM9 7l3-4 3 4",
  blocks: "M3 13h8v8H3zM13 13h8v8h-8zM8 3h8v8H8z", paw: "M12 20c-3 0-6-2-6-5s3-4 6-4 6 1 6 4-3 5-6 5zM6 7.5a1.5 1.5 0 110 3 1.5 1.5 0 010-3zM10 3.5a1.5 1.5 0 110 3 1.5 1.5 0 010-3zM14 3.5a1.5 1.5 0 110 3 1.5 1.5 0 010-3zM18 7.5a1.5 1.5 0 110 3 1.5 1.5 0 010-3z",
  pen: "M4 20l4-1 11-11-3-3L5 16zM14 6l3 3", tent: "M2 20L12 4l10 16zM12 4v16M9 20l3-6 3 6", disc: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 14a2 2 0 100-4 2 2 0 000 4z",
  candle: "M8 10h8v11H8zM12 10V7M12 7c-1.5-1-1.5-3 0-4 1.5 1 1.5 3 0 4z", shirt: "M8 3l-5 4 3 3 2-2v13h8V8l2 2 3-3-5-4a4 4 0 01-8 0z",
  jar: "M7 7h10v12a2 2 0 01-2 2H9a2 2 0 01-2-2zM8 3h8v4H8zM7 12h10", frame: "M3 4h18v16H3zM6 16l4-5 3 3 2-2 3 4", mug: "M5 6h10v14H5zM15 9h3v6h-3M5 10h10",
  bed: "M3 18V8M3 13h18v5M21 18v-5M7 13V10h5v3", car: "M3 15l2-6h14l2 6v4H3zM7 19v2M17 19v2M6.5 15h.01M17.5 15h.01", mountain: "M2 20l7-12 4 6 3-4 6 10z",
  camera: "M3 7h4l2-3h6l2 3h4v13H3zM12 17a4 4 0 100-8 4 4 0 000 8z",
};
const glyph = (k: string, size = 64) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="rgba(255,255,255,.92)" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${GLYPHS[k] ?? GLYPHS.frame}"/></svg>`;
const SHOP_GLYPH: [RegExp, string][] = [[/coffee/, "cup"], [/sneaker/, "shoe"], [/plant/, "plant"], [/book/, "book"], [/skin/, "bottle"], [/furniture/, "chair"], [/bicycle/, "bike"], [/tea/, "teapot"], [/phone/, "phone"], [/jewel/, "ring"], [/toy/, "blocks"], [/pet/, "paw"], [/stationery/, "pen"], [/outdoor/, "tent"], [/vinyl/, "disc"], [/candle/, "candle"], [/fabric/, "shirt"], [/spice/, "jar"], [/art/, "frame"], [/brew/, "mug"]];
const tile = (r: Rng, label: string) => { const h = r.int(0, 360); return `background:linear-gradient(${r.int(0, 180)}deg,hsl(${h} 70% 70%),hsl(${(h + 40) % 360} 65% 55%))`; };

/* ═════════════════ LANDING PAGES ═════════════════ */
function landing(f: string[], r: Rng, name: string): Omit<GeneratedProduct, "slug" | "name" | "category" | "batchGroup"> {
  const [, brand, sells, headline, sub, feats, mock, audience] = f;
  const t = r.pick(THEMES); const split = r.next() > 0.45;
  const features = spl(feats);
  const base = r.pick([9, 12, 15, 19, 24]);
  const plans = [["Starter", 0], ["Pro", base], ["Team", base * 3]] as const;
  const mocks: Record<string, string> = {
    chat: `<div class="mock chat"><p class="in">Hi! Can I change my order before it ships?</p><p class="out" id="typing"><span></span><span></span><span></span></p></div>`,
    chart: `<div class="mock"><div class="mh"><b>This month</b><span class="up">▲ 18%</span></div><div class="bars">${Array.from({ length: 12 }, (_, i) => `<i style="--h:${30 + ((i * 37) % 60)}%;animation-delay:${i * 60}ms"></i>`).join("")}</div></div>`,
    phone: `<div class="mock phone"><div class="pscreen"><b>${esc(brand)}</b>${features.slice(0, 3).map((x, i) => `<div class="prow"><span class="dot" style="background:var(--${"abc"[i]})"></span>${esc(x)}</div>`).join("")}<div class="pbtn">Get started</div></div></div>`,
    code: `<div class="mock code"><pre id="code"></pre></div>`,
    cards: `<div class="mock stack">${features.slice(0, 3).map((x, i) => `<div class="sc" style="--i:${i}"><span>${svgIcon(i)}</span><b>${esc(x)}</b><small>${["Saved 4 h this week", "Live in 2 minutes", "Used by 3,400 teams"][i]}</small></div>`).join("")}</div>`,
    calendar: `<div class="mock"><div class="mh"><b>Pick a time</b><span class="muted">This week</span></div><div class="cal">${["Mon", "Tue", "Wed", "Thu", "Fri"].map((d, i) => `<button class="day${i === 1 ? " on" : ""}">${d}<b>${16 + i}</b></button>`).join("")}</div><div class="slots">${["09:00", "10:30", "13:00", "15:30"].map((s, i) => `<button class="slot${i === 2 ? " on" : ""}">${s}</button>`).join("")}</div></div>`,
    map: `<div class="mock"><svg viewBox="0 0 320 200" class="map"><path d="M20 170 C 80 120, 120 160, 160 100 S 260 40, 300 30" fill="none" stroke="var(--line)" stroke-width="10" stroke-linecap="round"/><path id="route" d="M20 170 C 80 120, 120 160, 160 100 S 260 40, 300 30" fill="none" stroke="var(--a)" stroke-width="5" stroke-linecap="round" stroke-dasharray="6 10"/><circle r="9" fill="var(--b)" stroke="var(--surface)" stroke-width="3"><animateMotion dur="5s" repeatCount="indefinite" path="M20 170 C 80 120, 120 160, 160 100 S 260 40, 300 30"/></circle><circle cx="300" cy="30" r="7" fill="var(--a)"/></svg><div class="mh"><b>Arriving in 12 min</b><span class="muted">3.4 km</span></div></div>`,
    player: `<div class="mock player"><div class="art"></div><b>${esc(features[0])}</b><span class="muted">${esc(brand)}</span><div class="prog"><i id="prog"></i></div><button class="play" id="play" aria-label="Play">▶</button></div>`,
  };
  const quotes = [
    `We switched in a week. ${features[0]} alone saves our team hours.`,
    `Finally ${sells} that people actually enjoy using.`,
    `${features[2] ?? features[1]} made the decision easy for us.`,
  ];
  const faqs = [
    [`Is there a free plan?`, `Yes — the Starter plan is free forever, with no card needed.`],
    [`Can I cancel anytime?`, `Yes. Plans are month to month, or yearly with a discount.`],
    [`Do you support teams?`, `The Team plan adds shared workspaces, roles and priority support.`],
    [`How do I get started?`, `Create an account, follow the three-step setup and you're live in minutes.`],
  ];
  const body = `${navHtml(brand, ["Features", "How it works", "Pricing", "FAQ"], "Start free")}
<main>
<section class="hero ${split ? "split" : "center"}"><div class="wrap hero-in">
  <div class="copy"><p class="eyebrow">For ${esc(audience)}</p><h1>${esc(headline)}</h1><p class="lead">${esc(sub)}</p>
  <div class="ctas"><a class="btn" href="#pricing">Start free</a><a class="btn ghost" href="#how-it-works">See how it works</a></div></div>
  ${mocks[mock] ?? mocks.cards}
</div></section>
<div class="logos wrap">${Array.from({ length: 5 }, () => `<span>${esc(String(gen(r, "company")).split(" ")[0])}</span>`).join("")}</div>
<section id="features"><div class="wrap"><p class="eyebrow">Features</p><h2>Everything ${esc(sells)} should do</h2>
<div class="grid4">${features.map((x, i) => `<article class="card reveal"><span class="ic">${svgIcon(i)}</span><h3>${esc(x)}</h3><p class="muted">${esc(featureBlurb(x, sells))}</p></article>`).join("")}</div></div></section>
<section id="how-it-works" class="alt"><div class="wrap"><p class="eyebrow">How it works</p><h2>Up and running in three steps</h2>
<ol class="steps">${["Create your account", "Set it up your way", "Invite your team and go"].map((x, i) => `<li class="reveal"><span>${i + 1}</span><h3>${x}</h3><p class="muted">${["Sign up with your e-mail — no card required.", `Import what you have and switch on ${features[1]?.toLowerCase() ?? "the essentials"}.`, "Share access and start seeing results the same day."][i]}</p></li>`).join("")}</ol></div></section>
<section id="pricing"><div class="wrap"><p class="eyebrow">Pricing</p><h2>Simple, honest pricing</h2>
<div class="toggle" role="radiogroup" aria-label="Billing period"><button role="radio" aria-checked="true" class="on" data-p="m">Monthly</button><button role="radio" aria-checked="false" data-p="y">Yearly · 2 months free</button></div>
<div class="plans">${plans.map(([n, p], i) => `<article class="card plan${i === 1 ? " hi" : ""}">${i === 1 ? '<span class="badge">Most popular</span>' : ""}<h3>${n}</h3><p class="price" data-m="${p}" data-y="${Math.round(p * 10 / 12)}"><b>$${p}</b><span>/ month</span></p><ul>${features.slice(0, i + 2).map((x) => `<li>${esc(x)}</li>`).join("")}</ul><a class="btn${i === 1 ? "" : " ghost"}" href="#contact">${p === 0 ? "Start free" : "Choose " + n}</a></article>`).join("")}</div></div></section>
<section class="alt"><div class="wrap"><h2>Loved by ${esc(audience)}</h2><div class="quotes">${quotes.map((q) => `<figure class="card reveal"><blockquote>“${esc(q)}”</blockquote><figcaption>${esc(gen(r, "person"))}, ${esc(gen(r, "company"))}</figcaption></figure>`).join("")}</div></div></section>
<section id="faq"><div class="wrap narrow"><p class="eyebrow">FAQ</p><h2>Questions, answered</h2>${faqs.map(([q, a]) => `<div class="qa"><button aria-expanded="false">${q}<span>+</span></button><p>${a}</p></div>`).join("")}</div></section>
<section id="contact" class="cta-band"><div class="wrap"><h2>Try ${esc(brand)} free today</h2><form id="signup" novalidate><input type="email" placeholder="you@company.com" aria-label="E-mail address" required><button class="btn">Get started</button><p class="msg" role="status"></p></form></div></section>
</main><footer class="wrap foot"><b>${esc(brand)}</b><span class="muted">© 2026 ${esc(brand)}. All rights reserved.</span></footer>`;
  const css = BASE_CSS(t) + `.hero{padding:80px 0 56px}.hero-in{display:grid;gap:48px;align-items:center}.split .hero-in{grid-template-columns:1.05fr 1fr}.center .hero-in{text-align:center;justify-items:center}.center .copy{max-width:760px}
h1{font-size:clamp(38px,5.4vw,62px)}.lead{font-size:19px;color:var(--mute);margin:18px 0 28px;max-width:560px}.center .lead{margin-inline:auto}.ctas{display:flex;gap:10px;flex-wrap:wrap}.center .ctas{justify-content:center}
.mock{background:var(--surface);border:1px solid var(--line);border-radius:calc(var(--r) + 6px);padding:22px;box-shadow:0 30px 60px -30px rgba(0,0,0,.35);width:100%;max-width:520px;text-align:left}
.mh{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.up{color:var(--a);font-weight:700}.bars{display:flex;align-items:flex-end;gap:8px;height:180px}.bars i{flex:1;height:var(--h);background:linear-gradient(var(--a),var(--b));border-radius:6px 6px 2px 2px;animation:rise .8s both}@keyframes rise{from{height:0}}
.chat{display:grid;gap:10px}.chat p{max-width:80%;padding:11px 15px;border-radius:16px}.chat .in{background:var(--bg)}.chat .out{background:var(--a);color:var(--surface);justify-self:end;display:flex;gap:4px}.chat .out span{width:7px;height:7px;border-radius:50%;background:currentColor;animation:b 1s infinite}.chat .out span:nth-child(2){animation-delay:.15s}.chat .out span:nth-child(3){animation-delay:.3s}@keyframes b{50%{opacity:.3}}
.phone{max-width:280px;border-radius:40px;padding:12px;background:var(--ink)}.pscreen{background:var(--surface);border-radius:30px;padding:26px 18px;display:grid;gap:12px;min-height:420px;align-content:start}.prow{display:flex;gap:10px;align-items:center;padding:12px;border-radius:14px;background:var(--bg);font-size:14px}.dot{width:10px;height:10px;border-radius:50%}.pbtn{margin-top:auto;background:var(--a);color:var(--surface);text-align:center;padding:12px;border-radius:14px;font-weight:700}
.code{background:#0d1117;color:#c9d1d9}.code pre{font:13px/1.7 ui-monospace,Menlo,monospace;min-height:220px;white-space:pre-wrap}
.stack{position:relative;height:300px;background:none;border:0;box-shadow:none}.sc{position:absolute;left:calc(var(--i) * 34px);top:calc(var(--i) * 70px);width:78%;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:18px;display:grid;gap:4px;box-shadow:0 20px 40px -20px rgba(0,0,0,.3);animation:float 4s ease-in-out infinite;animation-delay:calc(var(--i) * -1.2s)}.sc span{color:var(--a)}.sc small{color:var(--mute)}@keyframes float{50%{transform:translateY(-8px)}}
.cal{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.day,.slot{border:1.5px solid var(--line);background:var(--bg);border-radius:12px;padding:8px;cursor:pointer;display:grid;font-size:13px}.day b{font-size:18px}.slots{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:10px}.on.day,.on.slot{background:var(--a);color:var(--surface);border-color:var(--a)}
.map{width:100%;height:200px;background:var(--bg);border-radius:14px;margin-bottom:12px}
.player{display:grid;gap:8px;justify-items:start}.art{width:100%;aspect-ratio:1.6;border-radius:16px;background:linear-gradient(135deg,var(--a),var(--b),var(--c))}.prog{width:100%;height:6px;background:var(--line);border-radius:9px;overflow:hidden}.prog i{display:block;height:100%;width:0;background:var(--a)}.play{width:52px;height:52px;border-radius:50%;border:0;background:var(--a);color:var(--surface);font-size:18px;cursor:pointer;justify-self:center}
.logos{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;color:var(--mute);font-weight:800;font-size:20px;padding-bottom:12px;opacity:.75}
h2{font-size:clamp(28px,3.6vw,40px);margin-bottom:32px;max-width:640px}.grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}.ic{display:inline-grid;place-items:center;width:44px;height:44px;border-radius:12px;background:color-mix(in srgb,var(--a) 15%,transparent);color:var(--a);margin-bottom:14px}.grid4 h3{font-size:17px;margin-bottom:6px}
.alt{background:color-mix(in srgb,var(--a) 5%,var(--bg))}.steps{list-style:none;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.steps span{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--ink);color:var(--bg);font-weight:800;margin-bottom:12px}
.toggle{display:inline-flex;background:var(--surface);border:1px solid var(--line);border-radius:99px;padding:4px;margin-bottom:24px}.toggle button{border:0;background:none;padding:8px 16px;border-radius:99px;font-weight:700;cursor:pointer;color:var(--mute)}.toggle .on{background:var(--ink);color:var(--bg)}
.plans{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.plan{display:grid;gap:14px;align-content:start;position:relative}.plan.hi{border:2px solid var(--a)}.badge{position:absolute;top:-12px;left:22px;background:var(--a);color:var(--surface);font-size:12px;font-weight:800;padding:3px 10px;border-radius:99px}
.price b{font-size:40px;letter-spacing:-.03em}.price span{color:var(--mute);margin-left:4px}.plan ul{list-style:none;padding:0;display:grid;gap:8px;font-size:15px}.plan li:before{content:"✓ ";color:var(--a);font-weight:800}
.quotes{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}blockquote{font-size:17px;margin-bottom:14px}figcaption{color:var(--mute);font-size:14px}
.narrow{max-width:760px}.qa{border-bottom:1px solid var(--line)}.qa button{width:100%;display:flex;justify-content:space-between;background:none;border:0;padding:18px 0;font-weight:700;font-size:17px;cursor:pointer;text-align:left}.qa p{display:none;padding-bottom:18px;color:var(--mute)}.qa.open p{display:block}.qa.open span{transform:rotate(45deg)}.qa span{transition:transform .2s}
.cta-band{background:var(--ink);color:var(--bg);text-align:center}.cta-band h2{margin:0 auto 24px}.cta-band form{display:grid;grid-template-columns:1fr auto;gap:10px;max-width:480px;margin:auto}.cta-band .msg{grid-column:1/-1}
.foot{display:flex;justify-content:space-between;padding:28px 24px;font-size:14px}
@media (max-width:900px){.split .hero-in,.grid4,.steps,.plans,.quotes{grid-template-columns:1fr 1fr}}@media (max-width:620px){.split .hero-in,.grid4,.steps,.plans,.quotes{grid-template-columns:1fr}.cta-band form{grid-template-columns:1fr}}
`;
  const js = BASE_JS + `$$(".toggle button").forEach(b=>b.onclick=()=>{$$(".toggle button").forEach(x=>{x.classList.toggle("on",x===b);x.setAttribute("aria-checked",x===b)});$$(".price").forEach(p=>{p.querySelector("b").textContent="$"+p.dataset[b.dataset.p]})});
$$(".qa button").forEach(b=>b.onclick=()=>{const q=b.parentElement;q.classList.toggle("open");b.setAttribute("aria-expanded",q.classList.contains("open"))});
$("#signup").onsubmit=e=>{e.preventDefault();const v=e.target.querySelector("input").value.trim();/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(v)?formMsg(e.target,true,"Thanks! Check your inbox to finish signing up."):formMsg(e.target,false,"Please enter a valid e-mail address.")};
const t=$("#typing");if(t)setTimeout(()=>{t.textContent="Of course — I've updated it. It ships tomorrow morning.";t.style.display="block"},1800);
const c=$("#code");if(c){const lines=${JSON.stringify([`import { ${brand.toLowerCase()} } from "@${brand.toLowerCase()}/sdk"`, "", `const client = ${brand.toLowerCase()}({ key: process.env.API_KEY })`, "", "await client.send({", `  to: "team@example.com",`, `  template: "welcome",`, "})", "", "// ✓ delivered in 182 ms"])};let i=0;const tick=()=>{if(i<lines.length){c.textContent+=lines[i++]+"\\n";setTimeout(tick,220)}};tick()}
$$(".day,.slot").forEach(b=>b.onclick=()=>{b.parentElement.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b))});
const play=$("#play");if(play){let on=false,p=0,timer;play.onclick=()=>{on=!on;play.textContent=on?"❚❚":"▶";play.setAttribute("aria-label",on?"Pause":"Play");clearInterval(timer);if(on)timer=setInterval(()=>{p=(p+1)%101;$("#prog").style.width=p+"%"},120)}}
`;
  return {
    type: "template", priceUsd: r.pick([19, 24, 29, 35]) * 100,
    tagline: `A landing page for ${sells}, with ${mock === "cards" ? "floating feature cards" : mock === "chat" ? "a live chat demo" : mock === "chart" ? "an animated chart" : mock === "phone" ? "a phone mock-up" : mock === "code" ? "a typing code sample" : mock === "calendar" ? "a clickable booking calendar" : mock === "map" ? "an animated route map" : "a working audio player"} in the hero`,
    description: `${name} is a one-page website for selling ${sells} to ${audience}. The demo brand, ${brand}, leads with “${headline}” and ${split ? "a split hero" : "a centred hero"} whose ${mock} mock-up actually moves.

Below the hero: a logo strip, four feature cards, a three-step “how it works”, pricing with a monthly / yearly switch, testimonials, an FAQ accordion and a closing sign-up form that validates e-mail addresses. Sections fade in as you scroll (and stay still for people who prefer reduced motion).

It's plain HTML, CSS and JavaScript in ${t.label}, so you can rename the brand and edit the copy directly in \`index.html\`.`,
    features: ["Responsive hero with an animated product mock-up", "Feature grid, steps, testimonials and FAQ accordion", "Pricing cards with a working monthly / yearly switch", "Sign-up form with e-mail validation", "Mobile menu, sticky header and scroll-in animations", "Respects reduced-motion settings"],
    included: INCLUDED, techStack: ["HTML", "CSS", "JavaScript"], tags: ["landing page", "marketing", ...sells.split(" ").filter((w) => w.length > 3)], dependencies: 0,
    documentation: DOCS("## Editing copy\nAll text is in `index.html`. Plan prices are the `data-m` (monthly) and `data-y` (yearly per month) attributes on each `.price`."),
    installation: STATIC_INSTALL, files: { "index.html": page(`${brand} — ${headline}`, t, body), "style.css": css, "script.js": js }, codeFiles: ["index.html", "style.css", "script.js"],
    checks: [{ do: "visible", sel: "h1" }, { do: "changed", sel: ".plan.hi .price", after: [{ do: "click", sel: ".toggle button[data-p='y']" }] }, { do: "click", sel: ".qa button" }, { do: "visible", sel: ".qa.open p" },
      { do: "fill", sel: "#signup input", value: "not-an-email" }, { do: "click", sel: "#signup .btn" }, { do: "text", sel: "#signup .msg", has: "valid" }, { do: "countMin", sel: ".grid4 .card", n: 4 }],
  };
}
function featureBlurb(f: string, sells: string) {
  return `${f} is built in from day one, so you spend less time on admin and more on the work that matters.`.replace(/^(.)/, (m) => m.toUpperCase());
}

/* ═════════════════ WEBSITES ═════════════════ */
function site(f: string[], r: Rng, name: string): Omit<GeneratedProduct, "slug" | "name" | "category" | "batchGroup"> {
  const [, kind, brand, tagline, primary, itemsRaw, extrasRaw] = f;
  const t = r.pick(THEMES); const items = kv(itemsRaw); const extras = spl(extrasRaw, ",");
  const title: Record<string, string> = { menu: "Menu", rooms: "Rooms", services: "Services", listings: "Listings", schedule: "Schedule", gallery: "Work", donate: "Impact", rsvp: "Details", programs: "Programmes", cars: "Our cars", tours: "Tours", classes: "Classes" };
  const cta = { menu: "Order now", rooms: "Book a stay", services: "Book now", listings: "View listings", schedule: "See schedule", gallery: "Get in touch", donate: "Donate", rsvp: "RSVP", programs: "Apply", cars: "Get a quote", tours: "Plan a trip", classes: "Join a class" }[primary] ?? "Contact us";
  let primaryHtml = "";
  let primaryFeature = "";
  let checks: Check[] = [];
  switch (primary) {
    case "menu":
      primaryHtml = `<div class="menu">${items.map((it, i) => `<div class="mi reveal"><div><h3>${esc(it.t)}</h3><span class="muted">${esc(it.d)}</span></div><button class="btn ghost add" data-i="${i}" data-p="${esc(it.d)}">Add</button></div>`).join("")}</div><aside class="order card"><b>Your order</b><ul id="order"><li class="muted">Nothing yet</li></ul><p>Items: <b id="ocount">0</b></p><button class="btn" id="checkout">Send order</button><p class="msg" role="status"></p></aside>`;
      primaryFeature = "Menu with a working order list";
      checks = [{ do: "click", sel: ".add" }, { do: "text", sel: "#ocount", has: "1" }]; break;
    case "rooms": case "cars": case "tours":
      const rg = primary === "rooms" ? "bed" : primary === "cars" ? "car" : "mountain";
      primaryHtml = `<div class="cards3">${items.map((it, i) => `<article class="card room reveal"><div class="ph" style="${tile(r, it.t)}">${glyph(rg, 56)}</div><h3>${esc(it.t)}</h3><p class="muted">${esc(it.d)}</p><button class="btn ghost pickq" data-i="${i}">Select</button></article>`).join("")}</div>
<form class="card quote" id="quote" novalidate><h3>${primary === "rooms" ? "Check availability" : primary === "cars" ? "Get a quote" : "Plan your trip"}</h3><label>${primary === "tours" ? "Tour" : primary === "cars" ? "Car" : "Room"}<select id="qitem">${items.map((it, i) => `<option value="${i}">${esc(it.t)}</option>`).join("")}</select></label><div class="two"><label>${primary === "rooms" ? "Check-in" : "Start date"}<input type="date" id="qfrom" required></label><label>${primary === "cars" ? "Days" : primary === "tours" ? "Travellers" : "Nights"}<input type="number" id="qn" min="1" max="30" value="2"></label></div><button class="btn">Calculate</button><p class="msg" role="status"></p></form>`;
      primaryFeature = primary === "rooms" ? "Room cards with an availability and price calculator" : primary === "cars" ? "Fleet cards with a rental quote calculator" : "Tour cards with a trip planner";
      checks = [{ do: "click", sel: ".pickq" }, { do: "fill", sel: "#qfrom", value: "2027-02-10" }, { do: "click", sel: "#quote .btn" }, { do: "text", sel: "#quote .msg", has: "about" }]; break;
    case "services": case "programs":
      primaryHtml = `<div class="cards3">${items.map((it, i) => `<article class="card reveal"><span class="ic">${svgIcon(i)}</span><h3>${esc(it.t)}</h3><p class="muted">${esc(it.d)}</p></article>`).join("")}</div>
<form class="card book" id="book" novalidate><h3>${primary === "programs" ? "Apply or enquire" : "Book an appointment"}</h3><div class="two"><label>Name<input id="bname" required></label><label>Phone<input id="bphone" type="tel" required></label></div><label>${primary === "programs" ? "Programme" : "Service"}<select>${items.map((it) => `<option>${esc(it.t)}</option>`).join("")}</select></label><label>Preferred date<input type="date" required id="bdate"></label><button class="btn">Request booking</button><p class="msg" role="status"></p></form>`;
      primaryFeature = primary === "programs" ? "Programme cards with an enquiry form" : "Service cards with a booking request form";
      checks = [{ do: "click", sel: "#book .btn" }, { do: "text", sel: "#book .msg", has: "fill" }]; break;
    case "listings":
      primaryHtml = `<div class="filters"><button class="chip on" data-f="all">All</button><button class="chip" data-f="sale">For sale</button><button class="chip" data-f="rent">To rent</button><select id="sort" aria-label="Sort"><option value="">Sort</option><option value="asc">Price: low to high</option><option value="desc">Price: high to low</option></select></div><div class="cards3" id="listing-grid"></div>`;
      primaryFeature = "Property listings with sale / rent filter and price sorting";
      checks = [{ do: "countMin", sel: "#listing-grid .card", n: 3 }, { do: "click", sel: ".chip[data-f='rent']" }, { do: "countMax", sel: "#listing-grid .card", n: items.length - 1 }]; break;
    case "schedule": case "classes":
      primaryHtml = `<div class="filters" id="days"><button class="chip on" data-d="all">All</button></div><table class="sched"><thead><tr><th>${primary === "classes" ? "Class" : "Event"}</th><th>When</th><th></th></tr></thead><tbody id="sched"></tbody></table>`;
      primaryFeature = primary === "classes" ? "Class timetable with day filters and a reserve button" : "Schedule with filters and reminders";
      checks = [{ do: "countMin", sel: "#sched tr", n: 3 }, { do: "click", sel: "#sched .btn" }, { do: "text", sel: "#sched", has: "✓" }]; break;
    case "gallery":
      primaryHtml = `<div class="gallery">${items.map((it, i) => `<button class="gi reveal" data-i="${i}" style="${tile(r, it.t)}">${glyph(kind.includes("photo") ? "camera" : "frame", 40)}<span><b>${esc(it.t)}</b><small>${esc(it.d)}</small></span></button>`).join("")}</div><dialog id="lb"><div class="lbimg"></div><h3></h3><p class="muted"></p><button class="btn ghost" id="lbclose">Close</button></dialog>`;
      primaryFeature = "Gallery grid with a keyboard-friendly lightbox";
      checks = [{ do: "click", sel: ".gi" }, { do: "visible", sel: "#lb[open]" }, { do: "click", sel: "#lbclose" }]; break;
    case "donate":
      primaryHtml = `<div class="stats4">${items.map((it) => `<div class="stat reveal"><b data-n="${esc(it.d.replace(/[^\d]/g, ""))}">0</b><span>${esc(it.t)}</span></div>`).join("")}</div><div class="card donate"><h3>Help us reach the next village</h3><div class="bar"><i style="width:68%"></i></div><p class="muted">KES 3,400,000 of KES 5,000,000 raised</p><div class="amts">${["1,000", "2,500", "5,000", "10,000"].map((a, i) => `<button class="chip${i === 1 ? " on" : ""}" data-a="${a}">KES ${a}</button>`).join("")}</div><label>Or another amount<input id="amt" type="number" min="100" placeholder="KES"></label><button class="btn" id="give">Donate KES 2,500</button><p class="msg" role="status"></p></div>`;
      primaryFeature = "Impact counters and a donation widget with preset amounts";
      checks = [{ do: "click", sel: ".amts .chip[data-a='5,000']" }, { do: "text", sel: "#give", has: "5,000" }, { do: "click", sel: "#give" }, { do: "text", sel: ".donate .msg", has: "Thank" }]; break;
    case "rsvp":
      primaryHtml = `<div class="cards3">${items.map((it, i) => `<article class="card reveal"><span class="ic">${svgIcon(i)}</span><h3>${esc(it.t)}</h3><p class="muted">${esc(it.d)}</p></article>`).join("")}</div><p class="count" id="countdown"></p>
<form class="card book" id="rsvp" novalidate><h3>Will you join us?</h3><label>Your name<input id="rname" required></label><div class="radios"><label><input type="radio" name="go" value="yes" checked> Joyfully accepts</label><label><input type="radio" name="go" value="no"> Regretfully declines</label></div><label>Number of guests<input type="number" id="rguests" min="1" max="6" value="1"></label><button class="btn">Send RSVP</button><p class="msg" role="status"></p></form>`;
      primaryFeature = "Countdown, event details and an RSVP form";
      checks = [{ do: "fill", sel: "#rname", value: "Test Guest" }, { do: "click", sel: "#rsvp .btn" }, { do: "text", sel: "#rsvp .msg", has: "Test Guest" }]; break;
  }
  const team = Array.from({ length: 4 }, () => ({ n: String(gen(r, "person")), role: r.pick(["Founder", "Lead", "Manager", "Specialist", "Coordinator", "Head of operations"]) }));
  const ex: Record<string, string> = {
    gallery: primary === "gallery" ? "" : `<section id="gallery"><div class="wrap"><h2>Gallery</h2><div class="gallery small">${Array.from({ length: 6 }, (_, i) => `<button class="gi reveal" data-i="g${i}" style="${tile(r, String(i))}">${glyph("camera", 36)}<span><b>${esc(brand)}</b><small>Photo ${i + 1}</small></span></button>`).join("")}</div>${primary === "gallery" ? "" : '<dialog id="lb"><div class="lbimg"></div><h3></h3><p class="muted"></p><button class="btn ghost" id="lbclose">Close</button></dialog>'}</div></section>`,
    testimonials: `<section class="alt"><div class="wrap"><h2>Kind words</h2><div class="cards3">${[`The best ${kind} we've found — we keep coming back.`, `Warm, professional and on time, every time.`, `Booked on Monday, sorted by Wednesday. Brilliant.`].map((q) => `<figure class="card reveal"><blockquote>“${q}”</blockquote><figcaption class="muted">${esc(gen(r, "person"))}</figcaption></figure>`).join("")}</div></div></section>`,
    team: `<section id="team"><div class="wrap"><h2>Meet the team</h2><div class="team">${team.map((m) => `<div class="member reveal"><span class="av">${esc(m.n.split(" ").map((x) => x[0]).join(""))}</span><b>${esc(m.n)}</b><small class="muted">${m.role}</small></div>`).join("")}</div></div></section>`,
    stats: primary === "donate" ? "" : `<section class="alt"><div class="wrap stats4">${[["Years open", r.int(4, 25)], ["Happy clients", r.int(400, 9000)], ["Projects", r.int(60, 900)], ["Rating", "4.9"]].map(([l, n]) => `<div class="stat reveal"><b data-n="${n}">0</b><span>${l}</span></div>`).join("")}</div></section>`,
    faq: `<section id="faq"><div class="wrap narrow"><h2>Good to know</h2>${[["How do I book?", `Use the form on this page or call us — we reply within the day.`], ["Do you take M-Pesa?", "Yes, plus cards and bank transfer."], ["Where are you?", `We're in ${String(gen(r, "city"))}. Directions are at the bottom of the page.`], ["Can I change a booking?", "Yes, free of charge up to 24 hours before."]].map(([q, a]) => `<div class="qa"><button aria-expanded="false">${q}<span>+</span></button><p>${a}</p></div>`).join("")}</div></section>`,
    pricing: `<section id="pricing" class="alt"><div class="wrap"><h2>Packages</h2><div class="cards3">${[["Essential", r.int(2, 6) * 1000], ["Plus", r.int(7, 14) * 1000], ["Premium", r.int(15, 40) * 1000]].map(([n, p], i) => `<article class="card${i === 1 ? " hi" : ""}"><h3>${n}</h3><p class="pr">KES ${Number(p).toLocaleString()}</p><a class="btn${i === 1 ? "" : " ghost"}" href="#contact">Choose</a></article>`).join("")}</div></div></section>`,
    contact: `<section id="contact"><div class="wrap contact"><div><h2>Get in touch</h2><p class="muted">${esc(String(gen(r, "city")))} · +254 7${r.int(10, 99)} ${r.int(100, 999)} ${r.int(100, 999)}<br>hello@${slugOf(brand).replace(/-/g, "")}.co.ke</p><svg viewBox="0 0 300 160" class="mapart"><rect width="300" height="160" rx="14" fill="var(--bg)"/><path d="M0 110 L300 60 M80 0 L130 160 M0 40 L300 140" stroke="var(--line)" stroke-width="8"/><circle cx="150" cy="78" r="10" fill="var(--a)"/></svg></div><form class="card" id="contactf" novalidate><label>Name<input required id="cname"></label><label>E-mail<input type="email" required id="cemail"></label><label>Message<textarea rows="4" required id="cmsg"></textarea></label><button class="btn">Send message</button><p class="msg" role="status"></p></form></div></section>`,
  };
  const body = `${navHtml(brand, [title[primary] ?? "About", ...extras.filter((x) => x !== "contact" && x !== "testimonials" && x !== "stats").map((x) => x[0].toUpperCase() + x.slice(1)), "Contact"], cta)}
<main><section class="hero"><div class="wrap"><p class="eyebrow">${esc(kind[0].toUpperCase() + kind.slice(1))}</p><h1>${esc(brand)}</h1><p class="lead">${esc(tagline)}</p><div class="ctas"><a class="btn" href="#${slugOf(title[primary] ?? "about")}">${esc(cta)}</a><a class="btn ghost" href="#contact">Contact us</a></div></div><div class="hero-art" style="${tile(r, brand)}"></div></section>
<section id="${slugOf(title[primary] ?? "about")}"><div class="wrap"><h2>${esc(title[primary] ?? "About")}</h2><div class="primary p-${primary}">${primaryHtml}</div></div></section>
${extras.map((x) => ex[x] ?? "").join("\n")}
</main><footer class="wrap foot"><b>${esc(brand)}</b><span class="muted">© 2026 ${esc(brand)}</span></footer>`;
  const css = BASE_CSS(t) + `.hero{position:relative;overflow:hidden;padding:96px 0}.hero .wrap{position:relative;z-index:1}.hero-art{position:absolute;right:-6%;top:12%;width:46%;height:76%;border-radius:40% 12% 40% 12%;opacity:.9}
h1{font-size:clamp(42px,6.4vw,80px);max-width:640px}.lead{font-size:20px;color:var(--mute);max-width:520px;margin:16px 0 28px}.ctas{display:flex;gap:10px;flex-wrap:wrap}h2{font-size:clamp(28px,3.4vw,40px);margin-bottom:28px}
.alt{background:color-mix(in srgb,var(--a) 6%,var(--bg))}.cards3{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.ic{display:inline-grid;place-items:center;width:44px;height:44px;border-radius:12px;background:color-mix(in srgb,var(--a) 15%,transparent);color:var(--a);margin-bottom:12px}.card h3{margin-bottom:6px}
.p-menu{display:grid;grid-template-columns:1.6fr 1fr;gap:24px;align-items:start}.mi{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:16px 0;border-bottom:1px dashed var(--line)}.order{position:sticky;top:90px;display:grid;gap:10px}.order ul{padding-left:18px;font-size:15px}
.room .ph{aspect-ratio:16/10;border-radius:calc(var(--r) - 4px);margin-bottom:14px;display:grid;place-items:center}.quote,.book{margin-top:20px;display:grid;gap:14px;max-width:560px}.two{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.filters{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px;align-items:center}.filters select{width:auto;margin-left:auto}.chip{border:1.5px solid var(--line);background:var(--surface);border-radius:99px;padding:7px 14px;font-weight:600;cursor:pointer}.chip.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.sched{width:100%;border-collapse:collapse;background:var(--surface);border-radius:var(--r);overflow:hidden}.sched th,.sched td{text-align:left;padding:14px 16px;border-bottom:1px solid var(--line)}.sched .btn{padding:7px 14px;font-size:14px}
.gallery{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.gallery.small{grid-template-columns:repeat(3,1fr)}.gi{border:0;border-radius:var(--r);aspect-ratio:1;cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;padding:14px;text-align:left;color:#fff;transition:transform .25s}.gi svg{opacity:.75}.gi:hover{transform:scale(1.02)}.gi span{display:grid;text-shadow:0 1px 8px rgba(0,0,0,.4)}
dialog{margin:auto;border:0;border-radius:var(--r);padding:20px;max-width:560px;width:92vw;background:var(--surface);color:var(--ink)}dialog::backdrop{background:rgba(0,0,0,.6)}.lbimg{aspect-ratio:16/10;border-radius:calc(var(--r) - 4px);margin-bottom:12px}
.stats4{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;text-align:center}.stat b{display:block;font-size:42px;letter-spacing:-.03em;color:var(--a)}.donate{margin-top:28px;display:grid;gap:12px;max-width:560px}.bar{height:12px;border-radius:9px;background:var(--line);overflow:hidden}.bar i{display:block;height:100%;background:var(--a)}.amts{display:flex;gap:8px;flex-wrap:wrap}
.radios{display:flex;gap:18px}.radios label{display:flex;align-items:center;gap:8px;font-weight:500}.radios input{width:auto}.count{font-size:22px;font-weight:800;margin:24px 0 0;color:var(--a)}
.team{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}.member{display:grid;justify-items:center;text-align:center;gap:4px}.av{width:88px;height:88px;border-radius:50%;background:color-mix(in srgb,var(--a) 25%,var(--surface));display:grid;place-items:center;font-size:26px;font-weight:800;margin-bottom:8px}
.pr{font-size:28px;font-weight:800;margin:6px 0 14px}.hi{border:2px solid var(--a)}blockquote{font-size:17px;margin-bottom:12px}.narrow{max-width:760px}.qa{border-bottom:1px solid var(--line)}.qa button{width:100%;display:flex;justify-content:space-between;background:none;border:0;padding:18px 0;font-weight:700;font-size:17px;cursor:pointer;text-align:left}.qa p{display:none;padding-bottom:18px;color:var(--mute)}.qa.open p{display:block}
.contact{display:grid;grid-template-columns:1fr 1fr;gap:32px}.contact form{display:grid;gap:14px}.mapart{margin-top:20px;width:100%;max-width:360px}.foot{display:flex;justify-content:space-between;padding:28px 24px;font-size:14px;border-top:1px solid var(--line)}
@media (max-width:900px){.cards3,.team,.gallery,.stats4{grid-template-columns:1fr 1fr}.p-menu,.contact{grid-template-columns:1fr}.hero-art{opacity:.25;width:80%}}@media (max-width:560px){.cards3,.gallery.small{grid-template-columns:1fr}.two{grid-template-columns:1fr}}
`;
  const js = BASE_JS + `const ITEMS=${JSON.stringify(items)};
$$(".qa button").forEach(b=>b.onclick=()=>{const q=b.parentElement;q.classList.toggle("open");b.setAttribute("aria-expanded",q.classList.contains("open"))});
$$(".stat b[data-n]").forEach(el=>{const end=+el.dataset.n||0;const io2=new IntersectionObserver(es=>{if(!es[0].isIntersecting)return;io2.disconnect();let t0;const st=t=>{t0??=t;const p=Math.min(1,(t-t0)/900);el.textContent=Math.round(end*p).toLocaleString();if(p<1)requestAnimationFrame(st)};requestAnimationFrame(st)});io2.observe(el)});
const cf=$("#contactf");if(cf)cf.onsubmit=e=>{e.preventDefault();const ok=$("#cname").value.trim()&&/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test($("#cemail").value)&&$("#cmsg").value.trim().length>4;formMsg(cf,ok,ok?"Thanks — we'll reply within one working day.":"Please fill in your name, a valid e-mail and a message.")};
const lb=$("#lb");$$(".gi").forEach(g=>g.onclick=()=>{if(!lb)return;lb.querySelector(".lbimg").style.background=g.style.background;const it=ITEMS[+g.dataset.i];lb.querySelector("h3").textContent=it?it.t:g.querySelector("b").textContent;lb.querySelector("p").textContent=it?it.d:g.querySelector("small").textContent;lb.showModal()});if(lb)$("#lbclose").onclick=()=>lb.close();
${primary === "menu" ? `const order=[];$$(".add").forEach(b=>b.onclick=()=>{order.push(ITEMS[+b.dataset.i]);$("#order").innerHTML=order.map(o=>"<li>"+o.t+" — "+o.d+"</li>").join("");$("#ocount").textContent=order.length});$("#checkout").onclick=()=>formMsg($(".order"),order.length>0,order.length?"Order sent! We'll call to confirm.":"Add something first.");` : ""}
${["rooms", "cars", "tours"].includes(primary) ? `$$(".pickq").forEach(b=>b.onclick=()=>{$("#qitem").value=b.dataset.i;$("#quote").scrollIntoView({behavior:"smooth"})});$("#quote").onsubmit=e=>{e.preventDefault();const it=ITEMS[+$("#qitem").value];const n=Math.max(1,+$("#qn").value||1);const num=parseFloat(it.d.replace(/[^0-9.]/g,""))*(it.d.includes("M")?1e6:1);if(!$("#qfrom").value)return formMsg(e.target,false,"Please choose a date.");const unit=it.d.split(/\\d/)[0]||"";formMsg(e.target,true,it.t+" × "+n+": about "+unit.trim()+" "+Math.round(num*n).toLocaleString()+". We'll confirm availability by e-mail.")};` : ""}
${["services", "programs"].includes(primary) ? `$("#book").onsubmit=e=>{e.preventDefault();const ok=$("#bname").value.trim()&&$("#bphone").value.trim().length>8&&$("#bdate").value;formMsg(e.target,ok,ok?"Request sent — we'll confirm by SMS shortly.":"Please fill in your name, phone and a date.")};` : ""}
${primary === "listings" ? `let f="all",s="";const num=d=>parseFloat(d.replace(/[^0-9.]/g,""))*(d.includes("M")?1e6:1);function render(){let L=ITEMS.map((it,i)=>({...it,i,rent:/month/.test(it.d)})).filter(it=>f==="all"||(f==="rent")===it.rent);if(s)L.sort((a,b)=>(num(a.d)-num(b.d))*(s==="asc"?1:-1));$("#listing-grid").innerHTML=L.map(it=>'<article class="card"><div class="ph" style="aspect-ratio:16/10;border-radius:10px;margin-bottom:12px;background:hsl('+(it.i*57%360)+' 45% 72%)"></div><span class="chip">'+(it.rent?"To rent":"For sale")+'</span><h3 style="margin-top:10px">'+it.t+'</h3><p class="pr">'+it.d+'</p></article>').join("")}$$(".filters .chip").forEach(b=>b.onclick=()=>{$$(".filters .chip").forEach(x=>x.classList.toggle("on",x===b));f=b.dataset.f;render()});$("#sort").onchange=e=>{s=e.target.value;render()};render();` : ""}
${["schedule", "classes"].includes(primary) ? `const days=[...new Set(ITEMS.map(it=>(it.d.match(/Mon|Tue|Wed|Thu|Fri|Sat|Sun|Daily/)||["Other"])[0]))];days.forEach(d=>$("#days").insertAdjacentHTML("beforeend",'<button class="chip" data-d="'+d+'">'+d+'</button>'));let day="all";function render(){$("#sched").innerHTML=ITEMS.map((it,i)=>({...it,i})).filter(it=>day==="all"||it.d.includes(day)||(day==="Other"&&!/Mon|Tue|Wed|Thu|Fri|Sat|Sun|Daily/.test(it.d))).map(it=>'<tr><td><b>'+it.t+'</b></td><td>'+it.d+'</td><td><button class="btn ghost" data-i="'+it.i+'">${primary === "classes" ? "Reserve" : "Remind me"}</button></td></tr>').join("");$$("#sched .btn").forEach(b=>b.onclick=()=>{b.textContent="✓ ${primary === "classes" ? "Reserved" : "Reminder set"}";b.disabled=true})}$$("#days .chip").forEach(b=>b.onclick=()=>{$$("#days .chip").forEach(x=>x.classList.toggle("on",x===b));day=b.dataset.d;render()});$("#days").onclick=e=>{const b=e.target.closest(".chip");if(!b)return;$$("#days .chip").forEach(x=>x.classList.toggle("on",x===b));day=b.dataset.d;render()};render();` : ""}
${primary === "donate" ? `let amt="2,500";$$(".amts .chip").forEach(b=>b.onclick=()=>{$$(".amts .chip").forEach(x=>x.classList.toggle("on",x===b));amt=b.dataset.a;$("#amt").value="";$("#give").textContent="Donate KES "+amt});$("#amt").oninput=e=>{amt=(+e.target.value||0).toLocaleString();$("#give").textContent="Donate KES "+amt};$("#give").onclick=()=>formMsg($(".donate"),amt!=="0","Thank you! KES "+amt+" will help bring safe water to another family.");` : ""}
${primary === "rsvp" ? `const day=new Date(Date.now()+86400000*61);const cd=()=>{const ms=day-Date.now();$("#countdown").textContent=Math.floor(ms/864e5)+" days, "+Math.floor(ms/36e5%24)+" hours to go"};cd();setInterval(cd,60000);$("#rsvp").onsubmit=e=>{e.preventDefault();const n=$("#rname").value.trim();if(!n)return formMsg(e.target,false,"Please tell us your name.");const go=e.target.querySelector("input[name=go]:checked").value==="yes";formMsg(e.target,true,go?"Thank you, "+n+" — we can't wait to see you ("+$("#rguests").value+" guest"+($("#rguests").value>1?"s":"")+").":"Thank you, "+n+" — you'll be missed.")};` : ""}
`;
  return {
    type: "template", priceUsd: r.pick([25, 29, 35, 39]) * 100,
    tagline: `A website for a ${kind}, with ${primaryFeature.charAt(0).toLowerCase() + primaryFeature.slice(1)}`,
    description: `${name} is a complete website template for a ${kind}. The demo business, ${brand}, opens with a bold hero (“${tagline}”) and goes straight to what visitors came for: ${primaryFeature.toLowerCase()}.

It also includes ${extras.map((x) => ({ gallery: "a photo gallery with lightbox", testimonials: "testimonials", team: "a team section", stats: "animated stats", faq: "an FAQ accordion", pricing: "package pricing", contact: "a contact section with a validated form" })[x] ?? x).join(", ")}, a sticky header with a mobile menu, and scroll-in animations that respect reduced-motion settings.

Plain HTML, CSS and JavaScript in ${t.label}. All forms work in the browser (validation and confirmation messages); connect them to your e-mail service or backend when you go live.`,
    features: [primaryFeature, ...extras.map((x) => ({ gallery: "Gallery with lightbox", testimonials: "Testimonials", team: "Team section", stats: "Animated statistics", faq: "FAQ accordion", pricing: "Package pricing cards", contact: "Contact form with validation" })[x] ?? x), "Sticky header with mobile menu", "Responsive from phones to wide screens"],
    included: INCLUDED, techStack: ["HTML", "CSS", "JavaScript"], tags: ["website", ...kind.split(" "), primary], dependencies: 0,
    documentation: DOCS("## Content\nThe items in the main section come from the `ITEMS` array at the top of `script.js`; other text is in `index.html`.\n\n## Forms\nForms validate in the browser and show a confirmation. To receive submissions, post them to your backend or a form service in the `onsubmit` handlers."),
    installation: STATIC_INSTALL, files: { "index.html": page(`${brand} — ${tagline}`, t, body), "style.css": css, "script.js": js }, codeFiles: ["index.html", "script.js", "style.css"],
    checks: [{ do: "visible", sel: "h1" }, ...checks, ...(extras.includes("contact") ? [{ do: "click", sel: "#contactf .btn" } as Check, { do: "text", sel: "#contactf .msg", has: "Please" } as Check] : [])],
  };
}

/* ═════════════════ SHOPS ═════════════════ */
function shop(f: string[], r: Rng, name: string): Omit<GeneratedProduct, "slug" | "name" | "category" | "batchGroup"> {
  const [, brand, sells, catsRaw, itemsRaw, cur] = f;
  const t = r.pick(THEMES); const cats = spl(catsRaw, ",");
  const g = SHOP_GLYPH.find(([re]) => re.test(sells))?.[1] ?? "frame";
  const products = kv(itemsRaw).map((it, i) => ({ id: i, name: it.t, price: Number(it.d), cat: cats[i % cats.length], hue: r.int(0, 360), shape: r.int(0, 3), rating: (r.int(38, 50) / 10).toFixed(1) }));
  const body = `<header class="nav"><div class="wrap"><a class="logo" href="#">${esc(brand)}</a><input id="search" placeholder="Search ${esc(sells)}…" aria-label="Search products"><button class="iconbtn" id="openwish" aria-label="Saved items">♡ <span id="wcount">0</span></button><button class="iconbtn" id="opencart" aria-label="Open cart">Bag <span id="ccount">0</span></button></div></header>
<main><section class="banner"><div class="wrap"><p class="eyebrow">New season</p><h1>${esc(brand)}</h1><p class="lead">${esc(sells[0].toUpperCase() + sells.slice(1))}, chosen with care and delivered to your door.</p><a class="btn" href="#shop">Shop now</a></div></section>
<section id="shop"><div class="wrap"><div class="bar"><div class="chips" id="cats"><button class="chip on" data-c="all">All</button>${cats.map((c) => `<button class="chip" data-c="${esc(c)}">${esc(c)}</button>`).join("")}</div><select id="sort" aria-label="Sort products"><option value="">Featured</option><option value="asc">Price: low to high</option><option value="desc">Price: high to low</option></select></div>
<div class="grid" id="grid"></div><p class="muted empty" id="empty" hidden>No products match your search.</p></div></section></main>
<dialog id="qv"><div class="qv"><div class="qvimg">${glyph(g, 120)}</div><div><h2></h2><p class="muted cat"></p><p class="pr"></p><p class="muted">Free delivery on orders over ${cur === "$" ? "$100" : "KES 5,000"}. Easy 14-day returns.</p><div class="qty"><button id="qm" aria-label="Less">−</button><span id="qn">1</span><button id="qp" aria-label="More">+</button></div><button class="btn" id="qadd">Add to bag</button><button class="btn ghost" id="qclose">Close</button></div></div></dialog>
<aside id="cart" aria-hidden="true"><div class="ch"><h2>Your bag</h2><button class="iconbtn" id="closecart" aria-label="Close bag">✕</button></div><ul id="lines"></ul><div class="cfoot"><p>Subtotal <b id="sub"></b></p><form id="checkout" hidden><label>Name<input id="coname" required></label><label>Phone<input id="cophone" type="tel" required></label><button class="btn">Place order</button></form><button class="btn" id="tocheckout">Checkout</button><p class="msg" role="status"></p></div></aside><div id="scrim"></div>
<footer class="wrap foot"><b>${esc(brand)}</b><span class="muted">© 2026 ${esc(brand)} · Secure checkout · Delivery countrywide</span></footer>`;
  const css = BASE_CSS(t) + `.nav .wrap{gap:14px}#search{max-width:360px;margin-left:auto}.iconbtn{border:1.5px solid var(--line);background:var(--surface);border-radius:99px;padding:8px 14px;cursor:pointer;font-weight:700;white-space:nowrap}
.banner{padding:64px 0;background:radial-gradient(circle at 80% 30%,color-mix(in srgb,var(--a) 28%,transparent),transparent 50%),color-mix(in srgb,var(--b) 10%,var(--bg))}h1{font-size:clamp(44px,7vw,84px)}.lead{font-size:19px;color:var(--mute);max-width:520px;margin:12px 0 24px}
.bar{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-bottom:24px}.chips{display:flex;gap:8px;flex-wrap:wrap}.chip{border:1.5px solid var(--line);background:var(--surface);border-radius:99px;padding:7px 14px;font-weight:600;cursor:pointer}.chip.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}#sort{width:auto}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:22px}.p{display:grid;gap:8px}.pimg{position:relative;aspect-ratio:4/5;border-radius:var(--r);display:grid;place-items:center;cursor:pointer;overflow:hidden;border:0}.pimg svg{width:46%;height:auto;transition:transform .4s;filter:drop-shadow(0 6px 12px rgba(0,0,0,.18))}.pimg:hover svg{transform:scale(1.08) rotate(-4deg)}
.heart{position:absolute;top:10px;right:10px;width:36px;height:36px;border-radius:50%;border:0;background:var(--surface);cursor:pointer;font-size:16px}.heart.on{color:#e11d48}
.p h3{font-size:16px}.prow{display:flex;justify-content:space-between;align-items:center}.add{padding:8px 14px;font-size:14px}.pr{font-weight:800}
dialog{margin:auto;border:0;border-radius:var(--r);padding:0;max-width:760px;width:94vw;background:var(--surface);color:var(--ink)}dialog::backdrop{background:rgba(0,0,0,.55)}.qv{display:grid;grid-template-columns:1fr 1fr}.qv>div:last-child{padding:28px;display:grid;gap:12px;align-content:start}.qvimg{min-height:320px;display:grid;place-items:center}
.qty{display:flex;align-items:center;gap:14px}.qty button,.lq button{width:34px;height:34px;border-radius:50%;border:1.5px solid var(--line);background:var(--surface);cursor:pointer;font-size:18px}
#cart{position:fixed;right:0;top:0;bottom:0;width:min(400px,94vw);background:var(--surface);z-index:30;transform:translateX(100%);transition:transform .35s cubic-bezier(.2,.8,.2,1);display:flex;flex-direction:column;padding:22px;gap:12px}#cart.open{transform:none}#scrim{position:fixed;inset:0;background:rgba(0,0,0,.45);opacity:0;pointer-events:none;transition:opacity .3s;z-index:25}#scrim.open{opacity:1;pointer-events:auto}
.ch{display:flex;justify-content:space-between;align-items:center}#lines{list-style:none;padding:0;flex:1;overflow:auto;display:grid;gap:12px;align-content:start}#lines li{display:grid;grid-template-columns:52px 1fr auto;gap:12px;align-items:center}.lt{width:52px;height:52px;border-radius:10px}.lq{display:flex;align-items:center;gap:8px;font-size:14px}.lq button{width:26px;height:26px;font-size:14px}
.cfoot{display:grid;gap:10px}.cfoot p{display:flex;justify-content:space-between}#checkout{display:grid;gap:10px}#checkout[hidden]{display:none}.foot{display:flex;justify-content:space-between;padding:28px 24px;font-size:14px;border-top:1px solid var(--line)}
@media (max-width:900px){.grid{grid-template-columns:1fr 1fr}.qv{grid-template-columns:1fr}.qvimg{min-height:200px}}@media (max-width:560px){#search{display:none}}
`;
  const js = BASE_JS + `const P=${JSON.stringify(products)},CUR=${JSON.stringify(cur)},GLYPH=${JSON.stringify(glyph(g, 72))};
const money=n=>CUR==="$"?"$"+n.toLocaleString():"KES "+n.toLocaleString();let cat="all",sort="",q="",cart=[],wish=new Set(),cur=null,qty=1;
const bg=p=>"background:linear-gradient(160deg,hsl("+p.hue+" 60% 78%),hsl("+(p.hue+30)%360+" 55% 58%))";
function render(){let L=P.filter(p=>(cat==="all"||p.cat===cat)&&p.name.toLowerCase().includes(q));if(sort)L=[...L].sort((a,b)=>(a.price-b.price)*(sort==="asc"?1:-1));
$("#grid").innerHTML=L.map(p=>'<article class="p"><button class="pimg s'+p.shape+'" style="'+bg(p)+'" data-qv="'+p.id+'" aria-label="Quick view '+p.name+'">'+GLYPH+'</button><button class="heart'+(wish.has(p.id)?" on":"")+'" data-w="'+p.id+'" aria-label="Save '+p.name+'">♥</button><h3>'+p.name+'</h3><p class="muted">'+p.cat+' · ★ '+p.rating+'</p><div class="prow"><span class="pr">'+money(p.price)+'</span><button class="btn add" data-add="'+p.id+'">Add</button></div></article>').join("");
$("#empty").hidden=L.length>0;$$("[data-qv]").forEach(b=>b.onclick=()=>openQv(+b.dataset.qv));$$("[data-add]").forEach(b=>b.onclick=()=>{add(+b.dataset.add,1);openCart(true)});
$$(".heart").forEach(h=>{h.style.position="relative";h.style.marginTop="-46px";h.style.justifySelf="end";h.style.marginRight="10px";h.onclick=()=>{const id=+h.dataset.w;wish.has(id)?wish.delete(id):wish.add(id);$("#wcount").textContent=wish.size;h.classList.toggle("on")}})}
function add(id,n){const l=cart.find(x=>x.id===id);l?l.n+=n:cart.push({id,n});upd()}
function upd(){$("#ccount").textContent=cart.reduce((a,l)=>a+l.n,0);$("#lines").innerHTML=cart.map(l=>{const p=P[l.id];return '<li><span class="lt" style="'+bg(p)+'"></span><div><b>'+p.name+'</b><div class="lq"><button data-d="'+l.id+'" aria-label="One less">−</button>'+l.n+'<button data-i="'+l.id+'" aria-label="One more">+</button></div></div><b>'+money(p.price*l.n)+'</b></li>'}).join("")||'<li class="muted">Your bag is empty.</li>';
$("#sub").textContent=money(cart.reduce((a,l)=>a+P[l.id].price*l.n,0));$$("[data-d]").forEach(b=>b.onclick=()=>{const l=cart.find(x=>x.id===+b.dataset.d);l.n--;if(!l.n)cart=cart.filter(x=>x!==l);upd()});$$("[data-i]").forEach(b=>b.onclick=()=>add(+b.dataset.i,1))}
function openCart(v){$("#cart").classList.toggle("open",v);$("#scrim").classList.toggle("open",v)}
function openQv(id){cur=P[id];qty=1;const d=$("#qv");d.querySelector(".qvimg").setAttribute("style",bg(cur));d.querySelector("h2").textContent=cur.name;d.querySelector(".cat").textContent=cur.cat;d.querySelector(".pr").textContent=money(cur.price);$("#qn").textContent=qty;d.showModal()}
$("#qm").onclick=()=>{qty=Math.max(1,qty-1);$("#qn").textContent=qty};$("#qp").onclick=()=>{qty++;$("#qn").textContent=qty};$("#qadd").onclick=()=>{add(cur.id,qty);$("#qv").close();openCart(true)};$("#qclose").onclick=()=>$("#qv").close();
$$("#cats .chip").forEach(b=>b.onclick=()=>{$$("#cats .chip").forEach(x=>x.classList.toggle("on",x===b));cat=b.dataset.c;render()});$("#sort").onchange=e=>{sort=e.target.value;render()};$("#search").oninput=e=>{q=e.target.value.toLowerCase();render()};
$("#opencart").onclick=()=>openCart(true);$("#closecart").onclick=()=>openCart(false);$("#scrim").onclick=()=>openCart(false);$("#openwish").onclick=()=>{q="";cat="all";render();$$(".heart.on")[0]?.scrollIntoView({behavior:"smooth",block:"center"})};
$("#tocheckout").onclick=()=>{if(!cart.length)return formMsg($(".cfoot"),false,"Your bag is empty.");$("#checkout").hidden=false;$("#tocheckout").hidden=true};
$("#checkout").onsubmit=e=>{e.preventDefault();if(!$("#coname").value.trim()||$("#cophone").value.trim().length<9)return formMsg($(".cfoot"),false,"Please add your name and phone number.");formMsg($(".cfoot"),true,"Order placed! (Demo — connect your payment provider in script.js.)");cart=[];upd();$("#checkout").hidden=true;$("#tocheckout").hidden=false};
render();upd();
`;
  return {
    type: "template", priceUsd: r.pick([45, 49, 55, 59, 69]) * 100,
    tagline: `A storefront template for a ${sells}, with quick view, wishlist and a slide-out bag`,
    description: `${name} is a complete shop front for a ${sells}. The demo store, ${brand}, sells ${products.length} products across ${cats.join(", ").toLowerCase()} — browse by category, search as you type, sort by price, and open any product in a quick-view window with a quantity picker.

The bag slides in from the side with quantity controls, a live subtotal and a short checkout form (name and phone) that validates before “placing” the order. Hearts save products to a wishlist counter. Prices are in ${cur === "$" ? "US dollars" : "Kenyan shillings"}.

It's front-end only — plain HTML, CSS and JavaScript in ${t.label} — so you can connect it to any backend or payment provider (Stripe Payment Links, Paystack, M-Pesa, Shopify Buy Button).`,
    features: ["Category filters, live search and price sorting", "Quick-view dialog with quantity picker", "Slide-out bag with quantities and subtotal", "Checkout form with validation", "Wishlist hearts with a counter", "Responsive two-column grid on phones"],
    included: INCLUDED, techStack: ["HTML", "CSS", "JavaScript"], tags: ["shop", "e-commerce", "store", ...sells.split(" ")], dependencies: 0,
    documentation: DOCS("## Products\nProducts live in the `P` array at the top of `script.js` (name, price, category). Load them from your catalogue API instead.\n\n## Payments\nThe checkout handler is the `#checkout` submit listener — call your payment provider there."),
    installation: STATIC_INSTALL, files: { "index.html": page(`${brand} — ${sells}`, t, body), "style.css": css, "script.js": js }, codeFiles: ["script.js", "index.html", "style.css"],
    checks: [{ do: "countMin", sel: ".p", n: products.length }, { do: "click", sel: "#cats .chip:nth-child(2)" }, { do: "countMax", sel: ".p", n: products.length - 1 }, { do: "click", sel: "#cats .chip" },
      { do: "click", sel: "[data-add]" }, { do: "text", sel: "#ccount", has: "1" }, { do: "click", sel: "#closecart" }, { do: "click", sel: "[data-qv]" }, { do: "visible", sel: "#qv[open]" }, { do: "click", sel: "#qp" }, { do: "click", sel: "#qadd" }, { do: "text", sel: "#ccount", has: "3" },
      { do: "fill", sel: "#search", value: "zzzz" }, { do: "visible", sel: "#empty" }],
  };
}

/* ═════════════════ MOBILE APP SCREENS ═════════════════ */
function mobile(f: string[], r: Rng, name: string): Omit<GeneratedProduct, "slug" | "name" | "category" | "batchGroup"> {
  const [, brand, does, screensRaw, itemsRaw] = f;
  const t = r.pick(THEMES); const screens = spl(screensRaw, ","); const items = kv(itemsRaw);
  const label: Record<string, string> = { home: "Home", detail: "Details", booking: "Book", wallet: "Wallet", stats: "Stats", chat: "Chat", player: "Player", map: "Map", profile: "Profile", checkout: "Checkout", feed: "Discover", tracker: "Today" };
  const phones = screens.map((s, pi) => `<div class="phone"><div class="notch"></div><div class="screen" data-phone="${pi}">${screens.map((sc) => `<section class="scr${sc === s ? " on" : ""}" data-s="${sc}">${screenHtml(sc, brand, items, r)}</section>`).join("")}</div><nav class="tabs">${screens.map((sc) => `<button class="${sc === s ? "on" : ""}" data-go="${sc}">${label[sc]}</button>`).join("")}</nav></div>`).join("");
  const body = `<main class="stage"><header class="intro"><h1>${esc(brand)}</h1><p class="muted">${esc(does[0].toUpperCase() + does.slice(1))} app — tap around, every phone is interactive.</p></header><div class="phones">${phones}</div></main>`;
  const css = BASE_CSS(t) + `body{min-height:100vh;background:radial-gradient(circle at 20% 10%,color-mix(in srgb,var(--a) 18%,transparent),transparent 40%),var(--bg)}.stage{padding:40px 20px}.intro{text-align:center;margin-bottom:28px}h1{font-size:40px}
.phones{display:flex;gap:36px;justify-content:center;flex-wrap:wrap}.phone{width:300px;height:620px;border-radius:46px;background:#0c0c0f;padding:12px;position:relative;box-shadow:0 30px 60px -30px rgba(0,0,0,.6);display:flex;flex-direction:column}
.notch{position:absolute;top:18px;left:50%;transform:translateX(-50%);width:90px;height:22px;border-radius:12px;background:#0c0c0f;z-index:3}.screen{flex:1;background:var(--surface);border-radius:34px 34px 0 0;overflow:hidden;position:relative}
.scr{position:absolute;inset:0;padding:48px 16px 16px;overflow-y:auto;display:none;flex-direction:column;gap:12px}.scr.on{display:flex;animation:in .3s ease}@keyframes in{from{opacity:0;transform:translateY(8px)}}
.tabs{display:flex;background:var(--surface);border-radius:0 0 34px 34px;border-top:1px solid var(--line);padding:8px 8px 14px}.tabs button{flex:1;border:0;background:none;font-size:12px;font-weight:700;color:var(--mute);padding:8px 0;cursor:pointer;border-radius:12px}.tabs .on{color:var(--a);background:color-mix(in srgb,var(--a) 12%,transparent)}
.scr h2{font-size:22px}.row{display:flex;gap:12px;align-items:center;padding:12px;border-radius:16px;background:var(--bg);cursor:pointer;border:0;text-align:left;width:100%}.row .th{width:46px;height:46px;border-radius:12px;flex:none}.row b{display:block;font-size:14px}.row small{color:var(--mute);font-size:12.5px}
.big{border-radius:22px;padding:20px;background:linear-gradient(135deg,var(--a),color-mix(in srgb,var(--a) 50%,var(--c)));color:var(--surface)}.big b{font-size:30px;display:block}.acts{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.acts button,.chipx{border:0;border-radius:14px;padding:12px 6px;background:var(--bg);font-weight:700;font-size:12.5px;cursor:pointer}
.chips{display:flex;gap:6px;flex-wrap:wrap}.chipx.on,.slot.on{background:var(--a);color:var(--surface)}.slots{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.slot{border:0;border-radius:12px;padding:10px 0;background:var(--bg);cursor:pointer;font-weight:600}
.cta{border:0;border-radius:16px;padding:14px;background:var(--a);color:var(--surface);font-weight:800;cursor:pointer;margin-top:auto}.ok{color:var(--a);font-weight:700;text-align:center;min-height:1.2em;font-size:14px}
.chart{display:flex;align-items:flex-end;gap:8px;height:140px;padding:10px;background:var(--bg);border-radius:16px}.chart i{flex:1;background:var(--a);border-radius:6px 6px 2px 2px;opacity:.85}.chart i.lo{opacity:.35}
.msgs{display:flex;flex-direction:column;gap:8px;flex:1}.msgs p{max-width:80%;padding:9px 13px;border-radius:16px;font-size:14px;background:var(--bg)}.msgs .me{align-self:flex-end;background:var(--a);color:var(--surface)}.send{display:flex;gap:6px}.send input{border-radius:99px;padding:10px 14px}.send button{border:0;border-radius:50%;width:42px;background:var(--a);color:var(--surface);cursor:pointer}
.art{aspect-ratio:1;border-radius:24px;background:conic-gradient(from 40deg,var(--a),var(--b),var(--c),var(--a))}.prog{height:6px;border-radius:9px;background:var(--line);overflow:hidden}.prog i{display:block;height:100%;background:var(--a);width:0}.ctrl{display:flex;justify-content:center;gap:18px;align-items:center}.ctrl button{border:0;background:var(--bg);border-radius:50%;width:46px;height:46px;cursor:pointer}.ctrl .pp{width:64px;height:64px;background:var(--a);color:var(--surface);font-size:20px}
.mapbox{flex:1;min-height:250px;border-radius:18px;background:var(--bg);position:relative;overflow:hidden}.pin{position:absolute;width:30px;height:30px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:var(--a);border:3px solid var(--surface);cursor:pointer}.pin.on{background:var(--b);z-index:2;width:38px;height:38px}
.avbig{width:84px;height:84px;border-radius:50%;background:linear-gradient(135deg,var(--a),var(--b));align-self:center}.set{display:flex;justify-content:space-between;align-items:center;padding:12px;border-radius:14px;background:var(--bg);font-size:14px}.sw{width:44px;height:26px;border-radius:99px;background:var(--line);position:relative;border:0;cursor:pointer}.sw:after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:left .2s}.sw.on{background:var(--a)}.sw.on:after{left:21px}
.ring{width:120px;height:120px;align-self:center}.task{display:flex;gap:10px;align-items:center;padding:12px;border-radius:14px;background:var(--bg);cursor:pointer;border:0;width:100%;text-align:left;font-size:14px}.task i{width:22px;height:22px;border-radius:7px;border:2px solid var(--line);flex:none;font-style:normal;display:grid;place-items:center;font-size:13px}.task.done i{background:var(--a);border-color:var(--a);color:var(--surface)}.task.done span{text-decoration:line-through;color:var(--mute)}
.card2{border-radius:18px;overflow:hidden;background:var(--bg)}.card2 .ph{height:120px}.card2 div{padding:12px;display:flex;justify-content:space-between;align-items:center}.like{border:0;background:var(--surface);border-radius:99px;padding:6px 10px;cursor:pointer}.like.on{color:#e11d48}.hero2{height:180px;border-radius:20px}
.qtyrow{display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--line);font-size:14px}.qtyrow button{width:28px;height:28px;border-radius:50%;border:1px solid var(--line);background:var(--surface);cursor:pointer}.tot{display:flex;justify-content:space-between;font-weight:800;font-size:17px}
`;
  const js = BASE_JS + `const ITEMS=${JSON.stringify(items)};
$$(".phone").forEach(ph=>{const go=s=>{ph.querySelectorAll(".scr").forEach(x=>x.classList.toggle("on",x.dataset.s===s));ph.querySelectorAll(".tabs button").forEach(b=>b.classList.toggle("on",b.dataset.go===s))};
ph.querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>go(b.dataset.go));
ph.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>{const i=+b.dataset.open;ph.querySelectorAll(".dt-title").forEach(t=>t.textContent=ITEMS[i].t);ph.querySelectorAll(".dt-sub").forEach(t=>t.textContent=ITEMS[i].d);if(ph.querySelector('[data-s="detail"]'))go("detail")});
ph.querySelectorAll(".chipx,.slot").forEach(b=>b.onclick=()=>b.parentElement.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b)));
ph.querySelectorAll(".cta[data-msg]").forEach(b=>b.onclick=()=>{b.parentElement.querySelector(".ok").textContent=b.dataset.msg});
ph.querySelectorAll(".send").forEach(f=>f.onsubmit=e=>{e.preventDefault();const i=f.querySelector("input");if(!i.value.trim())return;const m=f.previousElementSibling;m.insertAdjacentHTML("beforeend",'<p class="me"></p>');m.lastElementChild.textContent=i.value;i.value="";setTimeout(()=>{m.insertAdjacentHTML("beforeend","<p>Got it — thanks! 👍</p>");m.scrollTop=m.scrollHeight},700)});
ph.querySelectorAll(".pp").forEach(b=>{let on=false,p=0,t;b.onclick=()=>{on=!on;b.textContent=on?"❚❚":"▶";clearInterval(t);if(on)t=setInterval(()=>{p=(p+.5)%100;b.closest(".scr").querySelector(".prog i").style.width=p+"%"},100)}});
ph.querySelectorAll(".pin").forEach(pn=>pn.onclick=()=>{ph.querySelectorAll(".pin").forEach(x=>x.classList.toggle("on",x===pn));const i=+pn.dataset.i;pn.closest(".scr").querySelector(".mapinfo").innerHTML="<b>"+ITEMS[i].t+"</b><br><small>"+ITEMS[i].d+"</small>"});
ph.querySelectorAll(".sw").forEach(s=>s.onclick=()=>s.classList.toggle("on"));ph.querySelectorAll(".like").forEach(l=>l.onclick=()=>{l.classList.toggle("on");const n=l.querySelector("span");n.textContent=+n.textContent+(l.classList.contains("on")?1:-1)});
ph.querySelectorAll(".tasks").forEach(ts=>{const upd=()=>{const all=ts.querySelectorAll(".task").length,d=ts.querySelectorAll(".task.done").length;const c=ts.closest(".scr").querySelector(".ring circle.v");if(c)c.setAttribute("stroke-dasharray",(d/all*100)+" 100");const l=ts.closest(".scr").querySelector(".ringlabel");if(l)l.textContent=d+"/"+all};ts.querySelectorAll(".task").forEach(t=>t.onclick=()=>{t.classList.toggle("done");upd()});upd()});
ph.querySelectorAll(".qtyrow").forEach(row=>{const n=row.querySelector("span.n");row.querySelectorAll("button").forEach(b=>b.onclick=()=>{n.textContent=Math.max(0,+n.textContent+(b.textContent==="+"?1:-1));const scr=row.closest(".scr");let tot=0;scr.querySelectorAll(".qtyrow").forEach(r=>tot+=(+r.dataset.p)*(+r.querySelector("span.n").textContent));scr.querySelector(".tot b").textContent=tot.toLocaleString()})})});
`;
  const scrNames = screens.map((s) => label[s].toLowerCase()).join(", ");
  return {
    type: "app", priceUsd: r.pick([29, 35, 39, 45]) * 100,
    tagline: `${does[0].toUpperCase() + does.slice(1)} app screens — ${scrNames} — built in HTML and CSS`,
    description: `${name} is a set of interactive mobile app screens for a ${does} app, shown in three phone frames. The demo app, ${brand}, has ${screens.length} screens — ${scrNames} — and every phone has its own working tab bar, so you can tap through the whole flow.

The interactions are real: ${screens.map((s) => screenFeature(s)).join("; ")}.

**What it is (and isn't):** the screens are built in HTML, CSS and JavaScript at phone size — ideal as a clickable prototype, a mobile web app or a precise reference for building the native app in React Native, Flutter or Swift. It is not a compiled iOS or Android app.`,
    features: [...screens.map((s) => screenFeature(s)), "Three interactive phone frames with tab bars", `Styled in ${t.label}`, "No dependencies"],
    included: INCLUDED, techStack: ["HTML", "CSS", "JavaScript"], tags: ["mobile", "app", "prototype", ...does.split(" ")], dependencies: 0,
    documentation: DOCS("## Screens\nEach screen is a `<section class=\"scr\" data-s=\"…\">` inside every phone. Sample items are the `ITEMS` array in `script.js`.\n\n## Porting to native\nKeep the spacing and colour tokens from `:root`; each section maps to one native screen."),
    installation: STATIC_INSTALL, files: { "index.html": page(`${brand} — ${does} app`, t, body), "style.css": css, "script.js": js }, codeFiles: ["index.html", "script.js", "style.css"],
    checks: [{ do: "countMin", sel: ".phone", n: 3 }, ...mobileChecks(screens), { do: "click", sel: `.phone:first-child .tabs button[data-go='${screens[1]}']` }, { do: "visible", sel: `.phone:first-child .scr.on[data-s='${screens[1]}']` }],
  };
}
function screenFeature(s: string) {
  return ({ home: "a home list where tapping an item opens its details", detail: "a details screen with a call to action", booking: "date chips and time slots you can pick before confirming", wallet: "a balance card, quick actions and recent transactions", stats: "a weekly bar chart with a summary", chat: "a chat where you can type and send messages", player: "a player with play/pause and a moving progress bar", map: "a map with tappable pins", profile: "a profile with working settings switches", checkout: "a basket with quantity buttons and a live total", feed: "a feed with like buttons", tracker: "a checklist whose progress ring fills as you tick items" } as Record<string, string>)[s];
}
function mobileChecks(screens: string[]): Check[] {
  const s = screens[0]; const sel = `.phone:first-child .scr[data-s='${s}']`;
  const m: Record<string, Check[]> = {
    chat: [{ do: "fill", sel: `${sel} .send input`, value: "Hello" }, { do: "press", key: "Enter" }, { do: "text", sel: `${sel} .msgs`, has: "Hello" }],
    tracker: [{ do: "click", sel: `${sel} .task` }, { do: "countMin", sel: `${sel} .task.done`, n: 1 }],
    checkout: [{ do: "changed", sel: `${sel} .tot`, after: [{ do: "click", sel: `${sel} .qtyrow button:last-child` }] }],
    player: [{ do: "click", sel: `${sel} .pp` }, { do: "text", sel: `${sel} .pp`, has: "❚" }],
    map: [{ do: "click", sel: `${sel} .pin` }, { do: "countMin", sel: `${sel} .pin.on`, n: 1 }],
    booking: [{ do: "click", sel: `${sel} .slot` }, { do: "click", sel: `${sel} .cta` }, { do: "text", sel: `${sel} .ok`, has: "✓" }],
    profile: [{ do: "changed", sel: `${sel} .sw`, after: [{ do: "click", sel: `${sel} .sw` }] }],
    feed: [{ do: "click", sel: `${sel} .like` }, { do: "countMin", sel: `${sel} .like.on`, n: 1 }],
  };
  return m[s] ?? [{ do: "countMin", sel: `${sel} *`, n: 5 }];
}
function screenHtml(s: string, brand: string, items: { t: string; d: string }[], r: Rng): string {
  const th = (i: number) => `<span class="th" style="background:linear-gradient(135deg,hsl(${(i * 67) % 360} 65% 70%),hsl(${(i * 67 + 40) % 360} 60% 55%))"></span>`;
  const list = items.map((it, i) => `<button class="row" data-open="${i}">${th(i)}<span><b>${esc(it.t)}</b><small>${esc(it.d)}</small></span></button>`).join("");
  switch (s) {
    case "home": return `<small class="muted">Good morning</small><h2>${esc(brand)}</h2>${list}`;
    case "detail": return `<div class="hero2" style="background:linear-gradient(135deg,var(--a),var(--c))"></div><h2 class="dt-title">${esc(items[0].t)}</h2><p class="muted dt-sub">${esc(items[0].d)}</p><div class="chips"><span class="chipx on">Popular</span><span class="chipx">★ 4.8</span><span class="chipx">Verified</span></div><button class="cta" data-msg="Done! We'll send a confirmation.">Continue</button><p class="ok"></p>`;
    case "booking": return `<h2>Book</h2><p class="muted dt-title">${esc(items[0].t)}</p><div class="chips">${["Mon 16", "Tue 17", "Wed 18", "Thu 19"].map((d, i) => `<button class="chipx${i === 0 ? " on" : ""}">${d}</button>`).join("")}</div><div class="slots">${["08:00", "09:30", "11:00", "13:30", "15:00", "17:30"].map((x, i) => `<button class="slot${i === 1 ? " on" : ""}">${x}</button>`).join("")}</div><button class="cta" data-msg="Booked ✓ — see you there.">Confirm booking</button><p class="ok"></p>`;
    case "wallet": return `<div class="big"><small>Available balance</small><b>KES ${(r.int(12, 240) * 1000).toLocaleString()}</b></div><div class="acts"><button>Send</button><button>Top up</button><button>Pay bill</button></div><h2>Recent</h2>${list}`;
    case "stats": return `<h2>This week</h2><div class="chart">${[40, 65, 52, 80, 70, 92, 58].map((v, i) => `<i style="height:${v}%" class="${i === 6 ? "lo" : ""}"></i>`).join("")}</div><div class="acts">${items.slice(0, 3).map((it) => `<button><b>${esc(it.d.split(" ")[0])}</b><br><small>${esc(it.t)}</small></button>`).join("")}</div>`;
    case "chat": return `<h2>Messages</h2><div class="msgs"><p>Hi! 👋 How can we help?</p><p class="me">${esc(items[0].t)}?</p><p>${esc(items[0].d)}</p></div><form class="send"><input placeholder="Message" aria-label="Message"><button aria-label="Send">➤</button></form>`;
    case "player": return `<div class="art"></div><h2>${esc(items[0].t)}</h2><p class="muted">${esc(items[0].d)}</p><div class="prog"><i></i></div><div class="ctrl"><button aria-label="Previous">⏮</button><button class="pp" aria-label="Play">▶</button><button aria-label="Next">⏭</button></div>`;
    case "map": return `<h2>Nearby</h2><div class="mapbox"><svg viewBox="0 0 260 260" width="100%" height="100%" preserveAspectRatio="none"><path d="M0 180 L260 90 M70 0 L130 260 M0 60 L260 220" stroke="var(--line)" stroke-width="12"/></svg>${items.map((_, i) => `<span class="pin${i === 0 ? " on" : ""}" data-i="${i}" style="left:${15 + ((i * 53) % 65)}%;top:${15 + ((i * 37) % 60)}%"></span>`).join("")}</div><p class="mapinfo"><b>${esc(items[0].t)}</b><br><small>${esc(items[0].d)}</small></p>`;
    case "profile": return `<span class="avbig"></span><h2 style="text-align:center">${esc(String(gen(r, "person")))}</h2>${["Notifications", "Dark mode", "Location", "Weekly summary"].map((x, i) => `<div class="set"><span>${x}</span><button class="sw${i % 2 === 0 ? " on" : ""}" aria-label="Toggle ${x}"></button></div>`).join("")}`;
    case "checkout": { const priced = items.map((it) => ({ ...it, p: Number((it.d.match(/[\d,]+/) ?? ["500"])[0].replace(/,/g, "")) || 500 })); return `<h2>Your basket</h2>${priced.map((it, i) => `<div class="qtyrow" data-p="${it.p}"><span>${esc(it.t)}</span><span><button>−</button> <span class="n">${i < 2 ? 1 : 0}</span> <button>+</button></span></div>`).join("")}<p class="tot"><span>Total (KES)</span><b>${(priced[0].p + priced[1].p).toLocaleString()}</b></p><button class="cta" data-msg="Order placed ✓">Place order</button><p class="ok"></p>`; }
    case "feed": return `<h2>Discover</h2>${items.map((it, i) => `<div class="card2"><div class="ph" style="background:linear-gradient(135deg,hsl(${(i * 71) % 360} 60% 72%),hsl(${(i * 71 + 50) % 360} 55% 55%))"></div><div><span><b>${esc(it.t)}</b><br><small class="muted">${esc(it.d)}</small></span><button class="like" aria-label="Like">♥ <span>${r.int(3, 240)}</span></button></div></div>`).join("")}`;
    case "tracker": return `<h2>Today</h2><svg class="ring" viewBox="0 0 42 42"><circle cx="21" cy="21" r="15.9" fill="none" stroke="var(--line)" stroke-width="4"/><circle class="v" cx="21" cy="21" r="15.9" fill="none" stroke="var(--a)" stroke-width="4" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100" transform="rotate(-90 21 21)"/><text class="ringlabel" x="21" y="24" text-anchor="middle" font-size="8" font-weight="800" fill="var(--ink)">0/0</text></svg><div class="tasks">${items.map((it) => `<button class="task"><i>✓</i><span><b>${esc(it.t)}</b> · ${esc(it.d)}</span></button>`).join("")}</div>`;
  }
  return "";
}

/* ═════════════════ SAAS KITS ═════════════════ */
function kit(f: string[], r: Rng, name: string): Omit<GeneratedProduct, "slug" | "name" | "category" | "batchGroup"> {
  const [, brand, does, entity, plansRaw] = f;
  const t = r.pick(THEMES); const prices = plansRaw.split(",").map(Number);
  const records = Array.from({ length: 8 }, () => ({ name: `${entity[0].toUpperCase() + entity.slice(1)} ${gen(r, "id", entity.slice(0, 3).toUpperCase())}`, who: gen(r, "person"), date: gen(r, "date"), amount: r.int(20, 4000), status: r.pick(["Active", "Pending", "Completed", "Overdue"]) }));
  const members = Array.from({ length: 4 }, (_, i) => ({ n: String(gen(r, "person")), e: String(gen(r, "email")), role: ["Owner", "Admin", "Member", "Member"][i] }));
  const pages = ["Landing", "Sign up", "Dashboard", `${entity[0].toUpperCase() + entity.slice(1)}s`, "Billing", "Team", "Settings"];
  const body = `<header class="kitbar"><b>${esc(brand)}</b><nav id="tabs" role="tablist">${pages.map((p, i) => `<button role="tab" data-v="${i}" class="${i === 0 ? "on" : ""}">${esc(p)}</button>`).join("")}</nav></header>
<main>
<section data-p="0" class="on"><div class="land"><p class="eyebrow">${esc(does[0].toUpperCase() + does.slice(1))}</p><h1>${esc(brand)} makes ${esc(does)} effortless.</h1><p class="lead">Everything you need to manage every ${esc(entity)} in one place — on any device.</p><div class="row"><button class="btn" data-goto="1">Start free</button><button class="btn ghost" data-goto="2">See the dashboard</button></div>
<div class="feat">${[`Track every ${entity}`, "Reports in one click", "Invite your whole team", "Secure by default"].map((x, i) => `<div class="card"><span class="ic">${svgIcon(i)}</span><b>${esc(x)}</b></div>`).join("")}</div></div></section>
<section data-p="1"><form class="auth card" id="signup" novalidate><h2>Create your workspace</h2><label>Work e-mail<input type="email" id="su-email"></label><label>Password<input type="password" id="su-pass"></label><div class="meter"><i id="pw"></i></div><label>Workspace name<input id="su-ws" value="${esc(brand)} HQ"></label><button class="btn">Create workspace</button><p class="msg" role="status"></p></form></section>
<section data-p="2"><div class="kpis">${[[`${entity[0].toUpperCase() + entity.slice(1)}s this month`, r.int(80, 900)], ["Revenue", "$" + r.int(8, 90) + ",400"], ["Completion rate", r.int(70, 98) + "%"], ["Team members", members.length]].map(([l, v]) => `<div class="card"><small class="muted">${l}</small><b>${v}</b></div>`).join("")}</div><div class="card"><h3>Activity (last 14 days)</h3><div class="spark">${Array.from({ length: 14 }, (_, i) => `<i style="height:${25 + ((i * 41) % 70)}%"></i>`).join("")}</div></div></section>
<section data-p="3"><div class="card"><div class="tbar"><h3>All ${esc(entity)}s</h3><input id="rq" placeholder="Search ${esc(entity)}s" aria-label="Search records"></div><table><thead><tr><th>${esc(entity[0].toUpperCase() + entity.slice(1))}</th><th>Contact</th><th>Date</th><th>Amount</th><th>Status</th></tr></thead><tbody id="recs"></tbody></table></div></section>
<section data-p="4"><div class="plans">${["Free", "Pro", "Business"].map((n, i) => `<div class="card plan${i === 1 ? " cur" : ""}" data-plan="${n}"><h3>${n}</h3><b>$${prices[i]}</b><small class="muted">per month</small><button class="btn${i === 1 ? "" : " ghost"}">${i === 1 ? "Current plan" : "Switch"}</button></div>`).join("")}</div><div class="card"><h3>Invoices</h3><table><tbody>${["Dec 2026", "Nov 2026", "Oct 2026"].map((m) => `<tr><td>${m}</td><td>$${prices[1]}.00</td><td><span class="pill">Paid</span></td></tr>`).join("")}</tbody></table></div></section>
<section data-p="5"><div class="card"><h3>Team</h3><table><tbody id="team">${members.map((m) => `<tr><td><b>${esc(m.n)}</b><br><small class="muted">${esc(m.e)}</small></td><td>${m.role}</td></tr>`).join("")}</tbody></table><form id="invite" class="inv"><input type="email" id="inv-email" placeholder="colleague@company.com" aria-label="Invite by e-mail"><button class="btn">Invite</button></form><p class="msg" role="status"></p></div></section>
<section data-p="6"><form class="set card" id="settings"><h3>Workspace settings</h3><label>Workspace name<input value="${esc(brand)} HQ"></label><label>Time zone<select><option>Africa/Nairobi</option><option>Europe/London</option><option>America/New_York</option></select></label><label class="chk"><input type="checkbox" checked> Weekly summary e-mail</label><label class="chk"><input type="checkbox"> Two-factor sign-in for everyone</label><button class="btn">Save settings</button><p class="msg" role="status"></p></form></section>
</main>`;
  const css = BASE_CSS(t) + `.kitbar{display:flex;align-items:center;gap:24px;padding:12px 24px;background:var(--surface);border-bottom:1px solid var(--line);position:sticky;top:0;z-index:5;flex-wrap:wrap}.kitbar b{color:var(--a);font-size:18px}
#tabs{display:flex;gap:4px;background:var(--bg);padding:4px;border-radius:12px;overflow-x:auto}#tabs button{border:0;background:none;padding:7px 12px;border-radius:9px;font-weight:600;color:var(--mute);cursor:pointer;white-space:nowrap}#tabs .on{background:var(--surface);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.12)}
main{padding:36px 24px;max-width:1080px;margin:auto}main>section{display:none;padding:0;animation:in .3s}main>section.on{display:grid;gap:16px}@keyframes in{from{opacity:0;transform:translateY(6px)}}
.land{text-align:center;padding:40px 0}h1{font-size:clamp(34px,5vw,56px);max-width:800px;margin:0 auto}.lead{color:var(--mute);font-size:19px;margin:14px auto 26px;max-width:560px}.row{display:flex;gap:10px;justify-content:center}
.feat{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:40px;text-align:left}.ic{display:inline-grid;place-items:center;width:40px;height:40px;border-radius:12px;background:color-mix(in srgb,var(--a) 15%,transparent);color:var(--a);margin-bottom:10px}.feat b{display:block}
.auth,.set{max-width:440px;margin:auto;display:grid;gap:14px;width:100%}.meter{height:6px;border-radius:9px;background:var(--line);overflow:hidden}.meter i{display:block;height:100%;width:0;background:var(--a);transition:width .3s}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.kpis b{display:block;font-size:26px}.spark{display:flex;align-items:flex-end;gap:6px;height:160px;margin-top:12px}.spark i{flex:1;background:var(--a);border-radius:5px 5px 0 0;opacity:.85}
.tbar{display:flex;justify-content:space-between;gap:12px;margin-bottom:12px}.tbar input{max-width:260px}table{width:100%;border-collapse:collapse;font-size:14px}th,td{text-align:left;padding:11px 8px;border-bottom:1px solid var(--line)}th{color:var(--mute);font-weight:600;font-size:13px}
.pill{font-size:12px;font-weight:700;padding:2px 9px;border-radius:99px;background:color-mix(in srgb,var(--a) 18%,transparent)}.plans{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.plan{display:grid;gap:6px}.plan b{font-size:34px}.plan.cur{border:2px solid var(--a)}
.inv{display:grid;grid-template-columns:1fr auto;gap:8px;margin-top:14px}.chk{display:flex;align-items:center;gap:10px;font-weight:500}.chk input{width:auto}
@media (max-width:800px){.feat,.kpis{grid-template-columns:1fr 1fr}.plans{grid-template-columns:1fr}}
`;
  const js = BASE_JS + `const R=${JSON.stringify(records)};
const show=v=>{$$("#tabs button").forEach(b=>b.classList.toggle("on",b.dataset.v==v));$$("main>section").forEach(s=>s.classList.toggle("on",s.dataset.p==v))};
$$("#tabs button").forEach(b=>b.onclick=()=>show(b.dataset.v));$$("[data-goto]").forEach(b=>b.onclick=()=>show(b.dataset.goto));
$("#su-pass").oninput=e=>{const v=e.target.value;let s=0;if(v.length>=8)s++;if(v.length>=12)s++;if(/\\d/.test(v))s++;if(/[^a-z0-9]/i.test(v))s++;$("#pw").style.width=s*25+"%"};
$("#signup").onsubmit=e=>{e.preventDefault();if(!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test($("#su-email").value))return formMsg(e.target,false,"Enter a valid work e-mail.");if($("#su-pass").value.length<8)return formMsg(e.target,false,"Use at least 8 characters for your password.");formMsg(e.target,true,"Workspace created — taking you to your dashboard…");setTimeout(()=>show(2),900)};
let rq="";function recs(){$("#recs").innerHTML=R.filter(r=>(r.name+r.who).toLowerCase().includes(rq)).map(r=>"<tr><td><b>"+r.name+"</b></td><td>"+r.who+"</td><td>"+r.date+"</td><td>$"+r.amount.toLocaleString()+'</td><td><span class="pill">'+r.status+"</span></td></tr>").join("")||'<tr><td colspan="5">No matches</td></tr>'}$("#rq").oninput=e=>{rq=e.target.value.toLowerCase();recs()};recs();
$$(".plan button").forEach(b=>b.onclick=()=>{$$(".plan").forEach(p=>{const cur=p===b.parentElement;p.classList.toggle("cur",cur);p.querySelector("button").textContent=cur?"Current plan":"Switch";p.querySelector("button").className="btn"+(cur?"":" ghost")})});
$("#invite").onsubmit=e=>{e.preventDefault();const v=$("#inv-email").value.trim();const box=e.target.parentElement;if(!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(v))return formMsg(box,false,"Enter a valid e-mail to invite.");$("#team").insertAdjacentHTML("beforeend",'<tr><td><b></b><br><small class="muted">Invitation sent</small></td><td>Member</td></tr>');$("#team").lastElementChild.querySelector("b").textContent=v;$("#inv-email").value="";formMsg(box,true,"Invitation sent to "+v)};
$("#settings").onsubmit=e=>{e.preventDefault();formMsg(e.target,true,"Settings saved.")};
`;
  return {
    type: "template", priceUsd: r.pick([89, 99, 119, 129]) * 100,
    tagline: `A ${does} SaaS kit — landing page, sign-up, dashboard, ${entity} list, billing, team and settings`,
    description: `${name} is the front end of a ${does} product in one consistent design: seven screens you'd otherwise design one by one. The demo brand is ${brand}.

What works in the demo: the marketing page links into the app; sign-up checks the e-mail and shows a password-strength meter; the dashboard shows KPIs and activity; the ${entity} list can be searched; billing lets you switch plans ($${prices.join(" / $")} per month) and lists invoices; the team page invites people by e-mail and adds them to the list; settings save with a confirmation.

It's plain HTML, CSS and JavaScript in ${t.label}. Each screen is one \`<section>\`, so you can split them into pages or components in any framework.`,
    features: ["7 screens: landing, sign-up, dashboard, records, billing, team, settings", "Sign-up validation with a password-strength meter", `Searchable ${entity} table`, "Plan switching and invoice history", "Team invitations that update the member list", "Settings form with toggles and save confirmation"],
    included: INCLUDED, techStack: ["HTML", "CSS", "JavaScript"], tags: ["saas", "kit", "starter", ...does.split(" ")], dependencies: 0,
    documentation: DOCS("## Screens\nEach screen is a `<section data-p=\"n\">`; the tab bar switches between them (`show(n)` in `script.js`).\n\n## Data\nTable rows are the `R` array in `script.js`."),
    installation: STATIC_INSTALL, files: { "index.html": page(`${brand} — ${does}`, t, body), "style.css": css, "script.js": js }, codeFiles: ["index.html", "script.js", "style.css"],
    checks: [{ do: "click", sel: "#tabs button[data-v='1']" }, { do: "click", sel: "#signup .btn" }, { do: "text", sel: "#signup .msg", has: "valid" }, { do: "click", sel: "#tabs button[data-v='3']" }, { do: "countMin", sel: "#recs tr", n: 8 },
      { do: "click", sel: "#tabs button[data-v='5']" }, { do: "fill", sel: "#inv-email", value: "new.person@example.com" }, { do: "click", sel: "#invite .btn" }, { do: "text", sel: "#team", has: "new.person@example.com" },
      { do: "click", sel: "#tabs button[data-v='4']" }, { do: "click", sel: ".plan[data-plan='Business'] button" }, { do: "countMin", sel: ".plan.cur[data-plan='Business']", n: 1 }],
  };
}

export function buildOthers(): GeneratedProduct[] {
  const lines = fs.readFileSync(path.resolve("scripts/catalog/specs-others.txt"), "utf8").split("\n").filter((l) => l.trim() && !l.startsWith("#"));
  const cat: Record<string, string> = { landing: "landing-pages", site: "website-templates", shop: "ecommerce", mobile: "mobile-apps", kit: "complete-kits" };
  return lines.map((line, i) => {
    const f = line.split("|");
    const r = rng(`other-${i}-${f[1]}`);
    const name = coinName(r);
    const fn = { landing, site, shop, mobile, kit }[f[0] as "landing"];
    const p = fn(f, r, name);
    return { ...p, slug: slugOf(name), name, category: cat[f[0]], batchGroup: cat[f[0]] };
  });
}
