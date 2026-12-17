(async()=> {
"use strict";
const $=id=>document.getElementById(id), KEY="workout-log-v3", OLD_KEY="workout-log-v1", CACHE_NOTE="v7";
const baseCatalog=await fetch("./exercises.json").then(r=>{if(!r.ok)throw Error("catalog");return r.json()}).catch(()=>({
 Chest:["Bench Press","Incline Dumbbell Press","Chest Fly","Push-ups"],
 Back:["Lat Pulldown","Seated Cable Row","Dumbbell Row","Pull-ups"],
 Shoulders:["Shoulder Press","Lateral Raise","Rear Delt Fly","Reverse Dumbbell Fly"],
 Biceps:["Dumbbell Curl","Hammer Curl","Preacher Curl"],
 Triceps:["Triceps Pushdown","Overhead Triceps Extension","Close-Grip Bench Press"],
 Legs:["Squat","Leg Press","Romanian Deadlift","Leg Curl","Calf Raise"],
 Abs:["Crunch","Plank","Leg Raise"],Cardio:["Treadmill","Bike","Elliptical","Stair Stepper","Rower"],Other:["Other"]
}));
const mediaManifest=await fetch("./exercise-media/manifest.json").then(r=>r.ok?r.json():{exercises:{}}).catch(()=>({exercises:{}}));
function mediaFor(name){
 const key=String(name||"").trim().toLowerCase();
 return Object.values(mediaManifest.exercises||{}).find(m=>(m.aliases||[m.name]).some(a=>String(a).toLowerCase()===key));
}
const cardioNames=["Treadmill","Bike","Elliptical","Stair Stepper","Rower"];
const holdNames=["Plank","Wall Sit","Hollow Hold"];
const bodyNames=["Push-ups","Pull-ups","Chin-ups","Crunch","Leg Raise"];
const today=()=>new Date().toLocaleDateString("en-CA");
const uid=()=>Date.now()+Math.floor(Math.random()*100000);
const clone=x=>JSON.parse(JSON.stringify(x));
let data=loadData(), activeId=data.activeId||data.drafts[0]?.id;
let timerSeconds=90,timerRemaining=90,timerInterval=null;
function blankData(){return {version:3,entries:[],drafts:[],catalog:clone(baseCatalog),custom:{},hidden:[],groupOrder:Object.keys(baseCatalog),unit:"lb",settings:{restSeconds:90,shortRestSeconds:45,longRestSeconds:120}}}
function loadData(){
 try{const raw=localStorage.getItem(KEY);if(raw){const d=JSON.parse(raw);return normalize(d)}}catch(e){}
 const d=blankData();
 try{const old=JSON.parse(localStorage.getItem(OLD_KEY)||"null");if(old&&Array.isArray(old.entries)){d.entries=old.entries.map(e=>({id:e.id||uid(),date:e.date||today(),name:e.exercise||"Exercise",group:e.group||"Other",type:"strength",unit:e.unit||old.unit||"lb",notes:e.notes||"",sets:(e.setsData||Array.from({length:Math.max(1,+e.sets||1)},()=>({weight:+e.weight||0,reps:+e.reps||10}))).map(s=>({weight:s.weight??"",reps:s.reps??""}))}));d.custom=old.custom||{};d.unit=old.unit||"lb";localStorage.setItem(KEY,JSON.stringify(d));}}catch(e){}
 if(!d.drafts.length)d.drafts.push(newDraft(""));
 return d;
}
function normalize(d){
 const n=blankData();Object.assign(n,d);n.version=4;n.catalog=clone(baseCatalog);Object.keys(d.catalog||{}).forEach(g=>{if(!(g in n.catalog))n.catalog[g]=d.catalog[g]});n.custom=d.custom||{};n.hidden=d.hidden||[];n.groupOrder=[...new Set([...(d.groupOrder||[]),...Object.keys(n.catalog)])];
 n.entries=(d.entries||[]).map(e=>e.name?e:{id:e.id||uid(),date:e.date||today(),name:e.exercise||"Exercise",group:e.group||"Other",type:"strength",unit:e.unit||d.unit||"lb",notes:e.notes||"",sets:e.setsData||[{weight:e.weight||"",reps:e.reps||10}]});
 n.drafts=(d.drafts||[]).map(w=>({...w,items:w.items||[]}));if(!n.drafts.length&&!n.entries.length)n.drafts.push(newDraft(""));
 return n;
}
function newDraft(name){return {id:uid(),name:"",createdAt:new Date().toISOString(),items:[]}}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(data));$("saveStatus").textContent="Saved just now";}catch(e){$("saveStatus").textContent="Storage full — create a backup";}}
function groups(){return data.groupOrder.filter(g=>g!=="__unused")}
function catalogExercises(g){return [...new Set([...(data.catalog[g]||[]),...(data.custom[g]||[])])].filter(x=>!data.hidden.includes(g+"::"+x))}
function typeFor(name){if(cardioNames.includes(name))return "cardio";if(holdNames.includes(name))return "hold";if(bodyNames.includes(name))return "bodyweight";return "strength"}
function active(){return data.drafts.find(w=>w.id===activeId)||data.drafts[0]}
function fillSelect(el,items,selected){el.innerHTML=items.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join("");if(selected&&items.includes(selected))el.value=selected}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function setTab(tab){document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));["workout","timer","history","manage","backup"].forEach(t=>{const el=$(`${t}View`);if(el)el.classList.toggle("hidden",t!==tab)});if(tab==="history")renderHistory();if(tab==="manage")renderManage();if(tab==="backup")renderStats()}
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{setTab(b.dataset.tab);$("menuPop").classList.add("hidden");$("historyBtn").setAttribute("aria-expanded","false")});
$("historyBtn").onclick=()=>{$("menuPop").classList.toggle("hidden");$("historyBtn").setAttribute("aria-expanded",String(!$("menuPop").classList.contains("hidden")))};
document.addEventListener("click",e=>{if(!e.target.closest(".menu-wrap")){$("menuPop").classList.add("hidden");$("historyBtn").setAttribute("aria-expanded","false")}});
function renderSwitcher(){const holder=$("workoutSwitcher");if(holder)holder.innerHTML="";}
function renderGroups(){const g=$("group")?.value,m=$("manageGroup")?.value;fillSelect($("group"),groups(),g);fillSelect($("manageGroup"),groups(),m);}
function renderExerciseSelect(){const list=catalogExercises($("group").value);fillSelect($("exercise"),list);if(!list.length)$("exercise").innerHTML='<option value="">No visible exercises</option>'}
function renderWorkout(){renderSwitcher();renderGroups();if(!active())return;renderExerciseSelect();renderExerciseCards();$("today").textContent=new Date().toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"});}
function createWorkout(){const w=newDraft("");data.drafts.push(w);activeId=w.id;data.activeId=activeId;persist();renderWorkout();}

$("group").onchange=renderExerciseSelect;
function addExercise(){
 const name=$("exercise").value,g=$("group").value;if(!name||!g)return;
 const w=active();if(w.items.some(i=>i.name===name)){alert("That exercise is already in this workout.");return}
 const type=typeFor(name),prev=latestEntry(name);
 const item={id:uid(),name,group:g,type,unit:data.unit||"lb",notes:"",sets:[],startedAt:new Date().toISOString(),circuitId:null};
 if(prev&&prev.sets)item.sets=clone(prev.sets).map(s=>({...s}));
 else item.sets=type==="cardio"?[{time:"",distance:"",speed:"",incline:"",level:"",steps:"",calories:"",resistance:"",strokeRate:""}]:type==="hold"?[{seconds:"",weight:""}]:[{weight:"",reps:""} ,{weight:"",reps:""},{weight:"",reps:""}];
 w.items.push(item);persist();renderWorkout();
}
$("addExerciseToWorkout").onclick=addExercise;
$("quickAddExercise").onclick=()=>openExerciseModal();
function latestEntry(name){return [...data.entries].filter(e=>e.name===name).sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id)[0]}
function fieldInput(value,field,placeholder=""){return `<input type="number" min="0" step="any" inputmode="decimal" data-field="${field}" value="${esc(value??"")}" placeholder="${placeholder}">`}
function renderExerciseCards(){
 const w=active(),holder=$("exerciseCards"),jump=$("exerciseJump");
 if(jump){jump.innerHTML=w.items.map((it,i)=>`<button class="exercise-chip" data-jump="${it.id}">${esc(it.name)} <span>${it.sets?.length||0} sets</span></button>`).join("");jump.querySelectorAll("[data-jump]").forEach(b=>b.onclick=()=>{const el=holder.querySelector(`[data-item="${b.dataset.jump}"]`);if(el){el.scrollIntoView({behavior:"smooth",block:"center"});el.classList.add("jump-highlight");setTimeout(()=>el.classList.remove("jump-highlight"),1100)}})}
 if(!w.items.length){holder.innerHTML='<p class="empty">Add an exercise above. Your unfinished workout will stay here automatically.</p>';return}
 holder.innerHTML=w.items.map(item=>{
 const type=item.type||"strength",last=latestEntry(item.name),prevSets=last?.sets||[];
 const media=mediaFor(item.name);
 let header=`<div class="exercise-title"><div><strong>${esc(item.name)}</strong><small>${esc(item.group)} · ${type==="cardio"?"Cardio":type==="hold"?"Timed hold":type==="bodyweight"?"Bodyweight":"Strength"}</small></div><div>${media?`<button class="text-btn" data-info="${esc(item.name)}" aria-label="Exercise information">ⓘ Info</button>`:""}<button class="text-btn" data-remove="${item.id}">Remove</button></div></div>`;
 let body="";
 if(type==="cardio"){
  const fields=item.name==="Treadmill"?["time","distance","speed","incline","calories"]:item.name==="Stair Stepper"?["time","steps","level","calories"]:item.name==="Rower"?["time","distance","resistance","strokeRate","calories"]:["time","distance","speed","resistance","calories"];
  body=`<div class="metric-grid">${fields.map(f=>`<label>${fieldLabel(f)}${fieldInput(item.sets[0]?.[f],f,fieldUnit(f))}</label>`).join("")}</div>`;
 } else if(type==="hold"){
  body=`<div class="set-head"><span>SET</span><span>SECONDS</span><span>WEIGHT</span><span></span><span></span></div>${item.sets.map((s,i)=>`<div class="set-row" data-set="${i}"><span class="set-num">${i+1}</span>${fieldInput(s.seconds,"seconds","sec")}${fieldInput(s.weight,"weight",data.unit)}<span></span><button class="remove" data-delset="${item.id}:${i}">×</button><button class="set-done" data-setdone="${item.id}:${i}" aria-label="Complete set">✓</button></div>`).join("")}`;
 }else{
  body=`<div class="set-head"><span>SET</span><span>WEIGHT</span><span>REPS</span><span></span><span></span></div>${item.sets.map((s,i)=>`<div class="set-row" data-set="${i}"><span class="set-num">${i+1}</span>${fieldInput(s.weight,"weight",data.unit)}${fieldInput(s.reps,"reps","reps")}<span></span><button class="remove" data-delset="${item.id}:${i}">×</button><button class="set-done" data-setdone="${item.id}:${i}" aria-label="Complete set">✓</button></div>`).join("")}`;
 }
 const prog=progressText(item,last);
 return `<div class="exercise-card" data-item="${item.id}">${header}${last?`<div class="last-note">Last session: ${esc(last.date)} · ${esc(summary(last))}</div>`:""}${prog?`<div class="progress">${esc(prog)}</div>`:""}${body}${type!=="cardio"?`<button class="secondary add-set" data-addset="${item.id}">＋ Add set</button>`:""}<div class="exercise-actions"><button class="primary submit-exercise" data-submitexercise="${item.id}">Submit exercise</button></div><label>Notes (optional)</label><input data-notes="${item.id}" value="${esc(item.notes||"")}" placeholder="How did it feel?"></div>`;
 }).join("");
 holder.querySelectorAll("[data-field]").forEach(inp=>{inp.oninput=()=>{const card=inp.closest(".exercise-card"),item=w.items.find(x=>x.id===+card.dataset.item);if(item.type==="cardio")item.sets[0][inp.dataset.field]=inp.value;else{const row=inp.closest(".set-row"),s=item.sets[+row.dataset.set];s[inp.dataset.field]=inp.value;}persist();}});
 holder.querySelectorAll("[data-notes]").forEach(inp=>inp.onchange=()=>{const it=w.items.find(x=>x.id===+inp.dataset.notes);it.notes=inp.value;persist()});
 holder.querySelectorAll("[data-setdone]").forEach(b=>b.onclick=()=>{const [id,i]=b.dataset.setdone.split(":").map(Number),it=w.items.find(x=>x.id===id);if(!it)return;const s=it.sets[i]||{};if(it.type==="hold"?!s.seconds:(!s.reps&&!s.seconds)){alert("Enter the set result first.");return;}timerSeconds=data.settings.shortRestSeconds||45;timerRemaining=timerSeconds;showTimer();startTimer();b.textContent="✓";b.classList.add("done");persist();});
 holder.querySelectorAll("[data-submitexercise]").forEach(b=>b.onclick=()=>submitExercise(+b.dataset.submitexercise));
 holder.querySelectorAll("[data-addset]").forEach(b=>b.onclick=()=>{const it=w.items.find(x=>x.id===+b.dataset.addset);it.sets.push(it.type==="hold"?{seconds:"",weight:""}:{weight:"",reps:""});persist();renderExerciseCards()});
 holder.querySelectorAll("[data-delset]").forEach(b=>b.onclick=()=>{const [id,i]=b.dataset.delset.split(":").map(Number),it=w.items.find(x=>x.id===id);if(it.sets.length>1)it.sets.splice(i,1);persist();renderExerciseCards()});
 holder.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{if(confirm("Remove this exercise from the active workout?")){w.items=w.items.filter(x=>x.id!==+b.dataset.remove);persist();renderWorkout()}});
 holder.querySelectorAll("[data-info]").forEach(b=>b.onclick=()=>{
 const m=mediaFor(b.dataset.info);if(!m)return;
 $("modalTitle").textContent=m.name+" · Exercise guide";
 $("modalBody").innerHTML=`<img class="exercise-guide-image" src="./${esc(m.image)}" alt="${esc(m.name)} exercise demonstration"><p class="guide-muscles"><strong>Primary muscles:</strong> ${esc((m.primaryMuscles||[]).join(", "))}</p><ol class="guide-steps">${(m.steps||[]).map(s=>`<li>${esc(s)}</li>`).join("")}</ol>`;
 $("modal").classList.remove("hidden");
});
}
function fieldLabel(f){return ({time:"Time (min)",distance:"Distance (mi)",speed:"Speed",incline:"Incline (%)",steps:"Steps",level:"Level",calories:"Calories",resistance:"Resistance",strokeRate:"Stroke rate"})[f]||f}
function fieldUnit(f){return ({time:"min",distance:"mi",speed:"mph",incline:"%",steps:"steps",level:"level",calories:"kcal",resistance:"level",strokeRate:"spm"})[f]||""}
function summary(e){if(e.type==="cardio"){const s=e.sets?.[0]||{};return Object.entries(s).filter(([k,v])=>v!=="").map(([k,v])=>fieldLabel(k)+": "+v).join(", ")}return (e.sets||[]).map((s,i)=>e.type==="hold"?`${i+1}: ${s.seconds}s`:`${i+1}: ${s.weight||0} ${e.unit} × ${s.reps||0}`).join(" · ")}
function progressText(item,last){if(!last||item.type==="cardio")return "";const old=last.sets||[],cur=item.sets||[];let wins=0;cur.forEach((s,i)=>{const p=old[i];if(!p)return;if(item.type==="hold"&&+s.seconds>+p.seconds)wins++;else if(+s.weight>+p.weight&&+s.reps>=+p.reps)wins++;else if(+s.weight===+p.weight&&+s.reps>+p.reps)wins++});return wins?`↑ ${wins} set${wins>1?"s":""} already beating last time`:"";}
function submitExercise(id){
 const w=active(),idx=w.items.findIndex(x=>x.id===id);if(idx<0)return;
 const it=w.items[idx];if(!it.sets?.length){alert("Add at least one set first.");return;}
 const now=new Date(),others=w.items.filter(x=>x.id!==id);
 const overlaps=others.filter(x=>new Date(x.startedAt||now)<=now);
 let circuitId=it.circuitId||null;
 if(overlaps.length){circuitId=circuitId||"circuit-"+uid();it.circuitId=circuitId;overlaps.forEach(x=>x.circuitId=circuitId);}
 const entry={id:uid(),date:today(),name:it.name,group:it.group,type:it.type,unit:it.unit||data.unit,notes:it.notes||"",sets:clone(it.sets),startedAt:it.startedAt||now.toISOString(),endedAt:now.toISOString(),circuitId};
 data.entries.push(entry);w.items.splice(idx,1);
 const hasOpenCircuit= w.items.some(x=>x.circuitId===circuitId && circuitId);
 const short= w.items.length>0;
 timerSeconds=short?(data.settings.shortRestSeconds||45):(data.settings.longRestSeconds||120);
 timerRemaining=timerSeconds;showTimer();startTimer();
 persist();renderWorkout();
}
function renderHistory(){const arr=[...data.entries].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);$("historyEntries").innerHTML=arr.length?arr.map(e=>`<div class="history-card"><strong>${esc(e.name)}</strong><p>${esc(e.group)} · ${esc(e.date)}<br>${esc(summary(e))}${e.notes?"<br>"+esc(e.notes):""}</p></div>`).join(""):'<div class="empty">No completed workouts yet.</div>'}
function renderManage(){
 const prior=$("manageGroup").value;
 fillSelect($("manageGroup"),groups(),prior);
 const g=$("manageGroup").value||groups()[0];
 $("manageGroupTitle").textContent=(g||"") + " exercises";
 if(!g){$("manageList").innerHTML='<p class="empty">Add a muscle group to get started.</p>';return;}
 const all=[...new Set([...(data.catalog[g]||[]),...(data.custom[g]||[])])];
 $("manageList").innerHTML=all.map(name=>`<div class="manage-item"><strong>${esc(name)}</strong><div class="row"><button class="secondary" data-edit="${esc(name)}">Edit name</button><button class="secondary" data-hide="${esc(name)}">${data.hidden.includes(g+"::"+name)?"Restore":"Hide"}</button></div></div>`).join("")||'<p class="empty">No exercises yet. Add one to this muscle group.</p>';
 $("manageList").querySelectorAll("[data-hide]").forEach(b=>b.onclick=()=>{const n=b.dataset.hide,key=g+"::"+n;if(data.hidden.includes(key))data.hidden=data.hidden.filter(x=>x!==key);else data.hidden.push(key);persist();renderManage();});
 $("manageList").querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>{const old=b.dataset.edit,n=prompt("Exercise name:",old);if(!n||!n.trim()||n.trim()===old)return;data.custom[g]=[...(data.custom[g]||[]),n.trim()];data.hidden=[...data.hidden,g+"::"+old];persist();renderManage();});
}
$("manageGroup").onchange=renderManage;
function renderStats(){$("dataStats").textContent=`${data.entries.length} saved exercise records · ${active()?.items.length||0} exercises in the current workout · ${groups().length} muscle groups.`}
function openExerciseModal(defaultGroup){$("modalTitle").textContent="Add exercise to "+(defaultGroup||"group");$("modalBody").innerHTML=`<label>Exercise name</label><input id="newExerciseName" placeholder="Exercise name"><label>Muscle group</label><select id="newExerciseGroup">${groups().map(g=>`<option ${g===defaultGroup?"selected":""}>${esc(g)}</option>`).join("")}</select><button class="primary" id="saveNewExercise">Save exercise</button>`;$("modal").classList.remove("hidden");$("saveNewExercise").onclick=()=>{const n=$("newExerciseName").value.trim(),g=$("newExerciseGroup").value;if(!n)return alert("Enter an exercise name.");data.custom[g]=[...(data.custom[g]||[]),n];persist();$("modal").classList.add("hidden");renderManage();renderWorkout();$("group").value=g;renderExerciseSelect();$("exercise").value=n;};}
$("createExercise").onclick=()=>openExerciseModal($("manageGroup").value);
$("modalClose").onclick=()=>$("modal").classList.add("hidden");
$("addGroup").onclick=()=>{const g=$("newGroup").value.trim();if(!g)return;if(groups().some(x=>x.toLowerCase()===g.toLowerCase()))return alert("That muscle group already exists.");data.catalog[g]=[];data.groupOrder.push(g);$("newGroup").value="";persist();renderManage();renderWorkout()};
function csvEscape(v){return '"'+String(v??"").replace(/"/g,'""')+'"'}
function exportCsv(){const rows=[["Date","Muscle group","Exercise","Type","Set number","Weight","Unit","Reps","Time","Distance","Speed","Incline","Steps","Level","Calories","Resistance","Stroke rate","Notes"]];data.entries.forEach(e=>(e.sets||[]).forEach((s,i)=>rows.push([e.date,e.group,e.name,e.type,i+1,s.weight??"",e.unit||"",s.reps??"",s.time??s.seconds??"",s.distance??"",s.speed??"",s.incline??"",s.steps??"",s.level??"",s.calories??"",s.resistance??"",s.strokeRate??"",e.notes||""])));download(rows.map(r=>r.map(csvEscape).join(",")).join("\n"),"workout-history.csv","text/csv");}
function download(content,name,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
$("exportCsv").onclick=exportCsv;$("exportCsv2").onclick=exportCsv;
$("backupJson").onclick=()=>{const backup={...clone(data),backupCreatedAt:new Date().toISOString(),app:"Workout Log",formatVersion:7};download(JSON.stringify(backup,null,2),"workout-log-backup-"+today()+".json","application/json");$("backupMessage").textContent="Backup file created. Choose Save to Files or iCloud Drive in the iPhone share/download flow.";};
$("importJson").onclick=()=>$("jsonFile").click();$("importCsv").onclick=()=>$("csvFile").click();
$("jsonFile").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const incoming=JSON.parse(await f.text());if(!incoming||!Array.isArray(incoming.entries)||!Array.isArray(incoming.drafts))throw Error("This does not look like a Workout Log backup.");if(!confirm(`Restore backup with ${incoming.entries.length} records and ${incoming.drafts.length} unfinished workouts? This will merge with existing data and keep existing history.`))return;const seen=new Set(data.entries.map(x=>String(x.id)));incoming.entries.forEach(x=>{if(!seen.has(String(x.id)))data.entries.push(x)});const existingDraftIds=new Set(data.drafts.map(x=>String(x.id)));(incoming.drafts||[]).forEach(x=>{if(!existingDraftIds.has(String(x.id)))data.drafts.push(x)});data.catalog={...data.catalog,...(incoming.catalog||{})};data.custom={...data.custom,...(incoming.custom||{})};data.hidden=[...new Set([...data.hidden,...(incoming.hidden||[])])];persist();renderWorkout();$("backupMessage").textContent="Restore complete. Existing history was kept and backup records were merged.";}catch(err){alert("Could not restore this backup: "+err.message)}finally{e.target.value=""}};
function parseCsv(text){const rows=[];let row=[],field="",q=false;for(let i=0;i<text.length;i++){const c=text[i],n=text[i+1];if(c==='"'&&q&&n==='"'){field+='"';i++}else if(c==='"')q=!q;else if(c===","&&!q){row.push(field);field=""}else if((c==="\n"||c==="\r")&&!q){if(c==="\r"&&n==="\n")i++;row.push(field);if(row.some(v=>v!==""))rows.push(row);row=[];field=""}else field+=c}if(field||row.length){row.push(field);rows.push(row)}return rows}
$("csvFile").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const rows=parseCsv(await f.text()),head=rows.shift().map(x=>x.trim().toLowerCase()),idx=n=>head.indexOf(n.toLowerCase());if(idx("date")<0||idx("exercise")<0)throw Error("CSV needs Date and Exercise columns.");const map=new Map();rows.forEach(r=>{const get=n=>idx(n)<0?"":r[idx(n)]||"",name=get("Exercise"),date=get("Date");if(!name||!date)return;const key=[date,get("Muscle group"),name,get("Notes")].join("|");if(!map.has(key))map.set(key,{id:uid(),date,group:get("Muscle group")||"Other",name,type:get("Type")||"strength",unit:get("Unit")||"lb",notes:get("Notes"),sets:[]});const s={};["Weight","Reps","Time","Distance","Speed","Incline","Steps","Level","Calories","Resistance","Stroke rate"].forEach(k=>{const v=get(k);if(v!=="")s[k==="Stroke rate"?"strokeRate":k.toLowerCase()]=v});map.get(key).sets.push(s)});const items=[...map.values()];if(!items.length)throw Error("No workout rows found.");const existing=new Set(data.entries.map(e=>[e.date,e.group,e.name,summary(e)].join("|")));const fresh=items.filter(e=>!existing.has([e.date,e.group,e.name,summary(e)].join("|")));if(!confirm(`Found ${items.length} grouped workout records. Add ${fresh.length} records not already in your history?`))return;data.entries.push(...fresh);persist();renderHistory();$("backupMessage").textContent=`Imported ${fresh.length} new records. ${items.length-fresh.length} possible duplicates were skipped.`;}catch(err){alert("Could not import CSV: "+err.message)}finally{e.target.value=""}};
$("clearData").onclick=()=>{if(confirm("Delete ALL workout history, drafts, and custom exercises from this iPhone? This cannot be undone unless you have a backup.")){localStorage.removeItem(KEY);data=blankData();activeId=data.drafts[0].id;persist();renderWorkout();renderStats();}};
$("timerDisplay").textContent="01:30";
function formatTime(n){return String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0")}
function showTimer(){ $("timerDisplay").textContent=formatTime(timerRemaining);$("timerDisplay").classList.toggle("timer-done",timerRemaining===0)}
function stopTimer(){if(timerInterval){clearInterval(timerInterval);timerInterval=null}}
function startTimer(){stopTimer();if(timerRemaining<=0)timerRemaining=timerSeconds;timerInterval=setInterval(()=>{timerRemaining=Math.max(0,timerRemaining-1);showTimer();if(timerRemaining===0){stopTimer();if(navigator.vibrate)navigator.vibrate([250,100,250]);}},1000);showTimer()}
document.querySelectorAll("[data-seconds]").forEach(b=>b.onclick=()=>{timerSeconds=+b.dataset.seconds;timerRemaining=timerSeconds;data.settings.restSeconds=timerSeconds;persist();showTimer()});
$("startTimer").onclick=startTimer;$("resetTimer").onclick=()=>{stopTimer();timerRemaining=timerSeconds;showTimer()};
$("setCustomTimer").onclick=()=>{timerSeconds=Math.max(5,Math.min(3600,+$("customSeconds").value||90));timerRemaining=timerSeconds;showTimer()};
$("today").textContent=new Date().toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"});
if(data.settings?.restSeconds){timerSeconds=data.settings.restSeconds;timerRemaining=timerSeconds;showTimer()}
if(!data.activeId)data.activeId=activeId;
renderWorkout();persist();
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
})();