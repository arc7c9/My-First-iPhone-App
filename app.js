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
let data=load(), selectedKey="", timerInterval=null, timerHideTimeout=null, remaining=45, timerRunning=false;
let builderSelected=[], workoutPlan=[], activePlanIndex=0, activePlanRound=0, builderTab="All", workoutStartedAt=0;
function load(){
 let d={entries:[],custom:{},groups:Object.keys(defaults),unit:"lb",drafts:{},hidden:[],settings:{short:45,long:120},profile:{weight:"",height:""},units:{weight:"lb",distance:"mi",height:"in",energy:"kcal"},favorites:[]};
 try{
  const old=JSON.parse(localStorage.getItem(KEY)||"null");
  if(old){d={...d,...old,settings:{...d.settings,...old.settings},profile:{...d.profile,...old.profile},units:{...d.units,...old.units},drafts:old.drafts||{},favorites:Array.isArray(old.favorites)?old.favorites:[]}}
  else{
   const v3=JSON.parse(localStorage.getItem(V3KEY)||"null");
   if(v3){d.entries=(v3.entries||[]).map(e=>({id:e.id||Date.now(),date:e.date||todayKey(),group:e.group,exercise:e.name||e.exercise,setsData:e.sets||[],unit:e.unit||"lb",notes:e.notes||""}));}
  }
 }catch(e){}
 d.entries=(Array.isArray(d.entries)?d.entries:[]).filter(e=>e&&typeof e==="object").map((e,i)=>({...e,exercise:e.exercise||e.name||"",date:e.date?String(e.date):todayKey(),id:e.id??(Date.now()+i),setsData:Array.isArray(e.setsData)?e.setsData:(Array.isArray(e.sets)?e.sets:undefined)})).filter(e=>e.group&&e.exercise);
 d.groups=(Array.isArray(d.groups)?d.groups:Object.keys(defaults)).filter(g=>g!=="Other"); if(d.custom&&Object.prototype.hasOwnProperty.call(d.custom,"Other"))delete d.custom.Other;
 return d;
}
function persist(){localStorage.setItem(KEY,JSON.stringify(data));$("saveStatus")?.replaceChildren(document.createTextNode("Saved on this iPhone"))}
function fullBackup(){
 return {backupFormat:BACKUP_SCHEMA,backupVersion:BACKUP_VERSION,exportedAt:new Date().toISOString(),
  entries:clone(data.entries||[]),custom:clone(data.custom||{}),groups:clone(data.groups||Object.keys(defaults)),
  unit:data.unit||"lb",drafts:clone(data.drafts||{}),hidden:clone(data.hidden||[]),
  settings:{short:+data.settings?.short||45,long:+data.settings?.long||120},profile:clone(data.profile||{}),units:clone(data.units||{}),favorites:clone(data.favorites||[])};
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
  settings:{short:Math.max(5,+raw.settings?.short||45),long:Math.max(10,+raw.settings?.long||120)},profile:raw.profile||{},units:raw.units||{},favorites:Array.isArray(raw.favorites)?raw.favorites.filter(x=>typeof x==="string"):[]};
}
function groups(){return [...new Set([...(data.groups||Object.keys(defaults)),...Object.keys(data.custom||{})])].filter(g=>g!=="Other")}
function exercises(g){return [...new Set([...(defaults[g]||[]),...(data.custom[g]||[])])].filter(n=>!data.hidden.includes(g+"::"+n))}
function setsFor(e){if(Array.isArray(e.setsData))return e.setsData;return Array.from({length:Math.max(1,+e.sets||1)},()=>({weight:+e.weight||0,reps:+e.reps||10}))}
function latest(g,x){return data.entries.filter(e=>e.group===g&&(e.exercise||e.name)===x).sort((a,b)=>String(b.date||"").localeCompare(String(a.date||""))||(+b.id||0)-(+a.id||0))[0]}
function renderLastLogged(prev){
 const box=$("lastInfo");if(!box)return;
 if(!prev){box.textContent="No Previous Entry Yet. Starting Suggestion: 3 Sets × 10 Reps.";return;}
 const date=prev.date?prettyDate(prev.date):"Date unavailable";
 if(prev.cardioData){box.innerHTML=`<b>Last Logged:</b> ${esc(date)}<br>${esc(describeCardio(prev))}`;return;}
 const ss=setsFor(prev);const note=String(prev.notes||"").trim();
 box.innerHTML=`<b>Last Logged:</b> ${esc(date)}<br>${esc(ss.map((set,i)=>`Set ${i+1}: ${set.weight??0} ${prev.unit||data.unit||"lb"} × ${set.reps??10}`).join(" · "))}${note?`<br><b>Previous Note:</b> ${esc(note)}`:""}`;
}
function draftKey(g,x){return g+"::"+x}
const cardioFields={
 Treadmill:[['time','Time','min'],['distance','Distance','mi'],['speed','Speed','mph'],['incline','Incline','%'],['calories','Calories','kcal']],
 Bike:[['time','Time','min'],['distance','Distance','mi'],['speed','Speed','mph'],['resistance','Resistance','level'],['calories','Calories','kcal']],
 Elliptical:[['time','Time','min'],['distance','Distance','mi'],['speed','Speed','mph'],['resistance','Resistance','level'],['calories','Calories','kcal']],
 'Stair Stepper':[['time','Time','min'],['steps','Steps','steps'],['level','Level','level'],['calories','Calories','kcal']],
 Rower:[['time','Time','min'],['distance','Distance','m'],['resistance','Resistance','level'],['strokeRate','Stroke Rate','spm'],['calories','Calories','kcal']]
};
function isCardio(g,x){return g==='Cardio'&&!!cardioFields[x]}
function readCardio(){const out={};document.querySelectorAll('#cardioFields input').forEach(i=>out[i.dataset.field]=i.value);return out}
function renderCardio(values={}){const x=$("exercise").value,fields=cardioFields[x]||[];$("cardioFields").innerHTML=fields.map(([key,label,unit])=>`<label for="cardio-${key}">${label} <span class="optional">(${unit})</span></label><input id="cardio-${key}" data-field="${key}" type="number" min="0" step="any" inputmode="decimal" placeholder="${label}" value="${esc(values[key]??'')}">`).join('');$("cardioFields").querySelectorAll('input').forEach(i=>i.addEventListener('input',()=>saveDraft(true)))}
function readRows(){return [...$("setRows").querySelectorAll(".set-row")].map(r=>({weight:r.querySelector(".set-weight").value,reps:r.querySelector(".set-reps").value,completed:r.dataset.completed==="true"}))}
function renderRows(rows){const currentIndex=rows.findIndex(s=>!s.completed);$("setRows").innerHTML=rows.map((s,i)=>`<div class="set-row${s.completed?' set-completed':''}${i===currentIndex?' current-set':''}" data-index="${i}" data-completed="${s.completed?'true':'false'}"><span class="set-number">${i+1}</span><input class="set-weight" type="number" min="0" step=".5" inputmode="decimal" placeholder="0" value="${esc(s.weight??"")}" aria-label="Set ${i+1} weight"><input class="set-reps" type="number" min="1" step="1" inputmode="numeric" value="${esc(s.reps??10)}" aria-label="Set ${i+1} reps"><button class="complete-set${s.completed?' checked':''}" type="button" aria-label="${s.completed?'Set completed':'Complete set'}" aria-pressed="${s.completed?'true':'false'}">✓</button><button class="remove-set" type="button" aria-label="Remove set" title="Remove set">×</button></div>`).join("");
 $("setRows").querySelectorAll("input").forEach(i=>{i.addEventListener("focus",()=>i.select());i.addEventListener("input",()=>saveDraft(true));});
 $("setRows").querySelectorAll(".complete-set").forEach(b=>b.onclick=()=>{const row=b.closest('.set-row'),rows=readRows(),idx=+row.dataset.index;if(!rows[idx].reps||+rows[idx].reps<1){alert('Enter valid reps before completing this set.');return;}rows[idx].completed=!rows[idx].completed;renderRows(rows);saveDraft(true);renderPlan();updateWorkoutProgress();if(rows[idx].completed){const allDone=rows.every(x=>x.completed);const current=workoutPlan[activePlanIndex];if(current&&current.kind!=="single"){const nextInGroup=findNextInCurrentGroup(activePlanIndex);if(nextInGroup){setTimer(data.settings.short,true);activePlanIndex=nextInGroup.i;loadPlanExercise(activePlanIndex);}else{const nextGroup=findNextUnfinished(activePlanIndex,current.groupId);if(nextGroup){setTimer(data.settings.long,true);activePlanIndex=nextGroup.i;loadPlanExercise(activePlanIndex);}else{setTimer(data.settings.long,true);updateRestNext();}}}else if(allDone){/* Standalone exercises can share a groupId when added together; do not exclude that ID or the next standalone exercise will be skipped. */const next=findNextUnfinished(activePlanIndex,null);if(next){setTimer(data.settings.long,true);activePlanIndex=next.i;loadPlanExercise(activePlanIndex);}else{setTimer(data.settings.long,true);updateRestNext();}}else{setTimer(data.settings.short,true);}}});
  $("setRows").querySelectorAll(".remove-set").forEach(b=>b.onclick=()=>{const rows=readRows();if(rows.length<=1){alert("At least one set is required.");return;}const idx=+b.closest(".set-row").dataset.index;rows.splice(idx,1);renderRows(rows);saveDraft(true);});
}
function saveDraft(touched=false){if(!$("group").value||!$("exercise").value)return;const k=draftKey($("group").value,$("exercise").value),old=data.drafts[k]||{};data.drafts[k]={group:$("group").value,exercise:$("exercise").value,setsData:isCardio($("group").value,$("exercise").value)?[]:readRows(),cardioData:isCardio($("group").value,$("exercise").value)?readCardio():null,notes:$("notes").value,startedAt:old.startedAt||new Date().toISOString(),touched:!!(old.touched||touched)};persist();updateWorkoutProgress()}
function fillGroupSelect(el,selected){el.innerHTML=`<option value="">Select a muscle group</option>`+groups().map(g=>`<option value="${esc(g)}">${esc(g)}</option>`).join("");el.value=selected&&groups().includes(selected)?selected:""}
function populateExercises(keep){const g=$("group").value,list=exercises(g);$("exercise").innerHTML=list.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join("");if(keep&&list.includes(keep))$("exercise").value=keep;else if(list.length)$("exercise").selectedIndex=0;updateExercise()}
function updateExercise(skipDraft=false){
 const g=$("group").value,x=$("exercise").value;if(!g||!x)return;
 const cardio=isCardio(g,x),prev=latest(g,x),k=draftKey(g,x),draft=data.drafts[k];
 const heading=$("exerciseHeading");if(heading)heading.textContent=x;
 $("strengthFields").classList.toggle('hidden',cardio);$("cardioFields").classList.toggle('hidden',!cardio);
 if(cardio){const values=draft?.cardioData||(prev?.cardioData)||{};renderCardio(values);renderLastLogged(prev);$("notes").value=draft?.notes||"";}
 else {renderLastLogged(prev);if(draft){renderRows(clone(draft.setsData||[{weight:"",reps:10},{weight:"",reps:10},{weight:"",reps:10}]));$("notes").value=draft.notes||""}
 else if(prev){const ss=setsFor(prev);renderRows(ss.map(s=>({...s,weight:s.weight??""})));$("notes").value=""}
 else{renderRows([{weight:"",reps:10},{weight:"",reps:10},{weight:"",reps:10}]);$("notes").value=""}}
 const media=mediaFor(x);$("exerciseInfo").classList.toggle("hidden",!media);$("mediaInfo").classList.add("hidden");if(!skipDraft)saveDraft();
}
function renderBuilder(){
 const tab=$("builderTab");
 const tabs=["All",...groups()];
 if(!tabs.includes(builderTab))builderTab="All";
 $("builderTabs").innerHTML=tabs.map(g=>`<button type="button" role="tab" aria-selected="${builderTab===g}" class="builder-tab ${builderTab===g?'active':''}" data-builder-tab="${esc(g)}">${esc(g)}</button>`).join("");
 $("builderTabs").querySelectorAll("button").forEach(b=>b.onclick=()=>{builderTab=b.dataset.builderTab;renderBuilder()});
 const q=$("builderSearch").value.trim().toLowerCase();
 let items=(builderTab==="All"?groups().flatMap(g=>exercises(g).map(exercise=>({group:g,exercise}))):exercises(builderTab).map(exercise=>({group:builderTab,exercise})));
 if(q)items=items.filter(x=>(x.exercise+" "+x.group).toLowerCase().includes(q));
 const fav=data.favorites||[];
 const favoriteItems=items.filter(x=>fav.includes(draftKey(x.group,x.exercise)));
 const ordinary=items.filter(x=>!fav.includes(draftKey(x.group,x.exercise)));
 const renderItem=x=>{const key=draftKey(x.group,x.exercise),isFav=fav.includes(key),checked=builderSelected.some(y=>y.group===x.group&&y.exercise===x.exercise),alreadyAdded=workoutPlan.some(y=>y.group===x.group&&y.exercise===x.exercise);return `<div class="builder-choice ${checked?'selected':''} ${alreadyAdded?'already-added':''}"><label class="builder-choice-pick"><input type="checkbox" value="${esc(x.exercise)}" data-group="${esc(x.group)}" ${checked?'checked':''} ${alreadyAdded?'disabled':''}><span><b>${esc(x.exercise)}</b><small>${esc(x.group)}${alreadyAdded?' · Already added':''}</small></span></label><button type="button" class="favorite-toggle ${isFav?'is-favorite':''}" data-favorite="${esc(key)}" aria-label="${isFav?'Remove from':'Add to'} favorites">${isFav?'★':'☆'}</button></div>`};
 $("builderChoices").innerHTML=(favoriteItems.length?`<div class="builder-subhead">${builderTab==="All"?"Favorites":"Favorites"}</div>${favoriteItems.map(renderItem).join("")}`:"")+(ordinary.length?`${favoriteItems.length?`<div class="builder-subhead">${builderTab==="All"?"All Exercises":"Exercises"}</div>`:""}${ordinary.map(renderItem).join("")}`:"")||'<p class="empty">No matching exercises found.</p>';
 $("builderChoices").querySelectorAll('input[type="checkbox"]').forEach(i=>i.onchange=()=>{const item={group:i.dataset.group,exercise:i.value};if(i.checked){if(!builderSelected.some(x=>x.group===item.group&&x.exercise===item.exercise))builderSelected.push(item)}else builderSelected=builderSelected.filter(x=>!(x.group===item.group&&x.exercise===item.exercise));renderBuilder()});
 $("builderChoices").querySelectorAll('[data-favorite]').forEach(b=>b.onclick=()=>{const key=b.dataset.favorite;data.favorites=data.favorites||[];data.favorites=data.favorites.includes(key)?data.favorites.filter(x=>x!==key):[...data.favorites,key];persist();renderBuilder()});
 const n=builderSelected.length;$("builderPanel").classList.toggle("has-selection",n>0);$("builderSelection").innerHTML=n?`<b>Selected in order:</b><ol>${builderSelected.map(x=>`<li>${esc(x.exercise)} <small>${esc(x.group)}</small></li>`).join("")}</ol>`:'<span class="hint">No exercises selected yet.</span>';
 $("addAsSelected").textContent=n===1?'Add Exercise (1)':n===2?'Add Superset (2)':n>=3?`Add Circuit (${n})`:'Add Exercise (0)';$("addAsGroup").textContent=`Add Exercises (${n})`;$('addAsSelected').disabled=n===0;$('addAsGroup').disabled=n===0;
}
function openBuilder(){builderSelected=[];$("builderPanel").classList.remove("has-selection");builderTab="All";$("builderSearch").value="";$("builderPanel").classList.remove("hidden");renderBuilder();requestAnimationFrame(()=>$("builderPanel").scrollIntoView({behavior:"smooth",block:"start",inline:"nearest"}));}
function addPlan(kind){if(!builderSelected.length)return;if(!workoutStartedAt)workoutStartedAt=Date.now();const id=Date.now();builderSelected.forEach((x,i)=>{const k=draftKey(x.group,x.exercise),old=data.drafts[k];if(old&&!isCardio(x.group,x.exercise)){old.setsData=(old.setsData||[]).map(r=>({...r,completed:false}));old.touched=false;}workoutPlan.push({...x,kind,groupId:id,order:i});});persist();activePlanIndex=workoutPlan.length-builderSelected.length;activePlanRound=0;$("builderPanel").classList.add("hidden");$("activeWorkout").classList.remove("hidden");$("builderLaunch")?.classList.add("hidden");renderPlan();loadPlanExercise(activePlanIndex);builderSelected=[];}
function planProgressMarkup(x){const rows=data.drafts[draftKey(x.group,x.exercise)]?.setsData||[];const total=rows.length||3,done=rows.filter(r=>r.completed).length;return `<span class="plan-progress-count">${done}/${total}</span><span class="plan-progress-bars">${Array.from({length:total},(_,i)=>`<i class="${rows[i]?.completed?'done':''}"></i>`).join('')}</span>`;}
function renderPlan(){updateWorkoutDashboard();const root=$("activeExerciseTabs");const groupsById=[];workoutPlan.forEach((x,i)=>{let g=groupsById.find(y=>y.id===x.groupId);if(!g){g={id:x.groupId,kind:x.kind,items:[]};groupsById.push(g)}g.items.push({...x,i})});root.innerHTML=groupsById.map(g=>`<section class="plan-group ${g.items.length>1&&g.kind!=='single'?'linked-group':''} ${g.items.some(x=>x.i===activePlanIndex)?'current-group':''}"><div class="plan-group-label"><span>${g.kind==='circuit'?'⟳':g.kind==='superset'?'⇄':'•'}</span>${g.kind==='circuit'?'Circuit':g.kind==='superset'?'Superset': 'Exercise'}${g.items.length>1?` · ${g.items.length}`:''}</div><div class="plan-group-items">${g.items.map(x=>`<div class="plan-tab-wrap"><button type="button" class="exercise-tab ${x.i===activePlanIndex?'active':''} ${(data.drafts[draftKey(x.group,x.exercise)]?.setsData||[]).length&&(data.drafts[draftKey(x.group,x.exercise)].setsData||[]).every(r=>r.completed)?'exercise-complete':''}" data-plan-index="${x.i}"><b>${esc(x.exercise)}</b><small>${esc(x.group)}</small><span class="plan-set-progress">${planProgressMarkup(x)}</span></button><button class="remove-plan-item" type="button" data-remove-plan="${x.i}" aria-label="Remove ${esc(x.exercise)}">×</button></div>`).join('')}</div></section>`).join("");root.querySelectorAll("[data-plan-index]").forEach(b=>b.onclick=()=>{activePlanIndex=+b.dataset.planIndex;loadPlanExercise(activePlanIndex)});const activeTab=root.querySelector(".exercise-tab.active");if(activeTab){const scroller=activeTab.closest(".plan-group-items");if(scroller){const tabRect=activeTab.getBoundingClientRect(),scrollRect=scroller.getBoundingClientRect();if(tabRect.left<scrollRect.left+8)scroller.scrollBy({left:tabRect.left-scrollRect.left-12,behavior:"smooth"});else if(tabRect.right>scrollRect.right-8)scroller.scrollBy({left:tabRect.right-scrollRect.right+12,behavior:"smooth"});}}root.querySelectorAll('[data-remove-plan]').forEach(b=>b.onclick=()=>removePlanItem(+b.dataset.removePlan));const count=workoutPlan.length;$("planDescription").textContent=`${count} exercise${count===1?'':'s'} · ${groupsById.filter(g=>g.kind==='circuit'||g.kind==='superset').length} grouped block${groupsById.length===1?'':'s'}`;$("openBuilder").textContent="＋ Build Workout";if($("queueAddWorkout"))$("queueAddWorkout").onclick=openBuilder;}
function removePlanItem(i){const item=workoutPlan[i];if(!item)return;if(!confirm(`Remove ${item.exercise} from this workout? Its unfinished draft will be kept.`))return;workoutPlan.splice(i,1);if(!workoutPlan.length){activePlanIndex=0;$('activeWorkout').classList.add('hidden');$('builderLaunch')?.classList.remove('hidden');$('openBuilder').textContent='＋ Build Workout';$('exerciseArea').classList.add('hidden');return;}if(i<activePlanIndex)activePlanIndex--;else if(i===activePlanIndex)activePlanIndex=Math.min(i,workoutPlan.length-1);loadPlanExercise(activePlanIndex)}
function renderExerciseHistory(){if(!$("exerciseHistoryPanel").classList.contains("hidden")){closeExerciseHistory();return;}const x=$("exercise").value,g=$("group").value;if(!x||!g)return;const entries=data.entries.filter(e=>e.group===g&&(e.exercise||e.name)===x).sort((a,b)=>String(b.date||"").localeCompare(String(a.date||""))||(+b.id||0)-(+a.id||0));$("exerciseHistoryTitle").textContent=x+" History";$("exerciseHistoryContent").innerHTML=entries.length?entries.map(e=>{const date=e.date?prettyDate(e.date):"Date unavailable";const body=e.cardioData?esc(describeCardio(e)):esc(setsFor(e).map((s,i)=>`Set ${i+1}: ${s.weight??0} ${e.unit||data.unit||"lb"} × ${s.reps??10}`).join(" · "));return `<article class="exercise-history-entry"><strong>${esc(date)}</strong>${body}${e.notes?`<div><b>Note:</b> ${esc(e.notes)}</div>`:""}</article>`}).join(""):'<p class="personal-best-empty">No previous workouts recorded for this exercise yet.</p>';$("exerciseHistoryPanel").classList.remove("hidden");$("exerciseHistoryBtn").setAttribute("aria-expanded","true");$("lastInfo").classList.add("hidden");$("mediaInfo").classList.add("hidden");}
function closeExerciseHistory(){$("exerciseHistoryPanel").classList.add("hidden");$("exerciseHistoryBtn").setAttribute("aria-expanded","false");$("lastInfo").classList.remove("hidden");if(mediaFor($("exercise").value))$("mediaInfo").classList.remove("hidden");}
function finishWorkout(){if(!workoutPlan.length)return;const count=workoutPlan.length;const title=$("workoutName")?.value.trim()||workoutPlan.map(x=>x.exercise).join(', ');if(!confirm(`Finish this workout with ${count} exercise${count===1?'':'s'}?`))return;clearInterval(timerInterval);clearTimeout(timerHideTimeout);timerRunning=false;updateWorkoutDashboard();const now=new Date().toISOString(),started=workoutStartedAt||Date.now();const duration=Math.max(0,Math.floor((Date.now()-started)/60000));const calories=$("workoutCalories")?.textContent||"—";let totalSets=0,totalVolume=0,completedExercises=0;const bests=[];workoutPlan.forEach(x=>{const k=draftKey(x.group,x.exercise),d=data.drafts[k];if(!d)return;if(isCardio(x.group,x.exercise)){if(d.cardioData&&Object.values(d.cardioData).some(v=>v!==''&&Number(v)>0)){data.entries.push({id:Date.now()+data.entries.length,date:todayKey(),group:x.group,exercise:x.exercise,cardioData:d.cardioData,notes:d.notes||'',startedAt:d.startedAt,endedAt:now});completedExercises++;}delete data.drafts[k];return;}const rows=d.setsData||[],done=rows.filter(r=>r.completed);if(done.length){const prior=data.entries.filter(e=>e.group===x.group&&(e.exercise||e.name)===x.exercise).flatMap(e=>setsFor(e)).reduce((m,s)=>Math.max(m,+s.weight||0),0);const best=done.reduce((m,s)=>Math.max(m,+s.weight||0),0);if(best>prior)bests.push({exercise:x.exercise,group:x.group,weight:best,unit:data.unit||'lb',prior});totalSets+=done.length;totalVolume+=done.reduce((v,r)=>v+(+r.weight||0)*(+r.reps||0),0);completedExercises++;data.entries.push({id:Date.now()+data.entries.length,date:todayKey(),group:x.group,exercise:x.exercise,setsData:rows.map(r=>({weight:+r.weight||0,reps:+r.reps||10})),unit:data.unit||'lb',notes:d.notes||'',startedAt:d.startedAt,endedAt:now});}delete data.drafts[k];});persist();renderToday();$("celebrationWorkoutName").textContent=title;$("celebrationDuration").textContent=duration<60?`${duration} min`:`${Math.floor(duration/60)}h ${String(duration%60).padStart(2,'0')}m`;$("celebrationExercises").textContent=String(completedExercises);$("celebrationSets").textContent=String(totalSets);$("celebrationVolume").textContent=`${Math.round(totalVolume).toLocaleString()} ${data.unit||'lb'}`;$("celebrationCalories").textContent=calories;$("personalBestList").innerHTML=bests.length?bests.map(b=>`<div class="personal-best-item"><span class="trophy">🏆</span><div><strong>${esc(b.exercise)}</strong><small>New heaviest set: ${esc(b.weight)} ${esc(b.unit)}${b.prior?` (previous best ${esc(b.prior)} ${esc(b.unit)})`:" · First recorded performance"}</small></div></div>`).join(""):'<p class="personal-best-empty">No new weight records this time. Every workout counts.</p>';$("workoutPanel").classList.remove("hidden");$("workoutPanel").querySelectorAll(":scope > section.panel").forEach(section=>{if(section.id!=="workoutCelebration")section.classList.add("hidden")});$("activeWorkout").classList.add("hidden");$("builderPanel").classList.add("hidden");$("exerciseArea").classList.add("hidden");$("builderLaunch").classList.add("hidden");$("workoutCelebration").classList.remove("hidden");$("restDock").classList.add("hidden");$("builderPanel").classList.add("hidden");$("activeWorkout").classList.add("hidden");$("exerciseArea").classList.add("hidden");workoutPlan=[];activePlanIndex=0;activePlanRound=0;workoutStartedAt=0;$("workoutName").dataset.edited="";$("workoutName").value="Workout";window.scrollTo({top:0,behavior:'smooth'});}

