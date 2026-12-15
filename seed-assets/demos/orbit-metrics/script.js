const m=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],bars=document.getElementById("bars");
m.forEach((mo,i)=>{const a=30+i*4+((i*37)%11),b=18+i*2.5+((i*17)%7),c=8+i*1.2;const el=document.createElement("div");el.className="bar";el.style.animationDelay=i*50+"ms";
el.innerHTML=`<i style="height:${a}px;background:#7cf0d3"></i><i style="height:${b}px;background:#8f7cff"></i><i style="height:${c}px;background:#ff8fb3"></i>`;el.title=`${mo}: $${Math.round((a+b+c)*420).toLocaleString()}`;bars.append(el);
document.getElementById("months").insertAdjacentHTML("beforeend",`<span>${mo}</span>`)});
document.querySelectorAll(".seg button").forEach(b=>b.onclick=()=>{document.querySelectorAll(".seg button").forEach(x=>x.classList.remove("on"));b.classList.add("on");bars.querySelectorAll(".bar").forEach(x=>{x.style.animation="none";x.offsetHeight;x.style.animation=""})});
