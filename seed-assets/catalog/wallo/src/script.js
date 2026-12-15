const $ = (s) => document.querySelector(s);
$("#sz").oninput=e=>document.querySelectorAll(".ld").forEach(l=>l.style.fontSize=e.target.value+"px");
