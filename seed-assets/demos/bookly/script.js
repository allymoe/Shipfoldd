const d=document.getElementById("days"),t=document.getElementById("times");const names=["Mon","Tue","Wed","Thu","Fri"];
names.forEach((n,i)=>{const b=document.createElement("button");b.innerHTML=`<small>${n}</small><b>${16+i}</b>`;if(i===1)b.className="on";b.onclick=()=>{d.querySelectorAll("button").forEach(x=>x.className="");b.className="on";slots(i)};d.append(b)});
function slots(seed){t.innerHTML="";["9:00","10:30","12:00","13:30","15:00","16:30"].forEach((s,i)=>{const b=document.createElement("button");b.textContent=s;b.disabled=(i+seed)%4===0;b.onclick=()=>{t.querySelectorAll("button").forEach(x=>x.classList.remove("on"));b.classList.add("on")};t.append(b)})}
slots(1);document.getElementById("book").onclick=e=>{e.target.textContent="Booked ✓";e.target.style.background="#2f7d4f"};
