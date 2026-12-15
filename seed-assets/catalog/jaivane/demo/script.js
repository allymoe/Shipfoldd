const $ = (s) => document.querySelector(s);
$("#pass").addEventListener("keyup",e=>{$("#caps").textContent=e.getModifierState&&e.getModifierState("CapsLock")?"Caps Lock is on.":""});$("#f").onsubmit=e=>{e.preventDefault();$("#ok").textContent=$("#email").value&&$("#pass").value?"Welcome back ✓":"Fill in both fields."};
