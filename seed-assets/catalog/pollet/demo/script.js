const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const menuBtn=$(".menu-btn");if(menuBtn)menuBtn.onclick=()=>$(".nav .links").classList.toggle("open");
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.12});$$(".reveal").forEach(el=>io.observe(el));
function formMsg(form,ok,text){const m=form.querySelector(".msg");m.className="msg "+(ok?"ok":"err");m.textContent=text}
const ITEMS=[{"t":"Opening keynote","d":"09:00"},{"t":"Scaling payments","d":"10:30"},{"t":"Design systems at scale","d":"11:30"},{"t":"Lunch & demos","d":"13:00"},{"t":"Fireside chat","d":"15:00"},{"t":"Afterparty","d":"19:00"}];
$$(".qa button").forEach(b=>b.onclick=()=>{const q=b.parentElement;q.classList.toggle("open");b.setAttribute("aria-expanded",q.classList.contains("open"))});
$$(".stat b[data-n]").forEach(el=>{const end=+el.dataset.n||0;const io2=new IntersectionObserver(es=>{if(!es[0].isIntersecting)return;io2.disconnect();let t0;const st=t=>{t0??=t;const p=Math.min(1,(t-t0)/900);el.textContent=Math.round(end*p).toLocaleString();if(p<1)requestAnimationFrame(st)};requestAnimationFrame(st)});io2.observe(el)});
const cf=$("#contactf");if(cf)cf.onsubmit=e=>{e.preventDefault();const ok=$("#cname").value.trim()&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test($("#cemail").value)&&$("#cmsg").value.trim().length>4;formMsg(cf,ok,ok?"Thanks — we'll reply within one working day.":"Please fill in your name, a valid e-mail and a message.")};
const lb=$("#lb");$$(".gi").forEach(g=>g.onclick=()=>{if(!lb)return;lb.querySelector(".lbimg").style.background=g.style.background;const it=ITEMS[+g.dataset.i];lb.querySelector("h3").textContent=it?it.t:g.querySelector("b").textContent;lb.querySelector("p").textContent=it?it.d:g.querySelector("small").textContent;lb.showModal()});if(lb)$("#lbclose").onclick=()=>lb.close();




const days=[...new Set(ITEMS.map(it=>(it.d.match(/Mon|Tue|Wed|Thu|Fri|Sat|Sun|Daily/)||["Other"])[0]))];days.forEach(d=>$("#days").insertAdjacentHTML("beforeend",'<button class="chip" data-d="'+d+'">'+d+'</button>'));let day="all";function render(){$("#sched").innerHTML=ITEMS.map((it,i)=>({...it,i})).filter(it=>day==="all"||it.d.includes(day)||(day==="Other"&&!/Mon|Tue|Wed|Thu|Fri|Sat|Sun|Daily/.test(it.d))).map(it=>'<tr><td><b>'+it.t+'</b></td><td>'+it.d+'</td><td><button class="btn ghost" data-i="'+it.i+'">Remind me</button></td></tr>').join("");$$("#sched .btn").forEach(b=>b.onclick=()=>{b.textContent="✓ Reminder set";b.disabled=true})}$$("#days .chip").forEach(b=>b.onclick=()=>{$$("#days .chip").forEach(x=>x.classList.toggle("on",x===b));day=b.dataset.d;render()});$("#days").onclick=e=>{const b=e.target.closest(".chip");if(!b)return;$$("#days .chip").forEach(x=>x.classList.toggle("on",x===b));day=b.dataset.d;render()};render();


