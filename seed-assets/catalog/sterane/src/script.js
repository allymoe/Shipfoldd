const $ = (s) => document.querySelector(s);
const upd=()=>{const on=[...document.querySelectorAll(".sw:checked")].map(s=>s.closest("label").querySelector("span").textContent);$("#n").textContent=on.length?"On: "+on.join(", "):"Everything is off"};document.querySelectorAll(".sw").forEach(s=>s.onchange=upd);upd();
