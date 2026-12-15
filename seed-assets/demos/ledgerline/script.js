const tx=[["Northwind Cloud","Infrastructure","Jun 14",-2840],["Kito Design Co.","Contractors","Jun 13",-1650],["Invoice #1043 — Halden","Revenue","Jun 13",12400],["Payroll","People","Jun 12",-38200],["Invoice #1042 — Brightway","Revenue","Jun 11",8900],["Adwave","Marketing","Jun 10",-3120],["Office lease","Operations","Jun 08",-4500],["Invoice #1041 — Mosaic","Revenue","Jun 07",15750]];
const fmt=n=>(n<0?"−":"+")+"$"+Math.abs(n).toLocaleString();
function render(f=""){document.querySelector("#tx tbody").innerHTML=tx.filter(t=>(t[0]+t[1]).toLowerCase().includes(f)).map(t=>`<tr><td>${t[0]}</td><td><span class="pill">${t[1]}</span></td><td>${t[2]}</td><td class="r" style="color:${t[3]<0?"#16201b":"#1f7a5a"}">${fmt(t[3])}</td></tr>`).join("")}
render();document.getElementById("q").addEventListener("input",e=>render(e.target.value.toLowerCase()));
document.querySelectorAll("[data-count]").forEach(el=>{const end=+el.dataset.count;let t0;const step=t=>{t0??=t;const p=Math.min(1,(t-t0)/900);el.textContent="$"+Math.round(end*(1-Math.pow(1-p,3))).toLocaleString();if(p<1)requestAnimationFrame(step)};requestAnimationFrame(step)});
const c=document.getElementById("flow"),x=c.getContext("2d");
function series(n,seed){let v=50,out=[];for(let i=0;i<n;i++){seed=(seed*9301+49297)%233280;v+=(seed/233280-.45)*14;v=Math.max(15,Math.min(95,v));out.push(v)}return out}
function draw(n){const dpr=devicePixelRatio||1,w=c.clientWidth,h=260;c.width=w*dpr;c.height=h*dpr;x.scale(dpr,dpr);x.clearRect(0,0,w,h);
x.strokeStyle="#eef0ec";for(let i=0;i<5;i++){const y=20+i*55;x.beginPath();x.moveTo(0,y);x.lineTo(w,y);x.stroke()}
[[series(n,7),"#1f7a5a"],[series(n,3).map(v=>v*.7),"#e2a03f"]].forEach(([s,col],k)=>{x.beginPath();s.forEach((v,i)=>{const px=i/(s.length-1)*w,py=h-10-v*2.3;i?x.lineTo(px,py):x.moveTo(px,py)});x.strokeStyle=col;x.lineWidth=2.5;x.lineJoin="round";x.stroke();if(!k){x.lineTo(w,h);x.lineTo(0,h);x.closePath();const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,"rgba(31,122,90,.18)");g.addColorStop(1,"rgba(31,122,90,0)");x.fillStyle=g;x.fill()}})}
let n=30;draw(n);addEventListener("resize",()=>draw(n));
document.querySelectorAll(".range button").forEach(b=>b.onclick=()=>{document.querySelectorAll(".range button").forEach(o=>o.classList.remove("on"));b.classList.add("on");n=+b.dataset.r;draw(n)});
