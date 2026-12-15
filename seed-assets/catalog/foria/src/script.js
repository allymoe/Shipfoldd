const $ = (s) => document.querySelector(s);
const its=[...document.querySelectorAll(".it")];its.forEach(it=>it.querySelector("button").onclick=()=>{const open=!it.classList.contains("open");its.forEach(x=>{const o=x===it&&open;x.classList.toggle("open",o);x.querySelector("button").setAttribute("aria-expanded",o);const a=x.querySelector(".ans");a.style.height=o?a.scrollHeight+"px":"0"})});
