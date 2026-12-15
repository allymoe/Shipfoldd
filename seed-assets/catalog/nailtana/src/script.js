const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const menuBtn=$(".menu-btn");if(menuBtn)menuBtn.onclick=()=>$(".nav .links").classList.toggle("open");
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.12});$$(".reveal").forEach(el=>io.observe(el));
function formMsg(form,ok,text){const m=form.querySelector(".msg");m.className="msg "+(ok?"ok":"err");m.textContent=text}
$$(".toggle button").forEach(b=>b.onclick=()=>{$$(".toggle button").forEach(x=>{x.classList.toggle("on",x===b);x.setAttribute("aria-checked",x===b)});$$(".price").forEach(p=>{p.querySelector("b").textContent="$"+p.dataset[b.dataset.p]})});
$$(".qa button").forEach(b=>b.onclick=()=>{const q=b.parentElement;q.classList.toggle("open");b.setAttribute("aria-expanded",q.classList.contains("open"))});
$("#signup").onsubmit=e=>{e.preventDefault();const v=e.target.querySelector("input").value.trim();/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)?formMsg(e.target,true,"Thanks! Check your inbox to finish signing up."):formMsg(e.target,false,"Please enter a valid e-mail address.")};
const t=$("#typing");if(t)setTimeout(()=>{t.textContent="Of course — I've updated it. It ships tomorrow morning.";t.style.display="block"},1800);
const c=$("#code");if(c){const lines=["import { brightboard } from \"@brightboard/sdk\"","","const client = brightboard({ key: process.env.API_KEY })","","await client.send({","  to: \"team@example.com\",","  template: \"welcome\",","})","","// ✓ delivered in 182 ms"];let i=0;const tick=()=>{if(i<lines.length){c.textContent+=lines[i++]+"\n";setTimeout(tick,220)}};tick()}
$$(".day,.slot").forEach(b=>b.onclick=()=>{b.parentElement.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b))});
const play=$("#play");if(play){let on=false,p=0,timer;play.onclick=()=>{on=!on;play.textContent=on?"❚❚":"▶";play.setAttribute("aria-label",on?"Pause":"Play");clearInterval(timer);if(on)timer=setInterval(()=>{p=(p+1)%101;$("#prog").style.width=p+"%"},120)}}
