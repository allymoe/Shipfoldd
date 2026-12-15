const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const menuBtn=$(".menu-btn");if(menuBtn)menuBtn.onclick=()=>$(".nav .links").classList.toggle("open");
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.12});$$(".reveal").forEach(el=>io.observe(el));
function formMsg(form,ok,text){const m=form.querySelector(".msg");m.className="msg "+(ok?"ok":"err");m.textContent=text}
const ITEMS=[{"t":"Corporate & commercial","d":"Contracts, M&A, governance"},{"t":"Property & conveyancing","d":"Buying, selling, leases"},{"t":"Employment","d":"Contracts and disputes"},{"t":"Family law","d":"Divorce, custody, succession"},{"t":"Litigation","d":"Courts and arbitration"}];
$$(".qa button").forEach(b=>b.onclick=()=>{const q=b.parentElement;q.classList.toggle("open");b.setAttribute("aria-expanded",q.classList.contains("open"))});
$$(".stat b[data-n]").forEach(el=>{const end=+el.dataset.n||0;const io2=new IntersectionObserver(es=>{if(!es[0].isIntersecting)return;io2.disconnect();let t0;const st=t=>{t0??=t;const p=Math.min(1,(t-t0)/900);el.textContent=Math.round(end*p).toLocaleString();if(p<1)requestAnimationFrame(st)};requestAnimationFrame(st)});io2.observe(el)});
const cf=$("#contactf");if(cf)cf.onsubmit=e=>{e.preventDefault();const ok=$("#cname").value.trim()&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test($("#cemail").value)&&$("#cmsg").value.trim().length>4;formMsg(cf,ok,ok?"Thanks — we'll reply within one working day.":"Please fill in your name, a valid e-mail and a message.")};
const lb=$("#lb");$$(".gi").forEach(g=>g.onclick=()=>{if(!lb)return;lb.querySelector(".lbimg").style.background=g.style.background;const it=ITEMS[+g.dataset.i];lb.querySelector("h3").textContent=it?it.t:g.querySelector("b").textContent;lb.querySelector("p").textContent=it?it.d:g.querySelector("small").textContent;lb.showModal()});if(lb)$("#lbclose").onclick=()=>lb.close();


$("#book").onsubmit=e=>{e.preventDefault();const ok=$("#bname").value.trim()&&$("#bphone").value.trim().length>8&&$("#bdate").value;formMsg(e.target,ok,ok?"Request sent — we'll confirm by SMS shortly.":"Please fill in your name, phone and a date.")};




