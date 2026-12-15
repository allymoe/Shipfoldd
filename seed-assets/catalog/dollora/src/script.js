const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const menuBtn=$(".menu-btn");if(menuBtn)menuBtn.onclick=()=>$(".nav .links").classList.toggle("open");
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.12});$$(".reveal").forEach(el=>io.observe(el));
function formMsg(form,ok,text){const m=form.querySelector(".msg");m.className="msg "+(ok?"ok":"err");m.textContent=text}
const ITEMS=[{"t":"Ceremony","d":"Saturday 14 Feb, 14:00"},{"t":"Reception","d":"From 18:00"},{"t":"Venue","d":"Ngong Hills Gardens"},{"t":"Dress code","d":"Garden formal"}];
$$(".qa button").forEach(b=>b.onclick=()=>{const q=b.parentElement;q.classList.toggle("open");b.setAttribute("aria-expanded",q.classList.contains("open"))});
$$(".stat b[data-n]").forEach(el=>{const end=+el.dataset.n||0;const io2=new IntersectionObserver(es=>{if(!es[0].isIntersecting)return;io2.disconnect();let t0;const st=t=>{t0??=t;const p=Math.min(1,(t-t0)/900);el.textContent=Math.round(end*p).toLocaleString();if(p<1)requestAnimationFrame(st)};requestAnimationFrame(st)});io2.observe(el)});
const cf=$("#contactf");if(cf)cf.onsubmit=e=>{e.preventDefault();const ok=$("#cname").value.trim()&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test($("#cemail").value)&&$("#cmsg").value.trim().length>4;formMsg(cf,ok,ok?"Thanks — we'll reply within one working day.":"Please fill in your name, a valid e-mail and a message.")};
const lb=$("#lb");$$(".gi").forEach(g=>g.onclick=()=>{if(!lb)return;lb.querySelector(".lbimg").style.background=g.style.background;const it=ITEMS[+g.dataset.i];lb.querySelector("h3").textContent=it?it.t:g.querySelector("b").textContent;lb.querySelector("p").textContent=it?it.d:g.querySelector("small").textContent;lb.showModal()});if(lb)$("#lbclose").onclick=()=>lb.close();






const day=new Date(Date.now()+86400000*61);const cd=()=>{const ms=day-Date.now();$("#countdown").textContent=Math.floor(ms/864e5)+" days, "+Math.floor(ms/36e5%24)+" hours to go"};cd();setInterval(cd,60000);$("#rsvp").onsubmit=e=>{e.preventDefault();const n=$("#rname").value.trim();if(!n)return formMsg(e.target,false,"Please tell us your name.");const go=e.target.querySelector("input[name=go]:checked").value==="yes";formMsg(e.target,true,go?"Thank you, "+n+" — we can't wait to see you ("+$("#rguests").value+" guest"+($("#rguests").value>1?"s":"")+").":"Thank you, "+n+" — you'll be missed.")};
