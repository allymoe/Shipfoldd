const $ = (s) => document.querySelector(s);
$("#tog").onclick=()=>{const p=document.querySelector(".mq").classList.toggle("paused");$("#tog").textContent=p?"Play motion":"Pause motion"};
