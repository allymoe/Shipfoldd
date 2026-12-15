const bars=[...document.querySelectorAll(".mark i")],hint=document.getElementById("hint");
document.getElementById("pw").addEventListener("input",e=>{const v=e.target.value;let s=0;if(v.length>=6)s++;if(v.length>=10)s++;if(/\d/.test(v)&&/[a-z]/i.test(v))s++;if(/[^a-z0-9]/i.test(v))s++;
bars.forEach((b,i)=>b.classList.toggle("on",i<s));hint.textContent=["Use 10+ characters with a number.","Keep going…","Getting there.","Strong.","Very strong — nice."][s]});
document.getElementById("f").addEventListener("submit",e=>{e.preventDefault();e.target.querySelector("button").textContent="Signed in ✓"});
