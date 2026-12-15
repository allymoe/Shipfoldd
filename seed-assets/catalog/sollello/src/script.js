const $ = (s) => document.querySelector(s);
document.querySelectorAll(".gb").forEach(a=>a.onclick=e=>{e.preventDefault();$("#n").textContent="You clicked “"+a.textContent+"”"});
