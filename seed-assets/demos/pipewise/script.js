const stages=["Lead","Qualified","Proposal","Negotiation","Won"];
let deals=[["Halden Logistics","Fleet tracking rollout",42000,"Proposal","hot"],["Mosaic Health","Clinic scheduling",18500,"Qualified","warm"],["Brightway Schools","Parent portal",9600,"Lead","cold"],["Kestrel Air","Crew rostering",64000,"Negotiation","hot"],["Umoja Foods","Inventory sync",12800,"Lead","warm"],["Tidewater Bank","KYC onboarding",88000,"Proposal","warm"],["Nimbus Studio","Asset library",7400,"Won","warm"],["Savanna Telecom","Field app",31000,"Qualified","hot"],["Orchid Hotels","Booking engine",22500,"Negotiation","warm"],["Fernwood Co-op","Member CRM",5200,"Lead","cold"]].map((d,i)=>({id:i,co:d[0],name:d[1],amt:d[2],stage:d[3],temp:d[4]}));
const board=document.getElementById("board"),tpl=document.getElementById("col");let q="";
const money=n=>"$"+n.toLocaleString();
function render(){board.innerHTML="";const open=deals.filter(d=>d.stage!=="Won");document.getElementById("total").textContent=money(open.reduce((a,d)=>a+d.amt,0));document.getElementById("count").textContent=open.length;
stages.forEach(s=>{const n=tpl.content.cloneNode(true),col=n.querySelector(".col"),list=n.querySelector(".list");if(s==="Won")col.classList.add("won");const ds=deals.filter(d=>d.stage===s&&(d.co+d.name).toLowerCase().includes(q));
n.querySelector(".name").textContent=`${s} · ${ds.length}`;n.querySelector(".sum").textContent=money(ds.reduce((a,d)=>a+d.amt,0));
ds.forEach(d=>{const el=document.createElement("article");el.className="deal";el.draggable=true;el.innerHTML=`<b>${d.name}</b><span class="co">${d.co}</span><div class="row"><span class="amt">${money(d.amt)}</span><span class="tag ${d.temp}">${d.temp}</span></div>`;
el.addEventListener("dragstart",e=>{e.dataTransfer.setData("text",d.id);el.classList.add("drag")});el.addEventListener("dragend",()=>el.classList.remove("drag"));list.append(el)});
list.addEventListener("dragover",e=>{e.preventDefault();list.classList.add("over")});list.addEventListener("dragleave",()=>list.classList.remove("over"));
list.addEventListener("drop",e=>{e.preventDefault();const id=+e.dataTransfer.getData("text");deals.find(d=>d.id===id).stage=s;render()});board.append(n)})}
render();document.getElementById("search").addEventListener("input",e=>{q=e.target.value.toLowerCase();render()});
document.getElementById("add").onclick=()=>{deals.unshift({id:Date.now(),co:"New company",name:"Untitled deal",amt:5000,stage:"Lead",temp:"cold"});render()};
