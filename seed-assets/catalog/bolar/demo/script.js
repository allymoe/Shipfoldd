const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const menuBtn=$(".menu-btn");if(menuBtn)menuBtn.onclick=()=>$(".nav .links").classList.toggle("open");
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.12});$$(".reveal").forEach(el=>io.observe(el));
function formMsg(form,ok,text){const m=form.querySelector(".msg");m.className="msg "+(ok?"ok":"err");m.textContent=text}
const ITEMS=[{"t":"Maasai Mara, 3 days","d":"From $680"},{"t":"Amboseli & Tsavo, 5 days","d":"From $1,150"},{"t":"Great Migration, 4 days","d":"From $980"},{"t":"Diani beach add-on","d":"From $320"}];
$$(".qa button").forEach(b=>b.onclick=()=>{const q=b.parentElement;q.classList.toggle("open");b.setAttribute("aria-expanded",q.classList.contains("open"))});
$$(".stat b[data-n]").forEach(el=>{const end=+el.dataset.n||0;const io2=new IntersectionObserver(es=>{if(!es[0].isIntersecting)return;io2.disconnect();let t0;const st=t=>{t0??=t;const p=Math.min(1,(t-t0)/900);el.textContent=Math.round(end*p).toLocaleString();if(p<1)requestAnimationFrame(st)};requestAnimationFrame(st)});io2.observe(el)});
const cf=$("#contactf");if(cf)cf.onsubmit=e=>{e.preventDefault();const ok=$("#cname").value.trim()&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test($("#cemail").value)&&$("#cmsg").value.trim().length>4;formMsg(cf,ok,ok?"Thanks — we'll reply within one working day.":"Please fill in your name, a valid e-mail and a message.")};
const lb=$("#lb");$$(".gi").forEach(g=>g.onclick=()=>{if(!lb)return;lb.querySelector(".lbimg").style.background=g.style.background;const it=ITEMS[+g.dataset.i];lb.querySelector("h3").textContent=it?it.t:g.querySelector("b").textContent;lb.querySelector("p").textContent=it?it.d:g.querySelector("small").textContent;lb.showModal()});if(lb)$("#lbclose").onclick=()=>lb.close();

$$(".pickq").forEach(b=>b.onclick=()=>{$("#qitem").value=b.dataset.i;$("#quote").scrollIntoView({behavior:"smooth"})});$("#quote").onsubmit=e=>{e.preventDefault();const it=ITEMS[+$("#qitem").value];const n=Math.max(1,+$("#qn").value||1);const num=parseFloat(it.d.replace(/[^0-9.]/g,""))*(it.d.includes("M")?1e6:1);if(!$("#qfrom").value)return formMsg(e.target,false,"Please choose a date.");const unit=it.d.split(/\d/)[0]||"";formMsg(e.target,true,it.t+" × "+n+": about "+unit.trim()+" "+Math.round(num*n).toLocaleString()+". We'll confirm availability by e-mail.")};