function loadPlanExercise(i){const x=workoutPlan[i];if(!x)return;fillGroupSelect($("group"),x.group);$("exerciseArea").classList.remove("hidden");populateExercises(x.exercise);renderPlan();updateWorkoutProgress();updateRestNext();}
function clearPlan(){if(!confirm("Clear the current workout queue? Unfinished exercise drafts will be kept."))return;workoutPlan=[];activePlanIndex=0;activePlanRound=0;$("activeWorkout").classList.add("hidden");$("group").value="";$("exerciseArea").classList.add("hidden");}
function mediaFor(name){let m={};try{m=JSON.parse(document.getElementById("mediaManifest").textContent)}catch(e){}return Object.values(m.exercises||{}).find(x=>(x.aliases||[x.name]).some(a=>a.toLowerCase()===String(name).toLowerCase()))}
function setTimer(seconds,auto=false){remaining=seconds;window.restDuration=seconds;renderTimer();if(auto)startTimer()}
function renderTimer(){const value=String(Math.floor(remaining/60)).padStart(2,"0")+":"+String(remaining%60).padStart(2,"0");if($("timerDisplay"))$("timerDisplay").textContent=value;const dock=$("restDockTime");if(dock)dock.textContent=value;const fill=$("restProgressFill");if(fill)fill.style.width=(remaining/Math.max(1,window.restDuration||remaining)*100)+"%"}
function startTimer(){clearInterval(timerInterval);clearTimeout(timerHideTimeout);timerRunning=true;$("restDock").classList.remove("hidden");if($("timerDisplay"))$("timerDisplay").classList.remove("timer-done");timerInterval=setInterval(()=>{remaining=Math.max(0,remaining-1);renderTimer();if(!remaining){clearInterval(timerInterval);timerRunning=false;if($("timerDisplay"))$("timerDisplay").classList.add("timer-done");$("restDockTime").textContent="DONE";timerHideTimeout=setTimeout(()=>$("restDock").classList.add("hidden"),2500)}},1000);updateRestNext()}

