const $ = (s) => document.querySelector(s);
$("#open").onclick=()=>{$("#conf").value="";$("#del").disabled=true;$("#dlg").showModal();$("#conf").focus()};$("#conf").oninput=e=>$("#del").disabled=e.target.value!=="mobile-app";$("#cancel").onclick=()=>$("#dlg").close();$("#del").onclick=()=>{$("#dlg").close();$("#res").textContent="Project deleted ✓"};
