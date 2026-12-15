/**
 * Dashboard engine: turns a compact domain spec into a complete, working single-page
 * dashboard (HTML + CSS + JS, no dependencies) with KPIs, an SVG chart, a side panel,
 * a searchable/sortable table, theme switch and a responsive layout.
 */
import { esc, gen, rng, themeVars, THEMES, type Rng, type Theme } from "../kit";

export type Col = [label: string, kind: string, arg?: string];
export type DashSpec = {
  category: string; subject: string; audience: string; currency?: "$" | "KES" | "€" | "£";
  nav: string[]; kpis: [string, "m" | "c" | "p" | "d", number][];
  chart: { title: string; series: string[] };
  table: { title: string; cols: Col[] };
  panel: { kind: "donut" | "bars" | "funnel" | "activity" | "gauge" | "calendar" | "kanban"; title: string; items: string[] };
};

const LAYOUTS = ["sidebar", "topnav", "rail"] as const;
const CHARTS = ["line", "area", "bars", "stacked"] as const;

export function buildDashboard(slug: string, spec: DashSpec, r: Rng = rng(slug)) {
  const theme: Theme = r.pick(THEMES);
  const layout = r.pick(LAYOUTS);
  const chart = spec.chart.series.length > 1 ? r.pick(CHARTS) : r.pick(["line", "area", "bars"] as const);
  const cur = spec.currency ?? "$";
  const rows = Array.from({ length: 12 }, () => spec.table.cols.map(([, kind, arg]) => gen(r, kind, arg)));
  const panelData = spec.panel.items.map((label) => ({ label, value: r.int(8, 95), extra: gen(r, "person"), time: gen(r, "time") }));
  const kanban = spec.panel.kind === "kanban" ? spec.panel.items.map((stage) => ({ stage, cards: Array.from({ length: r.int(2, 3) }, () => ({ title: `${gen(r, "company")}`, sub: gen(r, "person"), value: r.int(800, 48000) })) })) : [];
  const data = {
    title: spec.subject, currency: cur, chartType: chart, layout,
    kpis: spec.kpis.map(([label, kind, base]) => ({ label, kind, base, delta: (r.int(-40, 160) / 10) })),
    chart: { title: spec.chart.title, series: spec.chart.series },
    table: { title: spec.table.title, cols: spec.table.cols.map((c) => ({ label: c[0], kind: c[1] })), rows },
    panel: { kind: spec.panel.kind, title: spec.panel.title, items: panelData, kanban },
    seed: r.int(1, 99999),
  };
  const brand = spec.subject.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const navHtml = spec.nav.map((n, i) => `<a href="#" class="${i === 0 ? "on" : ""}" data-icon="${esc(n[0])}"><span>${esc(n)}</span></a>`).join("");
  const html = `<!doctype html>
<html lang="en" data-mode="${theme.mode}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,">
<title>${esc(spec.subject)} dashboard</title>
<link rel="stylesheet" href="style.css">
</head>
<body class="layout-${layout}">
<aside class="side" id="side">
  <div class="brand"><span class="logo">${esc(brand)}</span><b>${esc(spec.subject)}</b></div>
  <nav>${navHtml}</nav>
  <div class="me"><span class="avatar">${esc(gen(r, "person").toString().split(" ").map((x) => x[0]).join(""))}</span><div><b>${esc(gen(r, "person"))}</b><small>${esc(spec.audience)}</small></div></div>
</aside>
<main>
  <header class="top">
    <button class="burger" id="burger" aria-label="Open menu">☰</button>
    <div><h1>${esc(spec.nav[0])}</h1><p>${esc(spec.subject)} · updated just now</p></div>
    <div class="tools">
      <div class="range" role="tablist" aria-label="Date range"><button data-r="7">7D</button><button data-r="30" class="on">30D</button><button data-r="90">90D</button></div>
      <button class="mode" id="mode" aria-label="Switch light or dark">◐</button>
    </div>
  </header>
  <section class="kpis" id="kpis"></section>
  <section class="grid">
    <div class="card chart"><div class="ch"><h2>${esc(spec.chart.title)}</h2><div class="legend" id="legend"></div></div><svg id="chart" viewBox="0 0 640 240" preserveAspectRatio="none" role="img" aria-label="${esc(spec.chart.title)} chart"></svg><div class="xlab" id="xlab"></div></div>
    <div class="card panel"><h2>${esc(spec.panel.title)}</h2><div id="panel"></div></div>
  </section>
  <section class="card">
    <div class="ch"><h2>${esc(spec.table.title)}</h2><input id="q" placeholder="Search…" aria-label="Search ${esc(spec.table.title)}"></div>
    <div class="tw"><table id="tbl"><thead></thead><tbody></tbody></table></div>
    <p class="count" id="count"></p>
  </section>
</main>
<script src="script.js"></script>
</body>
</html>
`;
  const css = `:root{${themeVars(theme)}}
[data-mode="${theme.mode === "light" ? "dark" : "light"}"]{${theme.mode === "light"
    ? "--bg:#0e1116;--surface:#171b22;--ink:#e9edf3;--mute:#8d96a5;--line:#262c36"
    : "--bg:#f4f5f7;--surface:#ffffff;--ink:#151922;--mute:#667085;--line:#e4e7ec"}}
*{box-sizing:border-box;margin:0}
body{font:14px/1.5 var(--font);background:var(--bg);color:var(--ink);min-height:100vh;display:grid;transition:background .3s,color .3s}
.layout-sidebar{grid-template-columns:232px 1fr}.layout-rail{grid-template-columns:76px 1fr}.layout-topnav{grid-template-rows:auto 1fr}
.side{background:var(--surface);border-right:1px solid var(--line);padding:20px 14px;display:flex;flex-direction:column;gap:22px;position:sticky;top:0;height:100vh}
.brand{display:flex;align-items:center;gap:10px;font-size:15px}.logo{width:34px;height:34px;border-radius:calc(var(--r) - 4px);background:var(--a);color:var(--surface);display:grid;place-items:center;font-weight:800;font-size:13px;flex:none}
nav{display:flex;flex-direction:column;gap:2px}nav a{color:var(--mute);text-decoration:none;padding:9px 12px;border-radius:calc(var(--r) - 4px);display:flex;align-items:center;gap:10px}
nav a:before{content:attr(data-icon);width:22px;height:22px;border-radius:7px;background:var(--line);display:grid;place-items:center;font-size:11px;font-weight:700;flex:none}
nav a.on,nav a:hover{background:color-mix(in srgb,var(--a) 14%,transparent);color:var(--ink)}nav a.on:before{background:var(--a);color:var(--surface)}
.me{margin-top:auto;display:flex;gap:10px;align-items:center;font-size:12.5px}.me small{display:block;color:var(--mute)}.avatar{width:34px;height:34px;border-radius:50%;background:var(--b);color:#111;display:grid;place-items:center;font-weight:700;font-size:12px;flex:none}
.layout-rail .brand b,.layout-rail nav span,.layout-rail .me div{display:none}.layout-rail nav a{justify-content:center;padding:9px 0}
.layout-topnav .side{position:static;height:auto;flex-direction:row;align-items:center;border-right:0;border-bottom:1px solid var(--line);padding:12px 24px}.layout-topnav nav{flex-direction:row}.layout-topnav nav a:before{display:none}.layout-topnav .me{margin:0 0 0 auto}
main{padding:24px 28px;display:grid;gap:18px;align-content:start;min-width:0}
.top{display:flex;align-items:center;gap:14px;flex-wrap:wrap}.top h1{font-size:24px;letter-spacing:-.02em}.top p{color:var(--mute);font-size:13px}.tools{margin-left:auto;display:flex;gap:8px}
.burger{display:none}.burger,.mode{border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:10px;width:38px;height:36px;cursor:pointer;font-size:16px}
.range{display:flex;background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:3px;gap:2px}.range button{border:0;background:none;color:var(--mute);font:inherit;font-weight:600;padding:5px 11px;border-radius:7px;cursor:pointer}.range .on{background:var(--ink);color:var(--surface)}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}.kpi{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:16px;display:grid;gap:3px}
.kpi span{color:var(--mute);font-size:12.5px}.kpi strong{font-size:23px;letter-spacing:-.02em;font-variant-numeric:tabular-nums}.kpi em{font-style:normal;font-size:12px;font-weight:700}.up{color:var(--a)}.down{color:#e5484d}
.grid{display:grid;grid-template-columns:1.7fr 1fr;gap:14px}.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:18px;min-width:0}
.ch{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}h2{font-size:15px}.legend{display:flex;gap:12px;font-size:12px;color:var(--mute)}.legend i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:5px}
#chart{width:100%;height:240px;display:block;overflow:visible}.xlab{display:flex;justify-content:space-between;color:var(--mute);font-size:11px;margin-top:6px}
.panel h2{margin-bottom:14px}.bar-row{display:grid;grid-template-columns:1fr auto;gap:5px;margin-bottom:12px;font-size:13px}.bar-row i{grid-column:1/-1;height:7px;border-radius:9px;background:var(--line);position:relative;overflow:hidden}.bar-row i:after{content:"";position:absolute;inset:0;width:var(--w);background:var(--a);border-radius:9px;animation:grow .9s ease both}
@keyframes grow{from{width:0}}.funnel div{margin:0 auto 8px;padding:9px 12px;border-radius:9px;background:color-mix(in srgb,var(--a) 22%,transparent);display:flex;justify-content:space-between;font-size:13px;transition:width .6s}
.act{list-style:none;padding:0;display:grid;gap:12px}.act li{display:grid;grid-template-columns:10px 1fr auto;gap:10px;font-size:13px;align-items:start}.act li:before{content:"";width:9px;height:9px;border-radius:50%;background:var(--a);margin-top:5px}.act small{color:var(--mute)}
.cal{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;font-size:11.5px;text-align:center}.cal b{color:var(--mute);font-weight:600}.cal span{padding:6px 0;border-radius:7px}.cal .ev{background:color-mix(in srgb,var(--a) 22%,transparent);font-weight:700}.cal .today{background:var(--a);color:var(--surface)}
.kb{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(120px,1fr);gap:8px;overflow-x:auto}.kb section{background:var(--bg);border-radius:10px;padding:8px;min-height:180px}.kb h3{font-size:12px;color:var(--mute);margin-bottom:6px}.kb .kc{background:var(--surface);border:1px solid var(--line);border-radius:9px;padding:8px;margin-bottom:6px;font-size:12px;cursor:grab}.kb .over{outline:2px dashed var(--a)}
.legend-list{list-style:none;padding:0;display:grid;gap:6px;font-size:12.5px;margin-top:10px}.legend-list li{display:flex;justify-content:space-between}
input{border:1px solid var(--line);background:var(--bg);color:var(--ink);border-radius:9px;padding:8px 11px;font:inherit;min-width:0}
.tw{overflow-x:auto}table{width:100%;border-collapse:collapse;font-size:13px}th{text-align:left;color:var(--mute);font-weight:600;font-size:12px;padding:9px 8px;border-bottom:1px solid var(--line);cursor:pointer;white-space:nowrap;user-select:none}th:after{content:" ↕";opacity:.35}
td{padding:10px 8px;border-bottom:1px solid var(--line);white-space:nowrap}tr:hover td{background:color-mix(in srgb,var(--a) 5%,transparent)}.num{text-align:right;font-variant-numeric:tabular-nums}
.pill{font-size:11.5px;font-weight:700;padding:2px 9px;border-radius:99px;background:color-mix(in srgb,var(--c) 18%,transparent);color:var(--ink)}.pill.p0{background:color-mix(in srgb,var(--a) 20%,transparent)}.pill.p1{background:color-mix(in srgb,var(--b) 25%,transparent)}
.count{color:var(--mute);font-size:12px;margin-top:10px}
@media (max-width:980px){.kpis{grid-template-columns:1fr 1fr}.grid{grid-template-columns:1fr}}
@media (max-width:720px){body,.layout-sidebar,.layout-rail{grid-template-columns:1fr}.side{position:fixed;z-index:5;left:0;top:0;width:250px;transform:translateX(-100%);transition:transform .3s;flex-direction:column!important;height:100vh!important;align-items:stretch!important}.side.open{transform:none}
.layout-rail .brand b,.layout-rail nav span,.layout-rail .me div{display:initial}.layout-topnav nav{flex-direction:column}.burger{display:block}main{padding:16px}.tools{width:100%;margin:0}.range{flex:1}.range button{flex:1}}
`;
  const js = `const D=${JSON.stringify(data)};
const $=s=>document.querySelector(s);
const fmt=(v,k)=>k==="m"?(D.currency==="KES"?"KES ":D.currency)+Math.round(v).toLocaleString():k==="p"?v.toFixed(1)+"%":k==="d"?(v>=1440?Math.round(v/1440)+" days":v>=120?(v/60).toFixed(1)+" h":Math.round(v)+" min"):Math.round(v).toLocaleString();
function rand(seed){return()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646}}
function kpis(range){const f=range/30;$("#kpis").innerHTML=D.kpis.map((k,i)=>{const v=k.kind==="p"||k.kind==="d"?k.base:k.base*f;const up=k.delta>=0;return '<article class="kpi"><span>'+k.label+'</span><strong data-v="'+v+'" data-k="'+k.kind+'">'+fmt(0,k.kind)+'</strong><em class="'+(up?"up":"down")+'">'+(up?"▲ ":"▼ ")+Math.abs(k.delta)+'% vs last period</em></article>'}).join("");
document.querySelectorAll(".kpi strong").forEach(el=>{const end=+el.dataset.v,k=el.dataset.k;let t0;const step=t=>{t0??=t;const p=Math.min(1,(t-t0)/800);el.textContent=fmt(end*(1-Math.pow(1-p,3)),k);if(p<1)requestAnimationFrame(step)};requestAnimationFrame(step)})}
const COLORS=["var(--a)","var(--b)","var(--c)"];
function chart(range){const n=range===7?7:range===30?15:18,rnd=rand(D.seed+range),svg=$("#chart"),W=640,H=240;
const series=D.chart.series.map((s,i)=>{let v=40+rnd()*30;return Array.from({length:n},()=>(v=Math.max(8,Math.min(100,v+(rnd()-.42)*18)))*(1-i*.28))});
const max=Math.max(...series.flat(),1)*(D.chartType==="stacked"?series.length*.8:1.1);let out="";
for(let g=0;g<5;g++){const y=H-g*H/4;out+='<line x1="0" x2="'+W+'" y1="'+y+'" y2="'+y+'" stroke="var(--line)"/>'}
if(D.chartType==="bars"||D.chartType==="stacked"){const bw=W/n;series.forEach((s,si)=>s.forEach((v,i)=>{let base=0;if(D.chartType==="stacked")for(let k=0;k<si;k++)base+=series[k][i];
const h=v/max*H,w=D.chartType==="stacked"?bw*.6:bw*.7/series.length,x=i*bw+(D.chartType==="stacked"?bw*.2:bw*.15+si*w),y=H-(base/max*H)-h;
out+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="3" fill="'+COLORS[si]+'"><title>'+D.chart.series[si]+": "+Math.round(v)+'</title><animate attributeName="height" from="0" to="'+h+'" dur=".6s"/><animate attributeName="y" from="'+(y+h)+'" to="'+y+'" dur=".6s"/></rect>'}))}
else series.forEach((s,si)=>{const pts=s.map((v,i)=>[i/(n-1)*W,H-v/max*H]);const d=pts.map((p,i)=>(i?"L":"M")+p[0].toFixed(1)+" "+p[1].toFixed(1)).join(" ");
if(D.chartType==="area")out+='<path d="'+d+' L'+W+' '+H+' L0 '+H+' Z" fill="'+COLORS[si]+'" opacity=".16"/>';
out+='<path d="'+d+'" fill="none" stroke="'+COLORS[si]+'" stroke-width="2.5" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"><animate attributeName="stroke-dashoffset" to="0" dur=".9s" fill="freeze"/></path>'});
svg.innerHTML=out;$("#legend").innerHTML=D.chart.series.map((s,i)=>'<span><i style="background:'+COLORS[i]+'"></i>'+s+'</span>').join("");
const labels=range===7?["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]:range===30?["Wk 1","Wk 2","Wk 3","Wk 4"]:["Month 1","Month 2","Month 3"];$("#xlab").innerHTML=labels.map(l=>"<span>"+l+"</span>").join("")}
function panel(){const p=D.panel,el=$("#panel"),total=p.items.reduce((a,b)=>a+b.value,0);
if(p.kind==="bars")el.innerHTML=p.items.map(it=>'<div class="bar-row"><span>'+it.label+'</span><b>'+it.value+'%</b><i style="--w:'+it.value+'%"></i></div>').join("");
if(p.kind==="funnel"){const s=[...p.items].sort((a,b)=>b.value-a.value);el.innerHTML='<div class="funnel">'+s.map((it,i)=>'<div style="width:'+(100-i*14)+'%"><span>'+it.label+'</span><b>'+(it.value*37).toLocaleString()+'</b></div>').join("")+'</div>'}
if(p.kind==="activity")el.innerHTML='<ul class="act">'+p.items.map(it=>'<li><span><b>'+it.extra+'</b> '+it.label.toLowerCase()+'</span><small>'+it.time+'</small></li>').join("")+'</ul>';
if(p.kind==="donut"||p.kind==="gauge"){let a=0,arcs="";const R=60,C=2*Math.PI*R;
if(p.kind==="donut")p.items.forEach((it,i)=>{const f=it.value/total;arcs+='<circle r="'+R+'" cx="80" cy="80" fill="none" stroke="'+["var(--a)","var(--b)","var(--c)","var(--mute)","var(--line)"][i%5]+'" stroke-width="22" stroke-dasharray="'+(f*C)+' '+C+'" stroke-dashoffset="'+(-a*C)+'" transform="rotate(-90 80 80)"/>';a+=f});
else{const v=p.items[0].value;arcs='<path d="M20 80 A60 60 0 0 1 140 80" fill="none" stroke="var(--line)" stroke-width="16" stroke-linecap="round"/><path d="M20 80 A60 60 0 0 1 140 80" fill="none" stroke="var(--a)" stroke-width="16" stroke-linecap="round" pathLength="100" stroke-dasharray="'+v+' 100"/><text x="80" y="76" text-anchor="middle" font-size="24" font-weight="800" fill="var(--ink)">'+v+'%</text><text x="80" y="96" text-anchor="middle" font-size="11" fill="var(--mute)">'+p.items[0].label+'</text>'}
el.innerHTML='<svg viewBox="0 0 160 '+(p.kind==="gauge"?110:160)+'" style="width:100%;max-height:200px">'+arcs+'</svg><ul class="legend-list">'+p.items.slice(p.kind==="gauge"?1:0).map((it,i)=>'<li><span>'+it.label+'</span><b>'+(p.kind==="donut"?Math.round(it.value/total*100)+"%":it.value+"%")+'</b></li>').join("")+'</ul>'}
if(p.kind==="calendar"){const days=["M","T","W","T","F","S","S"];let h=days.map(d=>"<b>"+d+"</b>").join("");const ev=new Set(p.items.map(it=>it.value%28+1));for(let i=1;i<=30;i++)h+='<span class="'+(i===16?"today":ev.has(i)?"ev":"")+'" title="'+(ev.has(i)?p.items.find(it=>it.value%28+1===i).label:"")+'">'+i+'</span>';el.innerHTML='<div class="cal">'+h+'</div><ul class="act" style="margin-top:14px">'+p.items.slice(0,3).map(it=>'<li><span>'+it.label+'</span><small>'+it.time+'</small></li>').join("")+'</ul>'}
if(p.kind==="kanban"){el.innerHTML='<div class="kb">'+p.kanban.map((c,ci)=>'<section data-c="'+ci+'"><h3>'+c.stage+' · '+c.cards.length+'</h3>'+c.cards.map((k,ki)=>'<div class="kc" draggable="true" data-c="'+ci+'" data-k="'+ki+'"><b>'+k.title+'</b><br><small>'+k.sub+'</small></div>').join("")+'</section>').join("")+'</div>';
el.querySelectorAll(".kc").forEach(k=>k.addEventListener("dragstart",e=>e.dataTransfer.setData("text",k.dataset.c+":"+k.dataset.k)));
el.querySelectorAll(".kb section").forEach(s=>{s.addEventListener("dragover",e=>{e.preventDefault();s.classList.add("over")});s.addEventListener("dragleave",()=>s.classList.remove("over"));s.addEventListener("drop",e=>{e.preventDefault();const[c,k]=e.dataTransfer.getData("text").split(":").map(Number);const card=p.kanban[c].cards.splice(k,1)[0];p.kanban[+s.dataset.c].cards.push(card);panel()})})}}
let sortCol=-1,asc=true,q="";
function table(){const T=D.table;$("#tbl thead").innerHTML="<tr>"+T.cols.map((c,i)=>'<th data-i="'+i+'" class="'+(["money","int","pct","rating"].includes(c.kind)?"num":"")+'">'+c.label+"</th>").join("")+"</tr>";
let rows=T.rows.filter(r=>r.join(" ").toLowerCase().includes(q));if(sortCol>=0)rows=[...rows].sort((a,b)=>(a[sortCol]>b[sortCol]?1:-1)*(asc?1:-1));
const statusSets=T.cols.map((c,i)=>c.kind==="status"?[...new Set(T.rows.map(r=>r[i]))]:null);
$("#tbl tbody").innerHTML=rows.map(r=>"<tr>"+r.map((v,i)=>{const k=T.cols[i].kind;if(k==="status")return '<td><span class="pill p'+statusSets[i].indexOf(v)%3+'">'+v+"</span></td>";if(k==="money")return '<td class="num">'+fmt(v,"m")+"</td>";if(k==="pct")return '<td class="num">'+v+"%</td>";if(["int","rating"].includes(k))return '<td class="num">'+v+"</td>";return "<td>"+v+"</td>"}).join("")+"</tr>").join("")||'<tr><td colspan="9">No matches</td></tr>';
$("#count").textContent=rows.length+" of "+T.rows.length+" shown";document.querySelectorAll("th").forEach(th=>th.onclick=()=>{const i=+th.dataset.i;asc=sortCol===i?!asc:true;sortCol=i;table()})}
$("#q").addEventListener("input",e=>{q=e.target.value.toLowerCase();table()});
document.querySelectorAll(".range button").forEach(b=>b.onclick=()=>{document.querySelectorAll(".range button").forEach(x=>x.classList.toggle("on",x===b));kpis(+b.dataset.r);chart(+b.dataset.r)});
$("#mode").onclick=()=>{const h=document.documentElement;h.dataset.mode=h.dataset.mode==="dark"?"light":"dark"};
$("#burger").onclick=e=>{e.stopPropagation();$("#side").classList.toggle("open")};document.addEventListener("click",e=>{if(!e.target.closest("#side"))$("#side").classList.remove("open")});
kpis(30);chart(30);panel();table();
`;
  const panelWord: Record<string, string> = {
    donut: "a donut breakdown", bars: "progress bars", funnel: "a conversion funnel", activity: "a live activity feed",
    gauge: "a gauge", calendar: "a month calendar with events", kanban: "a drag-and-drop board",
  };
  const chartWord = { line: "line chart", area: "area chart", bars: "bar chart", stacked: "stacked bar chart" }[chart];
  const features = [
    `Four KPI cards (${spec.kpis.map((k) => k[0]).join(", ")}) that count up on load`,
    `SVG ${chartWord} of “${spec.chart.title}” with 7 / 30 / 90-day ranges`,
    `${spec.panel.title} shown as ${panelWord[spec.panel.kind]}`,
    `Searchable, sortable “${spec.table.title}” table with status badges`,
    `${layout === "sidebar" ? "Sidebar" : layout === "rail" ? "Compact icon-rail" : "Top-bar"} navigation that becomes a slide-out menu on phones`,
    `Light and dark mode switch (ships in ${theme.label}, ${theme.mode} by default)`,
    "No dependencies — plain HTML, CSS and JavaScript",
  ];
  const firstCell = rows.map((rw) => String(rw[0])).find((v) => rows.filter((x) => x.join(" ").toLowerCase().includes(v.toLowerCase())).length < rows.length) ?? String(rows[0][0]);
  return { firstCell, theme, layout, chart, features, files: { "index.html": html, "style.css": css, "script.js": js }, chartWord, panelWord: panelWord[spec.panel.kind] };
}