function isPlanItemUnfinished(x){if(isCardio(x.group,x.exercise))return true;const draft=data.drafts[draftKey(x.group,x.exercise)];const rows=draft?.setsData||[];/* A newly added exercise may not have a draft until it is first opened. Treat it as unfinished, not as already complete. */return !draft||!rows.length||rows.some(r=>!r.completed);}
function findNextUnfinished(from=activePlanIndex,excludeGroupId=null){if(!workoutPlan.length)return null;for(let step=1;step<=workoutPlan.length;step++){const i=(from+step)%workoutPlan.length,x=workoutPlan[i];if(x.groupId!==excludeGroupId&&isPlanItemUnfinished(x))return {...x,i};}return null;}
function findNextInCurrentGroup(from=activePlanIndex){const current=workoutPlan[from];if(!current)return null;for(let step=1;step<=workoutPlan.length;step++){const i=(from+step)%workoutPlan.length,x=workoutPlan[i];if(x.groupId===current.groupId&&isPlanItemUnfinished(x))return {...x,i};}return null;}
function nextPlanAfterCompletion(from=activePlanIndex){const current=workoutPlan[from];if(!current)return null;if(current.kind!=="single"){const inGroup=findNextInCurrentGroup(from);if(inGroup)return inGroup;}return findNextUnfinished(from,current.groupId);}
function updateRestNext(){
 const current=workoutPlan[activePlanIndex];
 let target=null;
 if(current&&isPlanItemUnfinished(current)){
  // activePlanIndex is the selected destination. A completed final exercise
  // must not be presented as the next item when no unfinished work remains.
  target={...current,i:activePlanIndex};
 }
 const done=!target;
 let setNumber=0;
 if(target&&!isCardio(target.group,target.exercise)){
  const rows=data.drafts[draftKey(target.group,target.exercise)]?.setsData||[];
  const nextSet=rows.findIndex(r=>!r.completed);
  setNumber=nextSet>=0?nextSet+1:0;
 }
 $("restNextLabel").textContent=done?"":"UP NEXT";
 $("restNextExercise").textContent=target?target.exercise:"";
 $("restNextSet").textContent=target?(setNumber?`Set ${setNumber}`:"All sets complete"):"";
 $("restCompleteActions").classList.toggle("hidden",!done);
 $("restNextInfo").classList.toggle("hidden",done);
}
function updateWorkoutDashboard(){
 const all=workoutPlan.reduce((a,x)=>{const d=data.drafts[draftKey(x.group,x.exercise)]||{};const rows=d.setsData||[];if(!isCardio(x.group,x.exercise)){a.total+=rows.length||3;a.done+=rows.filter(r=>r.completed).length;a.volume+=rows.filter(r=>r.completed).reduce((v,r)=>v+(+r.weight||0)*(+r.reps||0),0);}else{const mins=+(d.cardioData?.time||0);a.cardioMinutes+=mins;const c=+(d.cardioData?.calories||0);a.cardioCalories+=c;}return a;},{done:0,total:0,volume:0,cardioMinutes:0,cardioCalories:0});
 const pct=all.total?Math.round(all.done/all.total*100):0;const bar=$("workoutProgressBar"),fill=$("workoutProgressFill");if(bar){bar.setAttribute("aria-valuenow",String(pct));}if(fill)fill.style.width=pct+"%";
 const count=$("workoutProgress");if(count)count.textContent=`${all.done}/${all.total} sets complete`;if($("workoutProgressPct"))$("workoutProgressPct").textContent=pct+"%";
 const elapsed=workoutStartedAt?Math.max(0,Math.floor((Date.now()-workoutStartedAt)/60000)):0;if($("workoutDuration"))$("workoutDuration").textContent=elapsed<60?`${elapsed} min`:`${Math.floor(elapsed/60)}h ${String(elapsed%60).padStart(2,"0")}m`;
 const bw=+(data.profile?.weight||0);const kg=(data.units?.weight||data.unit)==="kg"?bw:bw/2.20462;
 // Rough workload-based estimate: completed reps, external load, exercise category and body weight. Rest/idle time is excluded.
 let strengthKcal=0;
 if(bw){for(const x of workoutPlan){if(isCardio(x.group,x.exercise))continue;const d=data.drafts[draftKey(x.group,x.exercise)]||{};for(const set of (d.setsData||[]).filter(r=>r.completed&&(+r.reps||0)>0)){const reps=Math.max(0,+set.reps||0),load=Math.max(0,+set.weight||0);if(!reps)continue;const loadKg=(data.unit||"lb")==="kg"?load:load/2.20462;const ratio=loadKg/Math.max(1,kg);const category=/squat|deadlift|lunge|leg press|row|pull|bench|press/i.test(x.exercise)?1.25:/curl|raise|fly|extension|pushdown/i.test(x.exercise)?0.9:1;strengthKcal+=0.012*kg*reps*Math.sqrt(1+ratio)*category;}}}
 const kcal=Math.round(strengthKcal+all.cardioCalories);if($("workoutCalories"))$("workoutCalories").textContent=bw?`~${kcal} ${data.units?.energy||"kcal"}`:"Set weight in Settings";
 if($("workoutVolume"))$("workoutVolume").textContent=`${Math.round(all.volume).toLocaleString()} ${data.unit||"lb"}`;if($("workoutExerciseCount"))$("workoutExerciseCount").textContent=String(workoutPlan.length);
 const name=$("workoutName");if(name&&!name.dataset.edited){const gs=[...new Set(workoutPlan.map(x=>x.group))];name.value=gs.length===1?`${gs[0]} Workout`:gs.length===2?`${gs[0]} & ${gs[1]} Workout`:gs.length?`${gs[0]} + ${gs.length-1} Muscle Groups Workout`:"Workout";}
}
function updateWorkoutProgress(){if(workoutPlan.length&&$("activeExerciseTabs")){$("activeExerciseTabs").querySelectorAll(".exercise-tab").forEach(b=>{const x=workoutPlan[+b.dataset.planIndex];if(x){const p=b.querySelector(".plan-set-progress");if(p)p.outerHTML=`<span class="plan-set-progress">${planProgressMarkup(x)}</span>`;const rows=data.drafts[draftKey(x.group,x.exercise)]?.setsData||[];b.classList.toggle("exercise-complete",rows.length>0&&rows.every(r=>r.completed));}});}updateWorkoutDashboard();}

