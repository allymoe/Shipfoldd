const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const menuBtn=$(".menu-btn");if(menuBtn)menuBtn.onclick=()=>$(".nav .links").classList.toggle("open");
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.12});$$(".reveal").forEach(el=>io.observe(el));
function formMsg(form,ok,text){const m=form.querySelector(".msg");m.className="msg "+(ok?"ok":"err");m.textContent=text}
const ITEMS=[{"t":"3-bed apartment, Kilimani","d":"KES 18.5M"},{"t":"4-bed townhouse, Lavington","d":"KES 42M"},{"t":"Studio, Westlands","d":"KES 45,000 / month"},{"t":"Plot, Kitengela","d":"KES 3.2M"},{"t":"Penthouse, Riverside","d":"KES 68M"},{"t":"2-bed, Ruaka","d":"KES 38,000 / month"}];
$$(".qa button").forEach(b=>b.onclick=()=>{const q=b.parentElement;q.classList.toggle("open");b.setAttribute("aria-expanded",q.classList.contains("open"))});
$$(".stat b[data-n]").forEach(el=>{const end=+el.dataset.n||0;const io2=new IntersectionObserver(es=>{if(!es[0].isIntersecting)return;io2.disconnect();let t0;const st=t=>{t0??=t;const p=Math.min(1,(t-t0)/900);el.textContent=Math.round(end*p).toLocaleString();if(p<1)requestAnimationFrame(st)};requestAnimationFrame(st)});io2.observe(el)});
const cf=$("#contactf");if(cf)cf.onsubmit=e=>{e.preventDefault();const ok=$("#cname").value.trim()&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test($("#cemail").value)&&$("#cmsg").value.trim().length>4;formMsg(cf,ok,ok?"Thanks — we'll reply within one working day.":"Please fill in your name, a valid e-mail and a message.")};
const lb=$("#lb");$$(".gi").forEach(g=>g.onclick=()=>{if(!lb)return;lb.querySelector(".lbimg").style.background=g.style.background;const it=ITEMS[+g.dataset.i];lb.querySelector("h3").textContent=it?it.t:g.querySelector("b").textContent;lb.querySelector("p").textContent=it?it.d:g.querySelector("small").textContent;lb.showModal()});if(lb)$("#lbclose").onclick=()=>lb.close();



let f="all",s="";const num=d=>parseFloat(d.replace(/[^0-9.]/g,""))*(d.includes("M")?1e6:1);function render(){let L=ITEMS.map((it,i)=>({...it,i,rent:/month/.test(it.d)})).filter(it=>f==="all"||(f==="rent")===it.rent);if(s)L.sort((a,b)=>(num(a.d)-num(b.d))*(s==="asc"?1:-1));$("#listing-grid").innerHTML=L.map(it=>'<article class="card"><div class="ph" style="aspect-ratio:16/10;border-radius:10px;margin-bottom:12px;background:hsl('+(it.i*57%360)+' 45% 72%)"></div><span class="chip">'+(it.rent?"To rent":"For sale")+'</span><h3 style="margin-top:10px">'+it.t+'</h3><p class="pr">'+it.d+'</p></article>').join("")}$$(".filters .chip").forEach(b=>b.onclick=()=>{$$(".filters .chip").forEach(x=>x.classList.toggle("on",x===b));f=b.dataset.f;render()});$("#sort").onchange=e=>{s=e.target.value;render()};render();



