(()=>{"use strict";
const $=id=>document.getElementById(id);
const KEY="workout-log-v1", V3KEY="workout-log-v3";
const BACKUP_SCHEMA="workout-log-full-backup", BACKUP_VERSION=1;
const defaults={
 Chest:["Bench Press","Incline Dumbbell Press","Chest Fly","Push-ups"],
 Back:["Lat Pulldown","Seated Cable Row","Dumbbell Row","Pull-ups"],
 Shoulders:["Shoulder Press","Lateral Raise","Rear Delt Fly","Reverse Dumbbell Fly"],
 Biceps:["Dumbbell Curl","Hammer Curl","Preacher Curl"],
 Triceps:["Triceps Pushdown","Overhead Triceps Extension","Close-Grip Bench Press"],
 Legs:["Squat","Leg Press","Romanian Deadlift","Leg Curl","Calf Raise"],
 Abs:["Crunch","Plank","Leg Raise"],Cardio:["Treadmill","Bike","Elliptical","Stair Stepper","Rower"]
};
const clone=x=>JSON.parse(JSON.stringify(x));
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const todayKey=()=>new Date().toLocaleDateString("en-CA");
const prettyDate=s=>new Date(s+"T12:00:00").toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"});
let data=load(), selectedKey="", timerInterval=null, remaining=45, timerRunning=false;
function load(){
 let d={entries:[],custom:{},groups:Object.keys(defaults),unit:"lb",drafts:{},hidden:[],settings:{short:45,long:120}};
 try{
  const old=JSON.parse(localStorage.getItem(KEY)||"null");
  if(old){d={...d,...old,settings:{...d.settings,...old.settings},drafts:old.drafts||{}}}
  else{
   const v3=JSON.parse(localStorage.getItem(V3KEY)||"null");
   if(v3){d.entries=(v3.entries||[]).map(e=>({id:e.id||Date.now(),date:e.date||todayKey(),group:e.group,exercise:e.name||e.exercise,setsData:e.sets||[],unit:e.unit||"lb",notes:e.notes||""}));}
  }
 }catch(e){}
 d.groups=(Array.isArray(d.groups)?d.groups:Object.keys(defaults)).filter(g=>g!=="Other"); if(d.custom&&Object.prototype.hasOwnProperty.call(d.custom,"Other"))delete d.custom.Other;
 return d;
}
function persist(){localStorage.setItem(KEY,JSON.stringify(data));$("saveStatus")?.replaceChildren(document.createTextNode("Saved on this iPhone"))}
function fullBackup(){
 return {backupFormat:BACKUP_SCHEMA,backupVersion:BACKUP_VERSION,exportedAt:new Date().toISOString(),
  entries:clone(data.entries||[]),custom:clone(data.custom||{}),groups:clone(data.groups||Object.keys(defaults)),
  unit:data.unit||"lb",drafts:clone(data.drafts||{}),hidden:clone(data.hidden||[]),
  settings:{short:+data.settings?.short||45,long:+data.settings?.long||120}};
}
function normalizeBackup(raw){
 if(!raw||typeof raw!=="object"||!Array.isArray(raw.entries))throw Error("Missing workout entries");
 const cleanEntries=raw.entries.map((e,i)=>{
  if(!e||typeof e!=="object"||!e.exercise||!e.group)throw Error("Invalid workout entry");
  const sets=Array.isArray(e.setsData)?e.setsData:(Array.isArray(e.sets)?e.sets:[]);
  return {...e,id:e.id??(Date.now()+i),date:e.date||todayKey(),group:String(e.group),exercise:String(e.exercise),
   setsData:sets.map(s=>({weight:s.weight??0,reps:s.reps??10})),unit:e.unit||raw.unit||"lb",notes:e.notes||""};
 });
 const custom={};Object.entries(raw.custom&&typeof raw.custom==="object"?raw.custom:{}).forEach(([g,list])=>{if(g!=="Other"&&Array.isArray(list))custom[g]=[...new Set(list.map(String).map(x=>x.trim()).filter(Boolean))]});
 const groups=[...new Set([...(Array.isArray(raw.groups)?raw.groups.map(String):Object.keys(defaults)),...Object.keys(custom)])].filter(g=>g!=="Other");
 return {entries:cleanEntries,custom,groups,unit:raw.unit==="kg"?"kg":"lb",
  drafts:raw.drafts&&typeof raw.drafts==="object"?raw.drafts:{},hidden:Array.isArray(raw.hidden)?raw.hidden:[],
  settings:{short:Math.max(5,+raw.settings?.short||45),long:Math.max(10,+raw.settings?.long||120)}};
}
function groups(){return [...new Set([...(data.groups||Object.keys(defaults)),...Object.keys(data.custom||{})])].filter(g=>g!=="Other")}
function exercises(g){return [...new Set([...(defaults[g]||[]),...(data.custom[g]||[])])].filter(n=>!data.hidden.includes(g+"::"+n))}
function setsFor(e){if(Array.isArray(e.setsData))return e.setsData;return Array.from({length:Math.max(1,+e.sets||1)},()=>({weight:+e.weight||0,reps:+e.reps||10}))}
function latest(g,x){return data.entries.filter(e=>e.group===g&&e.exercise===x).sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id)[0]}
function draftKey(g,x){return g+"::"+x}
function readRows(){return [...$("setRows").querySelectorAll(".set-row")].map(r=>({weight:r.querySelector(".set-weight").value,reps:r.querySelector(".set-reps").value}))}
function renderRows(rows){$("setRows").innerHTML=rows.map((s,i)=>`<div class="set-row" data-index="${i}"><span class="set-number">${i+1}</span><input class="set-weight" type="number" min="0" step=".5" inputmode="decimal" placeholder="0" value="${esc(s.weight??"")}" aria-label="Set ${i+1} weight"><input class="set-reps" type="number" min="1" step="1" inputmode="numeric" value="${esc(s.reps??10)}" aria-label="Set ${i+1} reps"><button class="remove-set" type="button" aria-label="Remove set">×</button></div>`).join("");
 $("setRows").querySelectorAll(".remove-set").forEach(b=>b.onclick=()=>{let a=readRows();if(a.length>1)a.splice(+b.closest(".set-row").dataset.index,1);renderRows(a);saveDraft()});
 $("setRows").querySelectorAll("input").forEach(i=>i.addEventListener("input",saveDraft));
}
function saveDraft(){if(!$("group").value||!$("exercise").value)return;const k=draftKey($("group").value,$("exercise").value);data.drafts[k]={group:$("group").value,exercise:$("exercise").value,setsData:readRows(),notes:$("notes").value,startedAt:data.drafts[k]?.startedAt||new Date().toISOString()};persist()}
function fillGroupSelect(el,selected){el.innerHTML=`<option value="">Select a muscle group</option>`+groups().map(g=>`<option value="${esc(g)}">${esc(g)}</option>`).join("");el.value=selected&&groups().includes(selected)?selected:""}
function populateExercises(keep){const g=$("group").value,list=exercises(g);$("exercise").innerHTML=list.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join("");if(keep&&list.includes(keep))$("exercise").value=keep;else if(list.length)$("exercise").selectedIndex=0;updateExercise()}
function updateExercise(skipDraft=false){
 const g=$("group").value,x=$("exercise").value;if(!g||!x)return;
 const prev=latest(g,x),k=draftKey(g,x),draft=data.drafts[k];
 if(draft){$("lastInfo").innerHTML="<b>Unfinished entry saved.</b> Pick up where you left off.";renderRows(clone(draft.setsData));$("notes").value=draft.notes||""}
 else if(prev){const ss=setsFor(prev);$("lastInfo").innerHTML=`<b>Last logged:</b> ${prettyDate(prev.date)}<br>${esc(ss.map((s,i)=>`Set ${i+1}: ${s.weight||0} ${prev.unit} × ${s.reps}`).join(" · "))}<br><span>Previous values loaded. Adjust as needed.</span>`;renderRows(ss.map(s=>({...s,weight:""})));$("notes").value=""}
 else{$("lastInfo").textContent="No previous entry yet. Starting suggestion: 3 sets × 10 reps.";renderRows([{weight:"",reps:10},{weight:"",reps:10},{weight:"",reps:10}]);$("notes").value=""}
 const media=mediaFor(x);$("exerciseInfo").classList.toggle("hidden",!media);$("mediaInfo").classList.add("hidden");
 if(!skipDraft)saveDraft();
}
function mediaFor(name){let m={};try{m=JSON.parse(document.getElementById("mediaManifest").textContent)}catch(e){}return Object.values(m.exercises||{}).find(x=>(x.aliases||[x.name]).some(a=>a.toLowerCase()===String(name).toLowerCase()))}
function setTimer(seconds,auto=false){remaining=seconds;renderTimer();if(auto)startTimer()}
function renderTimer(){const value=String(Math.floor(remaining/60)).padStart(2,"0")+":"+String(remaining%60).padStart(2,"0");$("timerDisplay").textContent=value;const countdown=$("autoRestCountdown");if(countdown)countdown.textContent=value}
function startTimer(){clearInterval(timerInterval);timerRunning=true;$("timerDisplay").classList.remove("timer-done");$("autoRestStatus").classList.remove("hidden","rest-complete");$("autoRestStatus").firstChild.textContent="Resting · ";timerInterval=setInterval(()=>{remaining=Math.max(0,remaining-1);renderTimer();if(!remaining){clearInterval(timerInterval);timerRunning=false;$("timerDisplay").classList.add("timer-done");$("autoRestStatus").classList.add("rest-complete");$("autoRestStatus").firstChild.textContent="Rest Complete · ";$("autoRestCountdown").textContent="✓"}},1000)}

function showView(name){const views={workout:"workoutPanel",timer:"timerPanel",manage:"managePanel",backup:"backupPanel",history:"historyPanel"};Object.entries(views).forEach(([key,id])=>$(id).classList.toggle("hidden",key!==name));document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===name));$("menuPop").classList.add("hidden");$("historyBtn").setAttribute("aria-expanded","false");if(name==="manage")renderManage();if(name==="history")renderHistory();if(name==="timer"){ $("shortRest").value=data.settings.short;$("longRest").value=data.settings.long;renderTimer()};window.scrollTo(0,0)}
function submitExercise(){
 const g=$("group").value,x=$("exercise").value,rows=readRows();
 if(!g||!x||!rows.length||rows.some(s=>!s.reps||+s.reps<1)){alert("Enter at least one set with valid reps.");return}
 const k=draftKey(g,x),draft=data.drafts[k]||{startedAt:new Date().toISOString()};
 const now=new Date().toISOString(),otherDrafts=Object.values(data.drafts).filter(d=>draftKey(d.group,d.exercise)!==k);
 const circuit=otherDrafts.some(d=>new Date(d.startedAt)<=new Date(now));
 const e={id:Date.now(),date:todayKey(),group:g,exercise:x,setsData:rows.map(s=>({weight:+s.weight||0,reps:+s.reps})),unit:data.unit||"lb",notes:$("notes").value.trim(),startedAt:draft.startedAt,endedAt:now,circuit};
 data.entries.push(e);delete data.drafts[k];persist();renderToday();
 setTimer(circuit?data.settings.short:data.settings.long,true);
 $("savedMsg").textContent="Saved. Rest timer started.";updateExercise(true);
}
function renderToday(){const arr=data.entries.filter(e=>e.date===todayKey()).sort((a,b)=>b.id-a.id);$("sessionCount").textContent=`${arr.length} ${arr.length===1?"entry":"entries"}`;$("todayEntries").innerHTML=arr.length?arr.map(entryHTML).join(""):'<div class="empty">Nothing logged today. Your saved exercises will appear here.</div>'}
function describeSets(e){return setsFor(e).map((s,i)=>`S${i+1}: ${s.weight||0} ${e.unit} × ${s.reps}`).join(" · ")}
function entryHTML(e){return `<div class="entry"><strong>${esc(e.exercise)}</strong><small>${esc(e.group)} · ${prettyDate(e.date)}<br>${esc(describeSets(e))}${e.notes?"<br>"+esc(e.notes):""}</small></div>`}
function renderHistory(){const a=[...data.entries].sort((x,y)=>y.date.localeCompare(x.date)||y.id-x.id);$("historyEntries").innerHTML=a.length?a.map(entryHTML).join(""):'<div class="empty">No workouts logged yet.</div>'}
function renderManage(selected){const keep=selected!==undefined?selected:$("manageGroup").value;fillGroupSelect($("manageGroup"),keep||$("group").value);const g=$("manageGroup").value;$("manageTitle").textContent=g?g+" Exercises":"Exercises";$("manageList").innerHTML=g?(exercises(g).map(n=>`<div class="manage-item"><span>${esc(n)}</span><button class="text-btn" data-rename="${esc(n)}">Rename</button><button class="text-btn" data-hide="${esc(n)}">Hide</button></div>`).join("")||'<p class="empty">No Exercises In This Group.</p>'):'<p class="empty">Select a Muscle Group to Manage Its Exercises.</p>';}
function addExerciseTo(g){const n=prompt("Exercise name:");if(!n||!n.trim())return;data.custom[g]=[...(data.custom[g]||[]),n.trim()];persist();renderManage();if(g===$("group").value)populateExercises(n.trim())}
$("group").onchange=()=>{$("exerciseArea").classList.remove("hidden");populateExercises()};
$("exercise").onchange=updateExercise;
$("addExercise").onclick=()=>{if(!$("group").value){alert("Select a Muscle Group First.");return;}addExerciseTo($("group").value)};
$("addSet").onclick=()=>{let a=readRows(),last=a.at(-1)||{weight:"",reps:10};a.push({...last});renderRows(a);saveDraft()};
$("saveBtn").onclick=submitExercise;
$("notes").addEventListener("input",saveDraft);
document.querySelectorAll(".unit").forEach(b=>b.onclick=()=>{document.querySelectorAll(".unit").forEach(x=>x.classList.toggle("active",x===b));data.unit=b.dataset.unit;persist()});
$("historyBtn").onclick=()=>{const opening=$("menuPop").classList.contains("hidden");$("menuPop").classList.toggle("hidden");$("historyBtn").setAttribute("aria-expanded",String(opening))};
document.addEventListener("click",e=>{if(!$("menuPop").classList.contains("hidden")&&!e.target.closest(".menu-wrap")){$("menuPop").classList.add("hidden");$("historyBtn").setAttribute("aria-expanded","false")}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){$("menuPop").classList.add("hidden");$("historyBtn").setAttribute("aria-expanded","false")}});
document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>showView(b.dataset.view));
document.querySelectorAll("[data-closeview]").forEach(b=>b.onclick=()=>showView("workout"));