function applyTheme(theme){const chosen=theme==="light"?"light":"dark";document.documentElement.dataset.theme=chosen;localStorage.setItem("workout-log-theme",chosen);const b=$("themeToggle");if(b){b.innerHTML=chosen==="dark"?'<svg class="sun-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>':'☾' ;b.setAttribute("aria-label",chosen==="dark"?"Switch to light mode":"Switch to dark mode");b.title=chosen==="dark"?"Light Mode":"Dark Mode"}}
function toggleTheme(){applyTheme(document.documentElement.dataset.theme==="dark"?"light":"dark")}
function loadProfileSettings(){const p=data.profile||{},u=data.units||{};$("weightUnitPref").value=u.weight||data.unit||"lb";$("distanceUnitPref").value=u.distance||"mi";$("heightUnitPref").value=u.height||"in";$("energyUnitPref").value=u.energy||"kcal";$("profileWeight").placeholder=`Body weight (${$("weightUnitPref").value})`;$("profileHeight").placeholder=`Height (${$("heightUnitPref").value})`;$("profileWeight").value=p.weight??"";$("profileHeight").value=p.height??"";document.querySelectorAll(".pref-toggle").forEach(b=>b.classList.toggle("active",$(b.dataset.pref).value===b.dataset.value));}
function saveAllSettings(){data.profile={weight:$("profileWeight").value,height:$("profileHeight").value};data.units={weight:$("weightUnitPref").value,distance:$("distanceUnitPref").value,height:$("heightUnitPref").value,energy:$("energyUnitPref").value};data.unit=data.units.weight;data.settings.short=Math.max(5,+$("shortRest").value||45);data.settings.long=Math.max(10,+$("longRest").value||120);$("profileWeight").placeholder=`Body weight (${data.units.weight})`;$("profileHeight").placeholder=`Height (${data.units.height})`;document.querySelectorAll(".unit").forEach(b=>b.classList.toggle("active",b.dataset.unit===data.unit));persist();updateWorkoutProgress();}
function restoreAllDefaults(){if(!confirm("Restore all default settings? Body measurements, unit preferences, and rest timer settings will be reset."))return;data.profile={weight:"",height:""};data.units={weight:"lb",distance:"mi",height:"in",energy:"kcal"};data.unit="lb";data.settings={short:45,long:120};loadProfileSettings();$("shortRest").value=45;$("longRest").value=120;saveAllSettings();}
function showView(name){const views={workout:"workoutPanel",manage:"managePanel",backup:"backupPanel",data:"dataPanel",history:"historyPanel"};Object.entries(views).forEach(([key,id])=>$(id).classList.toggle("hidden",key!==name));document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===name));$("menuPop").classList.add("hidden");$("historyBtn").setAttribute("aria-expanded","false");if(name==="manage")renderManage();if(name==="backup"){loadProfileSettings();$("shortRest").value=data.settings.short;$("longRest").value=data.settings.long;}if(name==="history")renderHistory();window.scrollTo(0,0)}
function submitExercise(){
 const g=$("group").value,x=$("exercise").value,cardio=isCardio(g,x),rows=cardio?[]:readRows(),cardioData=cardio?readCardio():null;
 if(!g||!x||(cardio?!Object.values(cardioData).some(v=>v!==''&&Number(v)>0):(!rows.length||rows.some(s=>!s.reps||+s.reps<1)))){alert(cardio?"Enter At Least One Cardio Measurement.":"Enter At Least One Set With Valid Reps.");return}
 const k=draftKey(g,x),draft=data.drafts[k]||{startedAt:new Date().toISOString()};const now=new Date().toISOString(),otherDrafts=Object.values(data.drafts).filter(d=>draftKey(d.group,d.exercise)!==k&&d.touched===true),circuit=otherDrafts.length>0;
 const e={id:Date.now(),date:todayKey(),group:g,exercise:x,setsData:cardio?[]:rows.map(s=>({weight:+s.weight||0,reps:+s.reps})),...(cardio?{cardioData}:{unit:data.unit||"lb"}),notes:$("notes").value.trim(),startedAt:draft.startedAt,endedAt:now,circuit};
 data.entries.push(e);delete data.drafts[k];persist();renderToday();if(!cardio)setTimer(circuit?data.settings.short:data.settings.long,true);$("savedMsg").textContent=cardio?"Cardio Session Saved.":"Workout Saved. Rest Timer Started.";fillGroupSelect($("group"),"");$("exerciseArea").classList.add("hidden");$("notes").value="";$("setRows").innerHTML="";$("cardioFields").innerHTML="";$("lastInfo").textContent="Select a muscle group to log your next workout.";
}
function renderToday(){
 const today=todayKey();
 const todays=data.entries.filter(e=>e.date===today);
 let arr=todays;
 if(!arr.length&&data.entries.length){
  const latestDate=data.entries.reduce((latest,e)=>e.date>latest?e.date:latest,"");
  arr=data.entries.filter(e=>e.date===latestDate);
 }
 arr=arr.sort((a,b)=>b.id-a.id);
 $("sessionCount").textContent=arr.length?`${arr.length} ${arr.length===1?"entry":"entries"}`:"0 entries";
 $("todayEntries").innerHTML=arr.length?arr.map(entryHTML).join(""):'<div class="empty">No Recent Workouts Yet.</div>';
 bindEntryActions($("todayEntries"));
}
function describeCardio(e){const fields=cardioFields[e.exercise]||[];return fields.filter(([k])=>e.cardioData?.[k]!==undefined&&e.cardioData[k]!==''&&e.cardioData[k]!==null).map(([k,label,unit])=>`${label}: ${e.cardioData[k]} ${unit}`).join(' · ')}
function describeSets(e){return setsFor(e).map((s,i)=>`S${i+1}: ${s.weight||0} ${e.unit} × ${s.reps}`).join(" · ")}
function entryHTML(e){return `<div class="entry" data-entry-id="${esc(e.id)}"><strong>${esc(e.exercise)}</strong><small>${esc(e.group)} · ${prettyDate(e.date)}<br>${esc(e.cardioData?describeCardio(e):describeSets(e))}${e.notes?"<br>"+esc(e.notes):""}</small><div class="entry-actions"><button class="text-btn" type="button" data-edit-entry="${esc(e.id)}">Edit</button><button class="text-btn danger-text" type="button" data-delete-entry="${esc(e.id)}">Delete</button></div></div>`}
function renderHistory(){const a=[...data.entries].sort((x,y)=>y.date.localeCompare(x.date)||y.id-x.id);$("historyEntries").innerHTML=a.length?a.map(entryHTML).join(""):'<div class="empty">No workouts logged yet.</div>';bindEntryActions($("historyEntries"))}
function editEntry(id){
 const e=data.entries.find(x=>String(x.id)===String(id));if(!e)return;
 const date=prompt("Workout date (YYYY-MM-DD):",e.date);if(date===null)return;if(!/^\d{4}-\d{2}-\d{2}$/.test(date)){alert("Enter the date as YYYY-MM-DD.");return;}
 const group=prompt("Muscle group:",e.group);if(group===null)return;if(!group.trim()||group.trim()==="Other"){alert("Enter a valid muscle group.");return;}
 const exercise=prompt("Exercise:",e.exercise);if(exercise===null)return;if(!exercise.trim())return;
 const notes=prompt("Notes:",e.notes||"");if(notes===null)return;
 const cardio=isCardio(group.trim(),exercise.trim());let setsData=e.setsData||[],cardioData=e.cardioData||null;
 if(cardio){cardioData={...(cardioData||{})};for(const [key,label,unit] of cardioFields[exercise.trim()]){const value=prompt(`${label} (${unit}):`,cardioData[key]??"");if(value===null)return;if(value!==""&&(!Number.isFinite(Number(value))||Number(value)<0)){alert(`Enter a valid ${label.toLowerCase()} value.`);return;}cardioData[key]=value;}}
 else {const raw=prompt("Strength sets as JSON array (each set has weight and reps):",JSON.stringify(setsFor(e)));if(raw===null)return;try{const parsed=JSON.parse(raw);if(!Array.isArray(parsed)||!parsed.length||parsed.some(x=>!x||!Number.isFinite(Number(x.reps))||Number(x.reps)<1||!Number.isFinite(Number(x.weight??0))||Number(x.weight??0)<0))throw Error();setsData=parsed.map(x=>({weight:Number(x.weight)||0,reps:Number(x.reps)}));}catch{alert('Sets were not valid. Use an array such as [{"weight":20,"reps":10}].');return;}cardioData=null;}
 Object.assign(e,{date,group:group.trim(),exercise:exercise.trim(),notes:notes.trim(),...(cardio?{cardioData,setsData:[]}:{setsData,unit:e.unit||data.unit||"lb"})});persist();renderToday();renderHistory();
}
function deleteEntry(id){const e=data.entries.find(x=>String(x.id)===String(id));if(!e)return;if(!confirm(`Delete ${e.exercise} from ${prettyDate(e.date)}? This cannot be undone.`))return;data.entries=data.entries.filter(x=>String(x.id)!==String(id));persist();renderToday();renderHistory();}
function bindEntryActions(root){root.onclick=ev=>{const edit=ev.target.closest('[data-edit-entry]'),del=ev.target.closest('[data-delete-entry]');if(edit)editEntry(edit.dataset.editEntry);else if(del)deleteEntry(del.dataset.deleteEntry)}}
function renderManage(selected){const keep=selected!==undefined?selected:$("manageGroup").value;fillGroupSelect($("manageGroup"),keep||$("group").value);const g=$("manageGroup").value;$("manageTitle").textContent=g?g+" Exercises":"Exercises";$("manageList").innerHTML=g?(exercises(g).map(n=>`<div class="manage-item"><span>${esc(n)}</span><button class="text-btn" data-rename="${esc(n)}">Rename</button><button class="text-btn" data-hide="${esc(n)}">Hide</button></div>`).join("")||'<p class="empty">No Exercises In This Group.</p>'):'<p class="empty">Select a Muscle Group to Manage Its Exercises.</p>';}
function addExerciseTo(g){const n=prompt("Exercise name:");if(!n||!n.trim())return;data.custom[g]=[...(data.custom[g]||[]),n.trim()];persist();renderManage();if(g===$("group").value)populateExercises(n.trim())}
$("openBuilder").onclick=openBuilder;$("closeBuilder").onclick=()=>$("builderPanel").classList.add("hidden");$("builderSearch").addEventListener("input",renderBuilder);
$("addAsSelected").onclick=()=>addPlan(builderSelected.length===1?"single":builderSelected.length===2?"superset":"circuit");
$("addAsGroup").onclick=()=>addPlan("single");$("workoutName").addEventListener("input",()=>{$("workoutName").dataset.edited="true"});$("finishWorkout").onclick=finishWorkout;$("manageFromBuilder").onclick=()=>{ $("builderPanel").classList.add("hidden");showView("manage");};
$("group").onchange=()=>{$("exerciseArea").classList.remove("hidden");populateExercises()};
$("exercise").onchange=updateExercise;
$("addExercise").onclick=()=>{if(!$("group").value){alert("Select a Muscle Group First.");return;}addExerciseTo($("group").value)};
$("addSet").onclick=()=>{let a=readRows(),last=a.at(-1)||{weight:"",reps:10,completed:false};a.push({...last,completed:false});renderRows(a);saveDraft(true)};

