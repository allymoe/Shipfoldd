const $ = (s) => document.querySelector(s);
const upd=()=>{const a=document.querySelectorAll(".tk input"),d=document.querySelectorAll(".tk input:checked").length;$("#c").textContent=d+" of "+a.length+" done"};document.querySelectorAll(".tk input").forEach(i=>i.onchange=upd);upd();