$("saveTimerSettings").onclick=()=>{data.settings.short=Math.max(5,+$("shortRest").value||45);data.settings.long=Math.max(10,+$("longRest").value||120);persist();alert("Timer Settings Saved.")};
$("restoreTimerDefaults").onclick=()=>{if(!confirm("Restore the Default Timer Settings?"))return;data.settings.short=45;data.settings.long=120;$("shortRest").value=45;$("longRest").value=120;persist();};
$("manageGroup").onchange=()=>renderManage($("manageGroup").value);
$("toggleNewGroup").onclick=()=>{const row=$("newGroupRow"),opening=row.classList.contains("hidden");row.classList.toggle("hidden");$("toggleNewGroup").setAttribute("aria-expanded",String(opening));if(opening)$("newGroup").focus();};
$("addGroup").onclick=()=>{const n=$("newGroup").value.trim();if(!n)return;if(n.toLowerCase()==="other"){alert("Other Is Not A Muscle Group.");return;}if(!data.groups.includes(n))data.groups.push(n);$("newGroup").value="";persist();$("newGroupRow").classList.add("hidden");$("toggleNewGroup").setAttribute("aria-expanded","false");renderManage(n)};
$("manageAddExercise").onclick=()=>{if(!$("manageGroup").value){alert("Select a Muscle Group First.");return;}addExerciseTo($("manageGroup").value)};
$("manageList").onclick=e=>{const b=e.target.closest("button");if(!b)return;const g=$("manageGroup").value,n=b.dataset.rename||b.dataset.hide;if(b.dataset.rename){const nn=prompt("New exercise name:",n);if(nn&&nn.trim()){data.custom[g]=[...(data.custom[g]||[]),nn.trim()];data.hidden=[...(data.hidden||[]),g+"::"+n];}}else if(b.dataset.hide){data.hidden=[...(data.hidden||[]),g+"::"+n]}persist();renderManage()};
$("exerciseInfo").onclick=()=>{const m=mediaFor($("exercise").value);if(!m)return;$("mediaInfo").innerHTML=`<img src="${esc(m.image)}" alt="${esc(m.name)}"><p>${esc(m.steps.join(" "))}</p>`;$("mediaInfo").classList.toggle("hidden")};
$("backupExport").onclick=()=>download("workout-log-full-backup.json",JSON.stringify(fullBackup(),null,2),"application/json");
$("backupFile").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{
 const raw=JSON.parse(await f.text());const restored=normalizeBackup(raw);
 if(!confirm(`Restore ${restored.entries.length} workout entries and ${Object.values(restored.custom).reduce((n,a)=>n+a.length,0)} custom exercises? This replaces the data currently in this app.`)){e.target.value="";return;}
 data=restored;persist();fillGroupSelect($("group"),"");$("group").selectedIndex=0;$("exerciseArea").classList.add("hidden");renderToday();renderHistory();renderManage();
 $("shortRest").value=data.settings.short;$("longRest").value=data.settings.long;
 document.querySelectorAll(".unit").forEach(b=>b.classList.toggle("active",b.dataset.unit===data.unit));alert("Full backup restored, including custom exercises and settings.");
 }catch(err){alert("That backup file could not be read or has an unsupported format. No existing data was changed.");}finally{e.target.value=""}};
$("csvExport").onclick=()=>{const rows=[["Date","Muscle group","Exercise","Set","Weight","Unit","Reps","Notes"]];data.entries.forEach(e=>setsFor(e).forEach((s,i)=>rows.push([e.date,e.group,e.exercise,i+1,s.weight,e.unit,s.reps,e.notes||""])));download("workout-history.csv",rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\n"),"text/csv")};
function download(name,text,type){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
// Every destination is a complete page; start on the workout log.
showView("workout");
$("today").textContent=new Date().toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"});
fillGroupSelect($("group"),"");$("group").selectedIndex=0;
if(data.unit){document.querySelectorAll(".unit").forEach(b=>b.classList.toggle("active",b.dataset.unit===data.unit))}else data.unit="lb";
$("shortRest").value=data.settings.short;$("longRest").value=data.settings.long;renderToday();setTimer(data.settings.short);
function mediaManifestLoad(){fetch("./exercise-media/manifest.json").then(r=>r.json()).then(m=>{document.body.insertAdjacentHTML("beforeend",`<script type="application/json" id="mediaManifest">${JSON.stringify(m).replace(/</g,"\\u003c")}<\/script>`)}).catch(()=>{});}
mediaManifestLoad();
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js"));
})();