$("notes").addEventListener("input",()=>saveDraft(true));
document.querySelectorAll(".unit").forEach(b=>b.onclick=()=>{document.querySelectorAll(".unit").forEach(x=>x.classList.toggle("active",x===b));data.unit=b.dataset.unit;persist()});
$("historyBtn").addEventListener("click",e=>{e.preventDefault();e.stopPropagation();const opening=$("menuPop").classList.contains("hidden");$("menuPop").classList.toggle("hidden",!opening);$("historyBtn").setAttribute("aria-expanded",String(opening));});
document.addEventListener("click",e=>{if(!$("menuPop").classList.contains("hidden")&&!e.target.closest(".menu-wrap")){$("menuPop").classList.add("hidden");$("historyBtn").setAttribute("aria-expanded","false")}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){$("menuPop").classList.add("hidden");$("historyBtn").setAttribute("aria-expanded","false")}});
document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>showView(b.dataset.view));
document.querySelectorAll("[data-closeview]").forEach(b=>b.onclick=()=>showView("workout"));

$("restMinus").onclick=()=>{remaining=Math.max(0,remaining-15);renderTimer();if(!remaining){clearInterval(timerInterval);timerRunning=false;$("restDock").classList.add("hidden")}};$("restPlus").onclick=()=>{remaining+=15;renderTimer()};$("restSkip").onclick=()=>{clearInterval(timerInterval);clearTimeout(timerHideTimeout);timerRunning=false;remaining=0;renderTimer();$("restDock").classList.add("hidden")};$("restAddWorkout").onclick=()=>{openBuilder();};$("restFinishWorkout").onclick=finishWorkout;$("exerciseHistoryBtn").onclick=renderExerciseHistory;$("closeExerciseHistory").onclick=closeExerciseHistory;$("celebrationDone").onclick=()=>{$("workoutCelebration").classList.add("hidden");$("workoutPanel").classList.remove("hidden");$("workoutPanel").querySelectorAll(":scope > section.panel").forEach(section=>section.classList.remove("hidden"));$("activeWorkout").classList.add("hidden");$("builderPanel").classList.add("hidden");$("exerciseArea").classList.add("hidden");$("builderLaunch").classList.remove("hidden");$("openBuilder").textContent="＋ Build Workout";window.scrollTo({top:0,behavior:"smooth"});};
["profileWeight","profileHeight","weightUnitPref","distanceUnitPref","heightUnitPref","energyUnitPref","shortRest","longRest"].forEach(id=>$(id).addEventListener("input",()=>{if(id.endsWith("UnitPref")){if(id==="weightUnitPref")$("profileWeight").placeholder=`Body weight (${$(id).value})`;if(id==="heightUnitPref")$("profileHeight").placeholder=`Height (${$(id).value})`;}saveAllSettings();}));
document.querySelectorAll(".pref-toggle").forEach(b=>b.addEventListener("click",()=>{const select=$(b.dataset.pref);select.value=b.dataset.value;document.querySelectorAll(`.pref-toggle[data-pref="${b.dataset.pref}"]`).forEach(x=>x.classList.toggle("active",x===b));if(b.dataset.pref==="weightUnitPref")$("profileWeight").placeholder=`Body weight (${b.dataset.value})`;if(b.dataset.pref==="heightUnitPref")$("profileHeight").placeholder=`Height (${b.dataset.value})`;saveAllSettings();}));
$("restoreAllDefaults").onclick=restoreAllDefaults;
$("manageGroup").onchange=()=>renderManage($("manageGroup").value);
$("toggleNewGroup").onclick=()=>{const row=$("newGroupRow"),opening=row.classList.contains("hidden");row.classList.toggle("hidden");$("toggleNewGroup").setAttribute("aria-expanded",String(opening));if(opening)$("newGroup").focus();};
$("addGroup").onclick=()=>{const n=$("newGroup").value.trim();if(!n)return;if(n.toLowerCase()==="other"){alert("Other Is Not A Muscle Group.");return;}if(!data.groups.includes(n))data.groups.push(n);$("newGroup").value="";persist();$("newGroupRow").classList.add("hidden");$("toggleNewGroup").setAttribute("aria-expanded","false");renderManage(n)};
$("manageAddExercise").onclick=()=>{if(!$("manageGroup").value){alert("Select a Muscle Group First.");return;}addExerciseTo($("manageGroup").value)};
$("manageList").onclick=e=>{const b=e.target.closest("button");if(!b)return;const g=$("manageGroup").value,n=b.dataset.rename||b.dataset.hide;if(b.dataset.rename){const nn=prompt("New exercise name:",n);if(nn&&nn.trim()){data.custom[g]=[...(data.custom[g]||[]),nn.trim()];data.hidden=[...(data.hidden||[]),g+"::"+n];}}else if(b.dataset.hide){data.hidden=[...(data.hidden||[]),g+"::"+n]}persist();renderManage()};
$("exerciseInfo").onclick=()=>{const m=mediaFor($("exercise").value);if(!m)return;$("mediaInfo").innerHTML=`<div class="media-image-wrap"><img src="${esc(m.image)}" alt="${esc(m.name)}"><button class="media-close" type="button" aria-label="Close exercise illustration" title="Close">×</button></div><p>${esc(m.steps.join(" "))}</p>`;$("mediaInfo").classList.toggle("hidden");const close=$("mediaInfo").querySelector(".media-close");if(close)close.onclick=()=> $("mediaInfo").classList.add("hidden")};
$("backupExport").onclick=()=>download("workout-log-full-backup.json",JSON.stringify(fullBackup(),null,2),"application/json");
$("backupFile").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{
 const raw=JSON.parse(await f.text());const restored=normalizeBackup(raw);
 if(!confirm(`Restore ${restored.entries.length} workout entries and ${Object.values(restored.custom).reduce((n,a)=>n+a.length,0)} custom exercises? This replaces the data currently in this app.`)){e.target.value="";return;}
 data=restored;persist();fillGroupSelect($("group"),"");$("group").selectedIndex=0;$("exerciseArea").classList.add("hidden");renderToday();renderHistory();renderManage();
 $("shortRest").value=data.settings.short;$("longRest").value=data.settings.long;
 document.querySelectorAll(".unit").forEach(b=>b.classList.toggle("active",b.dataset.unit===data.unit));alert("Full backup restored, including custom exercises and settings.");
 }catch(err){alert("That backup file could not be read or has an unsupported format. No existing data was changed.");}finally{e.target.value=""}};
