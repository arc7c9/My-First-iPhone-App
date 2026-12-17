const $=id=>document.getElementById(id);
const KEY="workout-log-v1";
const defaults={
 Chest:["Bench Press","Incline Dumbbell Press","Chest Fly","Push-ups"],
 Back:["Lat Pulldown","Seated Cable Row","Dumbbell Row","Pull-ups"],
 Shoulders:["Shoulder Press","Lateral Raise","Rear Delt Fly"],
 Biceps:["Dumbbell Curl","Hammer Curl","Preacher Curl"],
 Triceps:["Triceps Pushdown","Overhead Triceps Extension","Close-Grip Bench Press"],
 Legs:["Squat","Leg Press","Romanian Deadlift","Leg Curl","Calf Raise"],
 Abs:["Crunch","Plank","Leg Raise"],Cardio:["Treadmill","Bike","Elliptical"],Other:["Other"]
};
let data=JSON.parse(localStorage.getItem(KEY)||'{"entries":[],"custom":{},"unit":"lb"}');
const todayKey=()=>new Date().toLocaleDateString("en-CA");
$("today").textContent=new Date().toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"});
function save(){localStorage.setItem(KEY,JSON.stringify(data))}
function exercises(group){return [...new Set([...(defaults[group]||[]),...(data.custom[group]||[])])]}
function setsFor(e){
 if(e.setsData && Array.isArray(e.setsData)) return e.setsData;
 // Convert workouts saved by the earlier version.
 return Array.from({length:Math.max(1,+e.sets||1)},()=>({weight:+e.weight||0,reps:+e.reps||10}));
}
function latest(group,exercise){return data.entries.filter(e=>e.group===group&&e.exercise===exercise).sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id)[0]}
function prettyDate(s){return new Date(s+"T12:00:00").toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"})}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function renderSetRows(rows){
 const holder=$("setRows");
 holder.innerHTML=rows.map((s,i)=>`<div class="set-row" data-index="${i}">
   <span class="set-number">${i+1}</span>
   <input class="set-weight" type="number" min="0" step="0.5" inputmode="decimal" placeholder="0" value="${s.weight??0}" aria-label="Set ${i+1} weight">
   <input class="set-reps" type="number" min="1" step="1" inputmode="numeric" value="${s.reps??10}" aria-label="Set ${i+1} reps">
   <button class="remove-set" type="button" aria-label="Remove set ${i+1}" ${rows.length===1?"disabled":""}>×</button>
 </div>`).join("");
 holder.querySelectorAll(".remove-set").forEach(b=>b.addEventListener("click",()=>{const rows=readSetRows();rows.splice(+b.closest(".set-row").dataset.index,1);renderSetRows(rows)}));
}
function readSetRows(){return [...$("setRows").querySelectorAll(".set-row")].map(r=>({weight:+r.querySelector(".set-weight").value||0,reps:+r.querySelector(".set-reps").value||0}))}
function populateExercises(keep){const g=$("group").value;const list=exercises(g);$("exercise").innerHTML=list.map(x=>`<option>${esc(x)}</option>`).join("");if(keep&&list.includes(keep))$("exercise").value=keep;updateLast()}
function updateLast(){
 const g=$("group").value,x=$("exercise").value,prev=latest(g,x);
 if(prev){
   const prevSets=setsFor(prev);
   const summary=prevSets.map((s,i)=>`Set ${i+1}: ${s.weight} ${prev.unit} × ${s.reps}`).join(" · ");
   $("lastInfo").innerHTML=`<b>Last logged:</b> ${prettyDate(prev.date)}<br>${esc(summary)}<br><span>Each set below is prefilled from your last session. Change any weight or reps independently.</span>`;
   renderSetRows(prevSets.map(s=>({...s})));
 }else{
   $("lastInfo").textContent="No previous entry for this exercise yet. Starting suggestion: 3 sets × 10 reps.";
   renderSetRows([{weight:0,reps:10},{weight:0,reps:10},{weight:0,reps:10}]);
 }
 $("notes").value="";
}
$("group").addEventListener("change",()=>{const yes=!!$("group").value;$("exerciseArea").classList.toggle("hidden",!yes);if(yes)populateExercises()});
$("exercise").addEventListener("change",updateLast);
$("addExercise").addEventListener("click",()=>{const name=prompt("Name this exercise:");if(!name||!name.trim())return;const g=$("group").value;data.custom[g]=[...(data.custom[g]||[]),name.trim()];save();populateExercises(name.trim())});
$("addSet").addEventListener("click",()=>{const rows=readSetRows();const last=rows[rows.length-1]||{weight:0,reps:10};rows.push({...last});renderSetRows(rows)});
document.querySelectorAll(".unit").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".unit").forEach(x=>x.classList.remove("active"));b.classList.add("active");data.unit=b.dataset.unit;save()}));
$("saveBtn").addEventListener("click",()=>{
 const group=$("group").value,exercise=$("exercise").value,setsData=readSetRows();
 if(!group||!exercise||!setsData.length||setsData.some(s=>s.reps<1||s.reps===0)){alert("Enter at least one set with a valid rep count.");return}
 const e={id:Date.now(),date:todayKey(),group,exercise,setsData,unit:data.unit||"lb",notes:$("notes").value.trim()};
 data.entries.push(e);save();$("savedMsg").textContent="Saved. Your next session will start with these individual set numbers.";renderToday();updateLast();
});
$("historyBtn").onclick=()=>{$("historyPanel").classList.remove("hidden");renderHistory();$("historyPanel").scrollIntoView({behavior:"smooth"})};
$("closeHistory").onclick=()=>$("historyPanel").classList.add("hidden");
function describeSets(e){return setsFor(e).map((s,i)=>`S${i+1}: ${s.weight} ${e.unit} × ${s.reps}`).join(" · ")}
function entryHTML(e){return `<div class="entry"><strong>${esc(e.exercise)}</strong><small>${esc(e.group)} · ${prettyDate(e.date)}<br>${esc(describeSets(e))}${e.notes?"<br>"+esc(e.notes):""}</small></div>`}
function renderToday(){const arr=data.entries.filter(e=>e.date===todayKey()).sort((a,b)=>b.id-a.id);$("sessionCount").textContent=`${arr.length} ${arr.length===1?"entry":"entries"}`;$("todayEntries").innerHTML=arr.length?arr.map(entryHTML).join(""):'<div class="empty">Nothing logged today. Your saved exercises will appear here.</div>'}
function renderHistory(){const arr=[...data.entries].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);$("historyEntries").innerHTML=arr.length?arr.map(entryHTML).join(""):'<div class="empty">No workouts logged yet.</div>'}
$("exportBtn").onclick=()=>{
 const rows=[["Date","Muscle group","Exercise","Set number","Weight","Unit","Reps","Notes"]];
 data.entries.forEach(e=>setsFor(e).forEach((s,i)=>rows.push([e.date,e.group,e.exercise,i+1,s.weight,e.unit,s.reps,e.notes||""])));
 const csv=rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\n");
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="workout-history.csv";a.click();URL.revokeObjectURL(a.href)
};
if(data.unit){document.querySelectorAll(".unit").forEach(b=>b.classList.toggle("active",b.dataset.unit===data.unit))}else data.unit="lb";
renderToday();
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js"));
