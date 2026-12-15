const $ = (s) => document.querySelector(s);
const b=$("#dn");const set=d=>{b.setAttribute("aria-checked",d);document.body.classList.toggle("dark",d);$("#lbl").textContent=d?"Dark mode":"Light mode";try{localStorage.setItem("theme",d?"dark":"light")}catch{}};let d=false;try{d=localStorage.getItem("theme")==="dark"}catch{}set(d);b.onclick=()=>set(b.getAttribute("aria-checked")!=="true");