$("csvExport").onclick=()=>{const rows=[["Date","Muscle Group","Exercise","Set","Weight","Unit","Reps","Cardio Details","Notes"]];data.entries.forEach(e=>{if(e.cardioData)rows.push([e.date,e.group,e.exercise,"","","","",describeCardio(e),e.notes||""]);else setsFor(e).forEach((s,i)=>rows.push([e.date,e.group,e.exercise,i+1,s.weight,e.unit,s.reps,"",e.notes||""]));});download("workout-history.csv",rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\n"),"text/csv")};
function download(name,text,type){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
document.getElementById("themeToggle").addEventListener("click",e=>{e.preventDefault();e.stopPropagation();toggleTheme();});applyTheme(localStorage.getItem("workout-log-theme")||"dark");
// Every destination is a complete page; start on the workout log.
showView("workout");
$("today").textContent=new Date().toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"});
fillGroupSelect($("group"),"");$("group").selectedIndex=0;
if(data.unit){document.querySelectorAll(".unit").forEach(b=>b.classList.toggle("active",b.dataset.unit===data.unit))}else data.unit="lb";
$("shortRest").value=data.settings.short;$("longRest").value=data.settings.long;renderToday();setTimer(data.settings.short);
function mediaManifestLoad(){fetch("./exercise-media/manifest.json").then(r=>r.json()).then(m=>{document.body.insertAdjacentHTML("beforeend",`<script type="application/json" id="mediaManifest">${JSON.stringify(m).replace(/</g,"\\u003c")}<\/script>`)}).catch(()=>{});}
mediaManifestLoad();
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js"));
setInterval(()=>{if(workoutPlan.length)updateWorkoutDashboard()},15000);
})();