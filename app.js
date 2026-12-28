(()=>{"use strict";
const $=id=>document.getElementById(id);
const KEY="workout-log-v1", V3KEY="workout-log-v3";
const BACKUP_SCHEMA="workout-log-full-backup", BACKUP_VERSION=1;
const defaults={"Chest":["Bench Press","Incline Dumbbell Press","Chest Fly","Push-ups","Flat Dumbbell Press","Incline Barbell Bench Press","Decline Bench Press","Machine Chest Press","Smith Machine Bench Press","Cable Chest Fly","Pec Deck","Dumbbell Pullover","Chest Dip"],"Back":["Lat Pulldown","Seated Cable Row","Dumbbell Row","Pull-ups","Barbell Row","Pendlay Row","T-Bar Row","Chest-Supported Row","Single-Arm Cable Row","Straight-Arm Pulldown","Close-Grip Lat Pulldown","Assisted Pull-up","Chin-up","Conventional Deadlift","Sumo Deadlift","Back Extension"],"Shoulders":["Shoulder Press","Lateral Raise","Rear Delt Fly","Reverse Dumbbell Fly","Arnold Press","Seated Dumbbell Shoulder Press","Machine Shoulder Press","Front Raise","Cable Lateral Raise","Face Pull","Upright Cable Row","Machine Reverse Fly","Landmine Press"],"Biceps":["Dumbbell Curl","Hammer Curl","Preacher Curl","Barbell Curl","EZ-Bar Curl","Incline Dumbbell Curl","Concentration Curl","Cable Curl","Spider Curl","Reverse Curl","Zottman Curl"],"Triceps":["Triceps Pushdown","Overhead Triceps Extension","Close-Grip Bench Press","Skull Crusher","Dumbbell Overhead Extension","Cable Overhead Extension","Single-Arm Triceps Pushdown","Reverse-Grip Pushdown","Bench Dip"],"Legs":["Squat","Leg Press","Romanian Deadlift","Leg Curl","Calf Raise","Front Squat","Goblet Squat","Bulgarian Split Squat","Walking Lunge","Reverse Lunge","Step-up","Hack Squat","Leg Extension","Seated Leg Curl","Hip Thrust","Glute Bridge","Good Morning","Standing Calf Raise","Seated Calf Raise","Hip Abduction Machine","Hip Adduction Machine"],"Abs":["Crunch","Plank","Leg Raise","Cable Crunch","Bicycle Crunch","Reverse Crunch","Hanging Knee Raise","Hanging Leg Raise","Ab Wheel Rollout","Dead Bug","Bird Dog","Russian Twist","Side Plank","Pallof Press"],"Cardio":["Treadmill","Bike","Elliptical","Stair Stepper","Rower","Outdoor Run","Walking","Incline Treadmill Walk","Spin Bike","Outdoor Cycling","Swimming","Ski Erg","Jump Rope","HIIT","Stair Climber"],"Other":["Other","Farmer's Carry","Suitcase Carry","Kettlebell Swing","Sled Push","Sled Pull","Battle Ropes","Turkish Get-Up"]};
const clone=x=>JSON.parse(JSON.stringify(x));
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dateKey=value=>{if(!value)return todayKey();const raw=String(value).trim();let m=raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);if(m)return `${m[1]}-${String(+m[2]).padStart(2,"0")}-${String(+m[3]).padStart(2,"0")}`;m=raw.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);if(m)return `${m[3]}-${String(+m[1]).padStart(2,"0")}-${String(+m[2]).padStart(2,"0")}`;const d=new Date(raw);return Number.isNaN(d.getTime())?todayKey():`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}; const todayKey=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
const prettyDate=s=>new Date(s+"T12:00:00").toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"});
let data=load(), selectedKey="", timerInterval=null, timerHideTimeout=null, remaining=45, timerRunning=false;
let builderMode="workout", routineEditingId=null, builderSelected=[], routineDraftItems=[], lastFinishedRoutineItems=[], lastFinishedRoutineName="", workoutPlan=[], activePlanIndex=0, activePlanRound=0, builderTab="All", workoutStartedAt=0, activeRoutineId=null;
let builderEquipment=[], builderEquipmentOpen=false;
let calendarMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1);
let calendarSelectedDay="Sunday";
let calendarSelectedDate=todayKey();
let autoNavigation=false;
function load(){
 let d={entries:[],custom:{},groups:Object.keys(defaults),unit:"lb",drafts:{},hidden:[],settings:{short:45,long:120},profile:{weight:"",height:""},units:{weight:"lb",distance:"mi",height:"in",energy:"kcal",weekStart:"Sunday"},favorites:[],routines:[],schedule:{},recurringSchedule:[]};
 try{
  const old=JSON.parse(localStorage.getItem(KEY)||"null");
  if(old){d={...d,...old,settings:{...d.settings,...old.settings},profile:{...d.profile,...old.profile},units:{...d.units,...old.units},drafts:old.drafts||{},favorites:Array.isArray(old.favorites)?old.favorites:[],routines:Array.isArray(old.routines)?old.routines:[],schedule:old.schedule&&typeof old.schedule==="object"?old.schedule:{},recurringSchedule:Array.isArray(old.recurringSchedule)?old.recurringSchedule:[],scheduleTimes:old.scheduleTimes&&typeof old.scheduleTimes==="object"?old.scheduleTimes:{}}}
  else{
   const v3=JSON.parse(localStorage.getItem(V3KEY)||"null");
   if(v3){d.entries=(v3.entries||[]).map(e=>({id:e.id||Date.now(),date:e.date||todayKey(),group:e.group,exercise:e.name||e.exercise,setsData:e.sets||[],unit:e.unit||"lb",notes:e.notes||""}));}
  }
 }catch(e){}
 d.entries=(Array.isArray(d.entries)?d.entries:[]).filter(e=>e&&typeof e==="object").map((e,i)=>({...e,exercise:e.exercise||e.name||"",date:dateKey(e.date),id:e.id??(Date.now()+i),setsData:Array.isArray(e.setsData)?e.setsData:(Array.isArray(e.sets)?e.sets:undefined)})).filter(e=>e.group&&e.exercise);
 d.scheduleTimes=d.scheduleTimes&&typeof d.scheduleTimes==="object"?d.scheduleTimes:{};
 d.groups=[...new Set([...Object.keys(defaults),...(Array.isArray(d.groups)?d.groups:[])])];
 return d;
}
const STOCK_ROUTINES=[["Full Body A",["Chest|Bench Press","Back|Lat Pulldown","Legs|Goblet Squat","Shoulders|Shoulder Press","Biceps|Dumbbell Curl","Triceps|Triceps Pushdown","Abs|Plank"]],["Full Body B",["Legs|Romanian Deadlift","Chest|Incline Dumbbell Press","Back|Seated Cable Row","Legs|Leg Press","Shoulders|Lateral Raise","Abs|Crunch"]],["Upper Body A",["Chest|Bench Press","Back|Barbell Row","Shoulders|Shoulder Press","Back|Lat Pulldown","Biceps|EZ-Bar Curl","Triceps|Triceps Pushdown"]],["Upper Body B",["Chest|Incline Dumbbell Press","Back|Chest-Supported Row","Chest|Cable Chest Fly","Shoulders|Face Pull","Biceps|Hammer Curl","Triceps|Skull Crusher"]],["Lower Body A",["Legs|Squat","Legs|Romanian Deadlift","Legs|Leg Press","Legs|Leg Curl","Legs|Calf Raise","Abs|Plank"]],["Lower Body B",["Legs|Front Squat","Legs|Hip Thrust","Legs|Bulgarian Split Squat","Legs|Leg Extension","Legs|Seated Leg Curl","Legs|Seated Calf Raise"]],["Push",["Chest|Bench Press","Chest|Incline Dumbbell Press","Shoulders|Shoulder Press","Shoulders|Lateral Raise","Triceps|Triceps Pushdown","Triceps|Overhead Triceps Extension"]],["Pull",["Back|Lat Pulldown","Back|Seated Cable Row","Back|Straight-Arm Pulldown","Shoulders|Face Pull","Biceps|EZ-Bar Curl","Biceps|Hammer Curl"]],["Leg Day",["Legs|Squat","Legs|Romanian Deadlift","Legs|Leg Press","Legs|Leg Curl","Legs|Leg Extension","Legs|Calf Raise"]],["Chest & Triceps",["Chest|Bench Press","Chest|Incline Dumbbell Press","Chest|Pec Deck","Chest|Cable Chest Fly","Triceps|Skull Crusher","Triceps|Triceps Pushdown"]],["Back & Biceps",["Back|Lat Pulldown","Back|Barbell Row","Back|Seated Cable Row","Back|Face Pull","Biceps|Barbell Curl","Biceps|Incline Dumbbell Curl"]],["Shoulders & Abs",["Shoulders|Shoulder Press","Shoulders|Lateral Raise","Shoulders|Rear Delt Fly","Shoulders|Face Pull","Abs|Cable Crunch","Abs|Hanging Knee Raise"]],["Dumbbell Full Body",["Legs|Goblet Squat","Chest|Flat Dumbbell Press","Back|Dumbbell Row","Legs|Romanian Deadlift","Shoulders|Arnold Press","Biceps|Hammer Curl","Triceps|Dumbbell Overhead Extension"]],["Beginner Full Body",["Legs|Leg Press","Chest|Machine Chest Press","Back|Lat Pulldown","Legs|Leg Curl","Shoulders|Shoulder Press","Abs|Dead Bug"]],["Core & Conditioning",["Abs|Plank","Abs|Dead Bug","Abs|Russian Twist","Cardio|Rower","Cardio|Bike","Cardio|Treadmill"]]];
function stockRoutineItems(spec,index){return spec.map((v,i)=>{const [group,exercise]=v.split("|");return {group,exercise,kind:"single",groupId:900000+index,order:i};});}
function installStockRoutines(){data.routines=Array.isArray(data.routines)?data.routines:[];STOCK_ROUTINES.forEach(([name,spec],i)=>{const stockId="stock-"+(i+1);if(!data.routines.some(r=>r.stockId===stockId))data.routines.push({id:900000+i,stockId,stockName:name,name,items:stockRoutineItems(spec,i),createdAt:"built-in"});});}

function persist(){localStorage.setItem(KEY,JSON.stringify(data));$("saveStatus")?.replaceChildren(document.createTextNode("Saved on this iPhone"))}
function fullBackup(){
 return {backupFormat:BACKUP_SCHEMA,backupVersion:BACKUP_VERSION,exportedAt:new Date().toISOString(),
  entries:clone(data.entries||[]),custom:clone(data.custom||{}),groups:clone(data.groups||Object.keys(defaults)),
  unit:data.unit||"lb",drafts:clone(data.drafts||{}),hidden:clone(data.hidden||[]),
  settings:{short:+data.settings?.short||45,long:+data.settings?.long||120,lastBackupAt:data.settings?.lastBackupAt||null},profile:clone(data.profile||{}),units:clone(data.units||{}),favorites:clone(data.favorites||[]),routines:clone(data.routines||[]),schedule:clone(data.schedule||{}),recurringSchedule:clone(data.recurringSchedule||[])};
}
function normalizeBackup(raw){
 if(!raw||typeof raw!=="object"||!Array.isArray(raw.entries))throw Error("Missing workout entries");
 const cleanEntries=raw.entries.map((e,i)=>{
  if(!e||typeof e!=="object"||!e.exercise||!e.group)throw Error("Invalid workout entry");
  const sets=Array.isArray(e.setsData)?e.setsData:(Array.isArray(e.sets)?e.sets:[]);
  return {...e,id:e.id??(Date.now()+i),date:dateKey(e.date),group:String(e.group),exercise:String(e.exercise),
   setsData:sets.map(s=>({weight:s.weight??0,reps:s.reps??10})),unit:e.unit||raw.unit||"lb",notes:e.notes||""};
 });
 const custom={};Object.entries(raw.custom&&typeof raw.custom==="object"?raw.custom:{}).forEach(([g,list])=>{if(Array.isArray(list))custom[g]=[...new Set(list.map(String).map(x=>x.trim()).filter(Boolean))]});
 const groups=[...new Set([...Object.keys(defaults),...(Array.isArray(raw.groups)?raw.groups.map(String):[]),...Object.keys(custom)])];
 return {entries:cleanEntries,custom,groups,unit:raw.unit==="kg"?"kg":"lb",
  drafts:raw.drafts&&typeof raw.drafts==="object"?raw.drafts:{},hidden:Array.isArray(raw.hidden)?raw.hidden:[],
  settings:{short:Math.max(5,+raw.settings?.short||45),long:Math.max(10,+raw.settings?.long||120)},profile:raw.profile||{},units:raw.units||{},favorites:Array.isArray(raw.favorites)?raw.favorites.filter(x=>typeof x==="string"):[],routines:Array.isArray(raw.routines)?raw.routines:[],schedule:raw.schedule&&typeof raw.schedule==="object"?raw.schedule:{},recurringSchedule:Array.isArray(raw.recurringSchedule)?raw.recurringSchedule:[]};
}
function groups(){return [...new Set([...Object.keys(defaults),...(data.groups||[]),...Object.keys(data.custom||{})])]}
function exercises(g){return [...new Set([...(defaults[g]||[]),...(data.custom[g]||[])])].filter(n=>!data.hidden.includes(g+"::"+n))}
function setsFor(e){if(Array.isArray(e.setsData))return e.setsData;return Array.from({length:Math.max(1,+e.sets||1)},()=>({weight:+e.weight||0,reps:+e.reps||10}))}
function latest(g,x){return data.entries.filter(e=>e.group===g&&(e.exercise||e.name)===x).sort((a,b)=>String(b.date||"").localeCompare(String(a.date||""))||(+b.id||0)-(+a.id||0))[0]}
function renderLastLogged(prev){
 const box=$("lastInfo");if(!box)return;
 if(!prev){box.textContent="No Previous Entry Yet. Starting Suggestion: 3 Sets × 10 Reps.";return;}
 const date=prev.date?prettyDate(prev.date):"Date unavailable";
 if(prev.timedData){box.innerHTML=`<b>Last Logged:</b> ${esc(date)}<br>Duration: ${formatTimed(prev.timedData.seconds)}`;return;}if(prev.cardioData){box.innerHTML=`<b>Last Logged:</b> ${esc(date)}<br>${esc(describeCardio(prev))}`;return;}
 const ss=setsFor(prev);const note=String(prev.notes||"").trim();
 box.innerHTML=`<b>Last Logged:</b> ${esc(date)}<br>${esc(ss.map((set,i)=>`Set ${i+1}: ${set.weight??0} ${prev.unit||data.unit||"lb"} × ${set.reps??10}`).join(" · "))}${note?`<br><b>Previous Note:</b> ${esc(note)}`:""}`;
}
function draftKey(g,x){return g+"::"+x}
const cardioFields={
 Treadmill:[['time','Time','min'],['distance','Distance','mi'],['speed','Speed','mph'],['incline','Incline','%'],['calories','Calories','kcal']],
 Bike:[['time','Time','min'],['distance','Distance','mi'],['speed','Speed','mph'],['resistance','Resistance','level'],['calories','Calories','kcal']],
 Elliptical:[['time','Time','min'],['distance','Distance','mi'],['speed','Speed','mph'],['resistance','Resistance','level'],['calories','Calories','kcal']],
 'Stair Stepper':[['time','Time','min'],['steps','Steps','steps'],['level','Level','level'],['calories','Calories','kcal']],
 Rower:[['time','Time','min'],['distance','Distance','m'],['resistance','Resistance','level'],['strokeRate','Stroke Rate','spm'],['calories','Calories','kcal']],
 'Outdoor Run':[['time','Time','min'],['distance','Distance','mi'],['pace','Pace','min/mi'],['calories','Calories','kcal']],
 Walking:[['time','Time','min'],['distance','Distance','mi'],['steps','Steps','steps'],['calories','Calories','kcal']],
 'Incline Treadmill Walk':[['time','Time','min'],['distance','Distance','mi'],['incline','Incline','%'],['speed','Speed','mph'],['calories','Calories','kcal']],
 'Spin Bike':[['time','Time','min'],['distance','Distance','mi'],['resistance','Resistance','level'],['calories','Calories','kcal']],
 'Outdoor Cycling':[['time','Time','min'],['distance','Distance','mi'],['speed','Speed','mph'],['calories','Calories','kcal']],
 Swimming:[['time','Time','min'],['distance','Distance','yd'],['laps','Laps','laps'],['calories','Calories','kcal']],
 'Ski Erg':[['time','Time','min'],['distance','Distance','m'],['resistance','Resistance','level'],['calories','Calories','kcal']],
 'Jump Rope':[['time','Time','min'],['jumps','Jumps','jumps'],['calories','Calories','kcal']],
 HIIT:[['time','Time','min'],['rounds','Rounds','rounds'],['calories','Calories','kcal']],
 'Stair Climber':[['time','Time','min'],['steps','Steps','steps'],['level','Level','level'],['calories','Calories','kcal']]
};
function isCardio(g,x){return g==='Cardio'&&!!cardioFields[x]}
function cardioIsComplete(exercise,values={}){const fields=cardioFields[exercise]||[];const meaningful=fields.filter(([key])=>['time','distance','steps','laps','jumps','rounds'].includes(key));return meaningful.some(([key])=>Number(values[key])>0)}
function readCardio(){const out={};document.querySelectorAll('#cardioFields input').forEach(i=>out[i.dataset.field]=i.value);return out}
function renderCardio(values={}){const x=$("exercise").value,fields=cardioFields[x]||[];$("cardioFields").innerHTML=fields.map(([key,label,unit])=>`<label for="cardio-${key}">${label} <span class="optional">(${unit})</span></label><input id="cardio-${key}" data-field="${key}" type="number" min="0" step="any" inputmode="decimal" placeholder="${label}" value="${esc(values[key]??'')}">`).join('');$("cardioFields").querySelectorAll('input').forEach(i=>i.addEventListener('input',()=>saveDraft(true)))}
function readRows(){return [...$("setRows").querySelectorAll(".set-row")].map(r=>({weight:r.querySelector(".set-weight").value,reps:r.querySelector(".set-reps").value,completed:r.dataset.completed==="true"}))}

function weightRecommendation(group,exercise){
 const entries=(data.entries||[]).filter(e=>e.group===group&&(e.exercise||e.name)===exercise&&!e.cardioData&&!e.timedData).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||(+b.id||0)-(+a.id||0));
 const sessions=entries.slice(0,4).map(e=>setsFor(e).filter(s=>(+s.weight||0)>0&&(+s.reps||0)>0));
 const latest=sessions[0]||[];if(!latest.length)return {weight:null,label:'No history yet — choose a comfortable starting weight.'};
 const step=(data.unit||'lb')==='kg'?2.5:5, sorted=[...latest].sort((a,b)=>(+a.weight)-(+b.weight));
 const ramp=sorted.length>=2&&sorted.every((v,i)=>i===0||(+v.weight)>=(+sorted[i-1].weight));
 const maxWeight=Math.max(...latest.map(s=>+s.weight||0));
 const finalSet=latest.reduce((a,b)=>(+b.weight||0)>=(+a.weight||0)?b:a,latest[0]);
 const lastReps=+finalSet.reps||0;
 const completeRamp=latest.length>=3&&latest.every(s=>(+s.reps||0)>=10);
 const previous= sessions[1]||[];
 const prevComplete=previous.length>=3&&previous.every(s=>(+s.reps||0)>=10);
 const repeatedWeights=previous.length===latest.length&&latest.every((s,i)=>Math.abs((+s.weight||0)-(+previous[i].weight||0))<0.001);
 let increase=false,label='Keep your current ramp and build consistency.';
 if(lastReps>10){increase=true;label='You exceeded 10 reps on your heaviest set. Consider increasing your full ramp by '+step+' '+(data.unit||'lb')+'.';}
 else if(completeRamp&&prevComplete&&repeatedWeights){increase=true;label='You completed 10+ reps across the same ramp in two sessions. Consider increasing the full ramp by '+step+' '+(data.unit||'lb')+'.';}
 else if(completeRamp){label='You completed 10 reps across the ramp. Repeat it once more; if consistent, consider increasing the full ramp.';}
 else if(lastReps>0&&lastReps<8){label='The heaviest set was below 8 reps. Hold the ramp or reduce the final step if this repeats.';}
 else if(lastReps>=8&&lastReps<10){label='Keep the same ramp and work toward 10 reps on the heaviest set.';}
 const suggested=increase?Math.max(step,Math.round((+latest[0].weight+step)/step)*step):Math.max(step,Math.round((+latest[0].weight||0)/step)*step);
 return {weight:suggested,label,last:maxWeight,ramp};
}
function entryVolume(e){return e.cardioData?0:setsFor(e).reduce((sum,s)=>sum+(+s.weight||0)*(+s.reps||0),0);}
function achievementSnapshot(entries){
 const list=entries||[],valid=list.filter(e=>/^\d{4}-\d{2}-\d{2}$/.test(e.date||""));
 const sessions=new Map();valid.forEach(e=>{const k=e.workoutId?`id:${e.workoutId}`:e.workoutName?`name:${e.date}|${e.workoutName}`:`date:${e.date}`;sessions.set(k,e.date);});
 const dates=[...new Set(valid.map(e=>e.date))].sort(),dayDiff=(a,b)=>Math.round((new Date(b+"T12:00:00")-new Date(a+"T12:00:00"))/86400000);
 let longestDaily=0,run=0,prev=null;dates.forEach(d=>{run=prev&&dayDiff(prev,d)===1?run+1:1;longestDaily=Math.max(longestDaily,run);prev=d;});
 const weekStart=d=>{const x=new Date(d+"T12:00:00");x.setDate(x.getDate()-((x.getDay()+6)%7));return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`;};
 let longestWeekly=0,wr=0,pw=null;[...new Set(dates.map(weekStart))].sort().forEach(w=>{wr=pw&&dayDiff(pw,w)===7?wr+1:1;longestWeekly=Math.max(longestWeekly,wr);pw=w;});
 const strength=list.filter(e=>!e.cardioData&&!e.timedData),volume=strength.reduce((s,e)=>s+entryVolume(e),0),exercises=new Map();
 strength.forEach(e=>{const k=`${e.group||""}|${e.exercise||e.name||""}`;exercises.set(k,(exercises.get(k)||0)+1);});
 const maxExerciseSessions=Math.max(0,...exercises.values());
 const max1RM=Math.max(0,...strength.flatMap(e=>setsFor(e).map(s=>(+s.weight||0)>0?(+s.weight)*(1+(+s.reps||0)/30):0)));
 const calories=list.reduce((s,e)=>s+(+e.cardioData?.calories||0)+(+e.calories||0),0);
 let comeback=false;const sessionDates=[...new Set(sessions.values())].sort();for(let i=1;i<sessionDates.length;i++)if(dayDiff(sessionDates[i-1],sessionDates[i])>=14)comeback=true;
 const today=todayKey(),cut=new Date(today+"T12:00:00");cut.setDate(cut.getDate()-30);const cutoff=`${cut.getFullYear()}-${String(cut.getMonth()+1).padStart(2,"0")}-${String(cut.getDate()).padStart(2,"0")}`;const pc=new Date(cut);pc.setDate(pc.getDate()-30);const prevCut=`${pc.getFullYear()}-${String(pc.getMonth()+1).padStart(2,"0")}-${String(pc.getDate()).padStart(2,"0")}`;
 const recentVol=list.filter(e=>e.date>=cutoff).reduce((s,e)=>s+entryVolume(e),0),priorVol=list.filter(e=>e.date>=prevCut&&e.date<cutoff).reduce((s,e)=>s+entryVolume(e),0),growth=priorVol>0?Math.max(0,Math.round((recentVol-priorVol)/priorVol*100)):0;
 const factor=(data.unit||"lb").toLowerCase()==="kg"?1:0.453592;
 const defs=[
 {key:"workout-warrior",name:"Workout Warrior",value:sessions.size,thresholds:[1,3,5,10,20,50,100,150],unit:"workouts",detail:"Complete workout sessions"},
 {key:"streak-master",name:"Streak Master",value:longestDaily,thresholds:[3,5,7,14,30,60,100],unit:"consecutive days",detail:"Train on consecutive calendar days"},
 {key:"exercise-explorer",name:"Exercise Explorer",value:exercises.size,thresholds:[5,10,20,30,50],unit:"different exercises",detail:"Try and log different exercises"},
 {key:"progress-pro",name:"Progress Pro",value:growth,thresholds:[10,25,50,100],unit:"% volume growth",detail:"Increase recent 30-day training volume versus the previous 30 days"},
 {key:"consistency-king",name:"Consistency King",value:longestWeekly,thresholds:[4,8,12,26,52],unit:"consecutive weeks",detail:"Log at least one workout each week"},
 {key:"strength-superstar",name:"Strength Superstar",value:max1RM*factor,thresholds:[50,75,100,125,150],unit:"kg estimated 1RM",detail:"Reach estimated strength milestones on a recorded lift"},
 {key:"volume-victor",name:"Volume Victor",value:volume*factor,thresholds:[5000,10000,25000,50000,100000,250000],unit:"kg total volume",detail:"Accumulate logged weight × reps"},
 {key:"calorie-crusher",name:"Calorie Crusher",value:calories,thresholds:[500,1000,2500,5000,10000],unit:"logged calories",detail:"Log calories from cardio sessions"},
 {key:"comeback-champion",name:"Comeback Champion",value:comeback?1:0,thresholds:[1],unit:"return after 14+ days away",detail:"Return to training after a two-week break"},
 {key:"exercise-expert",name:"Exercise Expert",value:maxExerciseSessions,thresholds:[10,25,50,100],unit:"sessions on one exercise",detail:"Build experience with the same exercise"},
 {key:"legacy-lifter",name:"Legacy Lifter",value:sessions.size,thresholds:[250,500,1000,2500],unit:"lifetime workouts",detail:"Build a lasting workout history"}
 ];
 return defs.map(d=>{const earned=d.thresholds.filter(t=>d.value>=t),level=earned.length,next=d.thresholds[level]??null;return {...d,level,earned:level>0,next,progress:next===null?100:Math.max(0,Math.min(100,Math.round(d.value/next*100))),displayValue:d.key==="progress-pro"?`${Math.round(d.value)}%`:d.key==="strength-superstar"?`${Math.round(d.value)} kg e1RM`:d.key==="volume-victor"?`${Math.round(d.value).toLocaleString()} kg`:d.key==="calorie-crusher"?`${Math.round(d.value).toLocaleString()} kcal`:`${Math.floor(d.value)} ${d.unit}`,milestone:earned.length?earned[earned.length-1]:0};});
}

function renderAnalytics(){
 const root=$("analyticsContent");if(!root)return;
 const entries=data.entries||[];
 const strength=entries.filter(e=>!e.cardioData);
 const totalVolume=strength.reduce((s,e)=>s+entryVolume(e),0);
 const dateSet=new Set(entries.map(e=>e.date).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)));
 const sortedDates=[...dateSet].sort();
 const today=todayKey();
 const dayMs=86400000;
 const dayDiff=(a,b)=>Math.round((new Date(b+"T12:00:00").getTime()-new Date(a+"T12:00:00").getTime())/dayMs);
 const currentDailyStart=sortedDates.length&&dayDiff(sortedDates[sortedDates.length-1],today)<=1?sortedDates[sortedDates.length-1]:null;
 let currentDaily=0;
 if(currentDailyStart){let cursor=currentDailyStart;while(dateSet.has(cursor)){currentDaily++;const d=new Date(cursor+"T12:00:00");d.setDate(d.getDate()-1);cursor=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}}
 let longestDaily=0,runDaily=0,prevDate=null;
 sortedDates.forEach(d=>{runDaily=prevDate&&dayDiff(prevDate,d)===1?runDaily+1:1;longestDaily=Math.max(longestDaily,runDaily);prevDate=d;});
 const weekStart=d=>{const x=new Date(d+"T12:00:00");const weekday=(x.getDay()+6)%7;x.setDate(x.getDate()-weekday);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`;};
 const weekSet=new Set(sortedDates.map(weekStart));
 const sortedWeeks=[...weekSet].sort();
 const currentWeek=weekStart(today);
 const priorWeekDate=new Date(today+"T12:00:00");priorWeekDate.setDate(priorWeekDate.getDate()-7);
 const priorWeek=weekStart(`${priorWeekDate.getFullYear()}-${String(priorWeekDate.getMonth()+1).padStart(2,"0")}-${String(priorWeekDate.getDate()).padStart(2,"0")}`);
 let currentWeekly=0;
 if(weekSet.has(currentWeek)||weekSet.has(priorWeek)){let cursor=weekSet.has(currentWeek)?currentWeek:priorWeek;while(weekSet.has(cursor)){currentWeekly++;const d=new Date(cursor+"T12:00:00");d.setDate(d.getDate()-7);cursor=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}}
 let longestWeekly=0,runWeekly=0,prevWeek=null;
 sortedWeeks.forEach(w=>{runWeekly=prevWeek&&dayDiff(prevWeek,w)===7?runWeekly+1:1;longestWeekly=Math.max(longestWeekly,runWeekly);prevWeek=w;});
 const sessions=new Map();
 strength.forEach(e=>{const d=e.date||today;sessions.set(d,(sessions.get(d)||0)+entryVolume(e));});
 const weeks=[];
 for(let i=5;i>=0;i--){const end=new Date();end.setDate(end.getDate()-i*7);const start=new Date(end);start.setDate(start.getDate()-6);const key=`${start.getFullYear()}-${String(start.getMonth()+1).padStart(2,"0")}-${String(start.getDate()).padStart(2,"0")}`;const label=start.toLocaleDateString(undefined,{month:"short",day:"numeric"});let v=0;sessions.forEach((vol,date)=>{if(date>=key&&date<=`${end.getFullYear()}-${String(end.getMonth()+1).padStart(2,"0")}-${String(end.getDate()).padStart(2,"0")}`)v+=vol;});weeks.push({label,value:v});}
 const max=Math.max(1,...weeks.map(w=>w.value));
 const muscleMap=new Map();
 strength.forEach(e=>{const g=e.group||"Other";const o=muscleMap.get(g)||{volume:0,last:""};o.volume+=entryVolume(e);if(!o.last||e.date>o.last)o.last=e.date;muscleMap.set(g,o);});
 const muscleRows=[...muscleMap].map(([name,v])=>{const related=strength.filter(e=>e.group===name).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));const lastEntry=related[0];const hoursSince=lastEntry?Math.max(0,(Date.now()-new Date((lastEntry.endedAt||lastEntry.date+'T12:00:00')).getTime())/3600000):999;const lastDay=lastEntry?.date||today;const lastDayEntries=related.filter(e=>e.date===lastDay);const workload=lastDayEntries.reduce((sum,e)=>sum+setsFor(e).reduce((v,set)=>v+Math.min(20,+set.reps||0)*(1+Math.min(2,(+set.weight||0)/Math.max(1,(data.unit||'lb')==='kg'?20:45))*.15),0),0);const sevenDaysAgo=new Date();sevenDaysAgo.setDate(sevenDaysAgo.getDate()-7);const sevenKey=`${sevenDaysAgo.getFullYear()}-${String(sevenDaysAgo.getMonth()+1).padStart(2,"0")}-${String(sevenDaysAgo.getDate()).padStart(2,"0")}`;const recentFrequency=new Set(related.filter(e=>e.date>=sevenKey).map(e=>e.date)).size;const hoursNeeded=Math.max(36,Math.min(72,36+workload*.35+Math.max(0,recentFrequency-1)*5));const pct=Math.max(0,Math.min(100,Math.round(hoursSince/hoursNeeded*100)));const status=pct>=100?'Likely recovered':pct>=50?'Recovering':'Recently trained';return {name,last:lastDay,days:Math.floor(hoursSince/24),pct,status,hoursNeeded:Math.round(hoursNeeded),hoursLeft:Math.max(0,Math.ceil(hoursNeeded-hoursSince)),workload:Math.round(workload),recentFrequency};}).sort((a,b)=>a.pct-b.pct);
 const exerciseMap=new Map();
 strength.forEach(e=>{const k=e.group+"|"+(e.exercise||e.name);const maxW=setsFor(e).reduce((m,s)=>Math.max(m,+s.weight||0),0);exerciseMap.set(k,Math.max(exerciseMap.get(k)||0,maxW));});
 const prs=[...exerciseMap].sort((a,b)=>b[1]-a[1]).slice(0,8);
 const workoutDays=[...dateSet].sort();
 // A completed workout creates one history entry per exercise. Count the
 // session once, using its shared workoutId; older records fall back to
 // date + workout name, then date when no session metadata exists.
 const workoutSessionKeys=new Set();
 entries.forEach(e=>{
  const key=e.workoutId!==undefined&&e.workoutId!==null&&e.workoutId!==""
   ?`id:${e.workoutId}`
   :(e.workoutName?`name:${e.date||""}|${e.workoutName}`:`date:${e.date||""}`);
  workoutSessionKeys.add(key);
 });
 const totalWorkouts=workoutSessionKeys.size;
 const cardioEntries=entries.filter(e=>e.cardioData);
 const cardioMinutes=cardioEntries.reduce((sum,e)=>sum+(+e.cardioData?.time||0),0);
 const allSets=strength.flatMap(e=>setsFor(e).map(s=>({exercise:e.exercise,group:e.group,weight:+s.weight||0,reps:+s.reps||0,date:e.date,unit:e.unit||data.unit||"lb"})));
 const repRecords=new Map();
 allSets.forEach(s=>{const k=s.group+"|"+s.exercise;const old=repRecords.get(k);if(!old||s.reps>old.reps||(s.reps===old.reps&&s.weight>old.weight))repRecords.set(k,s);});
 const topRepRecords=[...repRecords.values()].filter(s=>s.reps>0).sort((a,b)=>b.reps-a.reps||b.weight-a.weight).slice(0,6);
 const estimatedStrength=[...repRecords.values()].filter(s=>s.weight>0&&s.reps>0).map(s=>({...s,estimated1RM:s.weight*(1+s.reps/30)})).sort((a,b)=>b.estimated1RM-a.estimated1RM).slice(0,6);
 const milestones=[10,25,50,100,250,500].filter(n=>totalWorkouts>=n);
 const badges=[];
 [1,3,5,10,20,50,100].filter(n=>totalWorkouts>=n).forEach(n=>badges.push(["Workout Warrior",`${n} workouts completed`]));
 if(longestWeekly>=4)badges.push(["Consistency King","Trained in four consecutive weeks"]);
 if(exerciseMap.size>=10)badges.push(["Exercise Explorer","Tracked 10 different exercises"]);
 const recentCutoff=new Date();recentCutoff.setDate(recentCutoff.getDate()-6);const recentKey=`${recentCutoff.getFullYear()}-${String(recentCutoff.getMonth()+1).padStart(2,"0")}-${String(recentCutoff.getDate()).padStart(2,"0")}`;
 const recentDays=new Set(entries.filter(e=>e.date>=recentKey).map(e=>e.date)).size;
 root.innerHTML=`<div class="analytics-summary-grid"><article><small>Total logged volume</small><strong>${Math.round(totalVolume).toLocaleString()} ${esc(data.unit||"lb")}</strong></article><article><small>Strength entries</small><strong>${strength.length}</strong></article><article><small>Exercises tracked</small><strong>${exerciseMap.size}</strong></article></div>
 <section class="analytics-card"><h3>Workout streaks</h3><p class="hint">Consecutive calendar days or Monday–Sunday weeks with at least one logged workout.</p><div class="streak-grid"><article><small>Current daily streak</small><strong>${currentDaily} ${currentDaily===1?"day":"days"}</strong><span>Best: ${longestDaily} ${longestDaily===1?"day":"days"}</span></article><article><small>Current weekly streak</small><strong>${currentWeekly} ${currentWeekly===1?"week":"weeks"}</strong><span>Best: ${longestWeekly} ${longestWeekly===1?"week":"weeks"}</span></article></div></section>
 <section class="analytics-card"><h3>Weekly training volume</h3><p class="hint">Weight × reps, summed across the last six weeks.</p><div class="volume-bars">${weeks.map(w=>`<div class="volume-bar-wrap"><strong>${w.value?Math.round(w.value).toLocaleString():"—"}</strong><div class="volume-bar-track"><i style="height:${Math.max(3,Math.round(w.value/max*100))}%"></i></div><small>${w.label}</small></div>`).join("")}</div></section>
 <section class="analytics-card"><h3>Muscle recovery estimates</h3><p class="hint">Estimated recovery window based on time since training and logged working-set workload (sets, reps, and external load). Higher logged workload extends the estimate, within a 36–72 hour range. This is a planning aid, not a measurement of muscle readiness.</p>
 ${muscleRows.length?muscleRows.map(m=>`<div class="recovery-row"><div><strong>${esc(m.name)}</strong><small>${m.days===0?"Trained today":m.days===1?"Trained yesterday":`Last trained ${m.days} days ago`}</small></div><span class="recovery-status">${m.status} · ${m.pct}% · ${m.hoursLeft?m.hoursLeft+"h estimated remaining":"window passed"} · ${m.recentFrequency} sessions in 7d</span><div class="recovery-track"><i style="width:${Math.max(5,m.pct)}%"></i></div></div>`).join(""):'<p class="hint">Log a workout to start seeing recovery estimates.</p>'}</section>
 <section class="analytics-card"><h3>Training consistency</h3><div class="streak-grid"><article><small>Workouts logged</small><strong>${totalWorkouts}</strong><span>${recentDays} training days in the last 7 days</span></article><article><small>Cardio time logged</small><strong>${Math.round(cardioMinutes)} min</strong><span>${cardioEntries.length} cardio sessions</span></article></div></section>
 <section class="analytics-card"><h3>Achievements</h3><p class="hint">Milestones earned from your saved workout history.</p>${badges.length?`<div class="achievement-grid">${badges.map(([name,detail],i)=>{const badgeKey=name==="Workout Warrior"?"workout-warrior":name==="Consistency King"?"consistency-king":name==="Exercise Explorer"?"exercise-explorer":"legacy-lifter";return `<article class="achievement-item">${achievementEmblem({name,badgeKey})}<div class="award-copy"><em>${name.toUpperCase()} · EARNED</em><strong>${esc(name)}</strong><small>${esc(detail)}</small></div></article>`}).join("")}</div>`:'<div class="achievement-empty"><div class="achievement-empty-medal">★</div><strong>Your first award is waiting</strong><small>Log a workout to earn your first Lift Caddy achievement.</small></div>'}</section>
 <section class="analytics-card"><h3>Personal records</h3><p class="hint">Best recorded load for each exercise, plus rep and estimated strength records. Estimated 1RM is a formula-based comparison, not a tested lift.</p>${prs.length?prs.map(([key,w])=>{const [g,x]=key.split("|");return `<div class="pr-row"><div><strong>${esc(x)}</strong><small>${esc(g)} · heaviest recorded set</small></div><b>${esc(w)} ${esc(data.unit||"lb")}</b></div>`}).join(""):'<p class="hint">Your recorded best weights will appear here.</p>'}
 ${topRepRecords.length?`<h4>Best rep performances</h4>${topRepRecords.map(s=>`<div class="pr-row"><div><strong>${esc(s.exercise)}</strong><small>${esc(s.group)} · ${s.weight} ${esc(s.unit)}</small></div><b>${s.reps} reps</b></div>`).join("")}`:""}
 ${estimatedStrength.length?`<h4>Estimated strength leaders</h4>${estimatedStrength.map(s=>`<div class="pr-row"><div><strong>${esc(s.exercise)}</strong><small>${esc(s.group)} · ${s.weight} ${esc(s.unit)} × ${s.reps}</small></div><b>${Math.round(s.estimated1RM)} ${esc(s.unit)} est.</b></div>`).join("")}`:""}</section>`;
}
function renderRows(rows){const currentIndex=rows.findIndex(s=>!s.completed);$("setRows").innerHTML=rows.map((s,i)=>`<div class="set-row${isBodyweightExercise($("exercise").value)?" bodyweight-row":""}${s.completed?' set-completed':''}${i===currentIndex?' current-set':''}" data-index="${i}" data-completed="${s.completed?'true':'false'}"><span class="set-number">${i+1}</span><input class="set-weight" type="number" min="0" step=".5" inputmode="decimal" placeholder="0" value="${esc(s.weight??"")}" aria-label="Set ${i+1} weight"><input class="set-reps" type="number" min="1" step="1" inputmode="numeric" value="${esc(s.reps??10)}" aria-label="Set ${i+1} reps"><button class="complete-set${s.completed?' checked':''}" type="button" aria-label="${s.completed?'Set completed':'Complete set'}" aria-pressed="${s.completed?'true':'false'}">✓</button><button class="remove-set" type="button" aria-label="Remove set" title="Remove set">×</button></div>`).join("");
 const recommendation=weightRecommendation($("group").value,$("exercise").value);
 const note=$("weightRecommendation");
 if(note){note.innerHTML=recommendation.weight!==null?`<strong>Starting weight: ${esc(recommendation.weight)} ${esc(data.unit||"lb")}</strong><span>${esc(recommendation.label)}</span>`:`<span>${esc(recommendation.label)}</span>`;note.classList.toggle("hidden",!$("exercise").value);}
 const rampButton=$('increaseRamp');if(rampButton){const step=(data.unit||'lb')==='kg'?2.5:5;rampButton.querySelector(".ramp-adjust-label").textContent=`Add ${step} ${data.unit||'lb'} to all sets`;rampButton.setAttribute("aria-label",`Increase every set weight by ${step} ${data.unit||'lb'}`);rampButton.onclick=()=>{const rows=readRows(),step=(data.unit||'lb')==='kg'?2.5:5;rows.forEach(r=>{const current=Number(r.weight);r.weight=String(Math.round(((Number.isFinite(current)&&current>0?current:0)+step)*10)/10);});renderRows(rows);saveDraft(true);};}

 $("setRows").querySelectorAll("input").forEach(i=>{i.addEventListener("focus",()=>i.select());i.addEventListener("input",()=>saveDraft(true));});
 const highlighted=$("setRows").querySelector(".set-row.current-set");if(highlighted){requestAnimationFrame(()=>{const dock=$("restDock"),dockVisible=dock&&!dock.classList.contains("hidden"),rowRect=highlighted.getBoundingClientRect();if(dockVisible){const dockTop=dock.getBoundingClientRect().top,overlap=rowRect.bottom-(dockTop-18);if(overlap>0)window.scrollBy({top:overlap,behavior:"smooth"});}else{highlighted.scrollIntoView({block:"nearest",inline:"nearest",behavior:"smooth"});}}); }
 $("setRows").querySelectorAll(".complete-set").forEach(b=>b.onclick=()=>{const row=b.closest('.set-row'),rows=readRows(),idx=+row.dataset.index;if(!rows[idx].reps||+rows[idx].reps<1){alert('Enter valid reps before completing this set.');return;}rows[idx].completed=!rows[idx].completed;renderRows(rows);saveDraft(true);renderPlan();updateWorkoutProgress();if(rows[idx].completed){const allDone=rows.every(x=>x.completed);const current=workoutPlan[activePlanIndex];if(current&&current.kind!=="single"){const nextInGroup=findNextInCurrentGroup(activePlanIndex);if(nextInGroup){setTimer(data.settings.short,true);activePlanIndex=nextInGroup.i;autoNavigation=true;loadPlanExercise(activePlanIndex);}else{const nextGroup=findNextUnfinished(activePlanIndex,current.groupId);if(nextGroup){setTimer(data.settings.long,true);activePlanIndex=nextGroup.i;autoNavigation=true;loadPlanExercise(activePlanIndex);}else{setTimer(data.settings.long,true);updateRestNext();}}}else if(allDone){/* Standalone exercises can share a groupId when added together; do not exclude that ID or the next standalone exercise will be skipped. */const next=findNextUnfinished(activePlanIndex,null);if(next){setTimer(data.settings.long,true);activePlanIndex=next.i;autoNavigation=true;loadPlanExercise(activePlanIndex);}else{setTimer(data.settings.long,true);updateRestNext();}}else{setTimer(data.settings.short,true);}}});
  $("setRows").querySelectorAll(".remove-set").forEach(b=>b.onclick=()=>{const rows=readRows();if(rows.length<=1){alert("At least one set is required.");return;}const idx=+b.closest(".set-row").dataset.index;rows.splice(idx,1);renderRows(rows);saveDraft(true);});
}
let timedStopwatchInterval=null,timedStopwatchStarted=0,timedElapsed=0;
function isTimedExercise(group,exercise){return !isCardio(group,exercise)&&(/plank|wall sit|dead hang|hang hold|hollow hold|isometric hold|static hold|farmer.?s hold/i.test(exercise||""));}
function isBodyweightExercise(exercise){return /^(crunch|sit.?up|push.?up|pull.?up|chin.?up|dip|leg raise|hanging knee raise|mountain climber|burpee|bodyweight squat|glute bridge|plank|wall sit|dead hang)/i.test(exercise||"")&&!/cable|weighted|machine|smith|dumbbell|barbell/i.test(exercise||"");}
function formatTimed(sec){sec=Math.max(0,Math.floor(+sec||0));return `${String(Math.floor(sec/60)).padStart(2,"0")}:${String(sec%60).padStart(2,"0")}`;}
function timedCurrent(){return timedElapsed+(timedStopwatchStarted?Math.floor((Date.now()-timedStopwatchStarted)/1000):0);}
function syncTimedControls(){const running=!!timedStopwatchStarted;const start=$("timedStart");if(start){start.textContent=running?"Running…":"Start";start.classList.toggle("timed-running",running);start.setAttribute("aria-pressed",running?"true":"false");start.setAttribute("aria-label",running?"Stopwatch running":"Start stopwatch");}const readout=$("timedReadout");if(readout)readout.classList.toggle("timed-active",running);}
function renderTimed(){if($("timedReadout"))$("timedReadout").textContent=formatTimed(timedCurrent());if($("timedSeconds"))$("timedSeconds").value=timedCurrent()||"";syncTimedControls();}
function startTimed(){if(timedStopwatchStarted)return;timedStopwatchStarted=Date.now();syncTimedControls();renderTimed();clearInterval(timedStopwatchInterval);timedStopwatchInterval=setInterval(renderTimed,250);}
function stopTimed(){if(timedStopwatchStarted){timedElapsed=timedCurrent();timedStopwatchStarted=0;}clearInterval(timedStopwatchInterval);timedStopwatchInterval=null;renderTimed();if($("group")?.value&&$("exercise")?.value)saveDraft(true);}
function resetTimed(){stopTimed();timedElapsed=0;renderTimed();saveDraft(true);}
function saveDraft(touched=false){if(!$("group").value||!$("exercise").value)return;const k=draftKey($("group").value,$("exercise").value),old=data.drafts[k]||{};data.drafts[k]={group:$("group").value,exercise:$("exercise").value,setsData:(isCardio($("group").value,$("exercise").value)||isTimedExercise($("group").value,$("exercise").value))?[]:readRows(),cardioData:isCardio($("group").value,$("exercise").value)?readCardio():null,timedData:isTimedExercise($("group").value,$("exercise").value)?{seconds:Math.max(0,Math.floor(timedCurrent()))}:null,notes:$("notes").value,startedAt:old.startedAt||new Date().toISOString(),touched:!!(old.touched||touched)};persist();updateWorkoutProgress()}
function fillGroupSelect(el,selected){el.innerHTML=`<option value="">Select a muscle group</option>`+groups().map(g=>`<option value="${esc(g)}">${esc(g)}</option>`).join("");el.value=selected&&groups().includes(selected)?selected:""}
function populateExercises(keep){const g=$("group").value,list=exercises(g);$("exercise").innerHTML=list.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join("");if(keep&&list.includes(keep))$("exercise").value=keep;else if(list.length)$("exercise").selectedIndex=0;updateExercise()}
function updateExercise(skipDraft=false){
 const g=$("group").value,x=$("exercise").value;if(!g||!x)return;
 const cardio=isCardio(g,x),timed=isTimedExercise(g,x),prev=latest(g,x),k=draftKey(g,x),draft=data.drafts[k];
 const heading=$("exerciseHeading");if(heading)heading.textContent=x;
 $("strengthFields").classList.toggle('hidden',cardio||timed);$("cardioFields").classList.toggle('hidden',!cardio);$("timedFields").classList.toggle('hidden',!timed);const bw=isBodyweightExercise(x);const setHead=$("strengthFields").querySelector(".set-table-head");if(setHead){setHead.classList.toggle("bodyweight-head",bw);setHead.innerHTML=bw?"<span>SET</span><span>REPS</span><span></span><span></span>":"<span>SET</span><span>WEIGHT</span><span>REPS</span><span></span><span></span>";}
 if(timed){stopTimed();timedElapsed=+(draft?.timedData?.seconds||prev?.timedData?.seconds||0);renderTimed();renderLastLogged(prev);$("notes").value=draft?.notes||"";}
 else if(cardio){const values=draft?.cardioData||(prev?.cardioData)||{};renderCardio(values);renderLastLogged(prev);$("notes").value=draft?.notes||"";}
 else {renderLastLogged(prev);if(draft){renderRows(clone(draft.setsData||[{weight:"",reps:10},{weight:"",reps:10},{weight:"",reps:10}]));$("notes").value=draft.notes||""}
 else if(prev){const ss=setsFor(prev);renderRows(ss.map(s=>({...s,weight:s.weight??""})));$("notes").value=""}
 else{renderRows([{weight:"",reps:10},{weight:"",reps:10},{weight:"",reps:10}]);$("notes").value=""}}
 const media=mediaFor(x);$("exerciseInfo").classList.toggle("hidden",!media);$("mediaInfo").classList.add("hidden");if(!skipDraft)saveDraft();
}
const EQUIPMENT_OPTIONS=["No equipment","Dumbbells","Barbells","Cable machine","Weight machine","Resistance bands","Kettlebell","Bench","Pull-up bar","Squat rack","Dip bars","Cardio machine","Other / varies"];
function equipmentFor(group,exercise){
 const n=String(exercise||"").toLowerCase(),g=String(group||"").toLowerCase(),out=[];
 const add=(v)=>{if(!out.includes(v))out.push(v)};
 if(g==="cardio"){
  if(/outdoor|walking|run/.test(n))add("No equipment");
  else if(/jump rope/.test(n))add("Other / varies");
  else add("Cardio machine");
  return out;
 }
 if(/push.?up|pull.?up|chin.?up|dip$|bench dip|crunch|plank|leg raise|bicycle|reverse crunch|dead bug|bird dog|hanging knee|hanging leg|back extension|walking lunge|reverse lunge|glute bridge|calf raise|squat$/.test(n))add("No equipment");
 if(/dumbbell|arnold press|goblet|farmer|suitcase|turkish get.?up/.test(n))add("Dumbbells");
 if(/barbell|ez.?bar|bench press|deadlift|pendlay|good morning|front squat|back squat|landmine/.test(n))add("Barbells");
 if(/cable|face pull|pallof|pushdown/.test(n))add("Cable machine");
 if(/machine|pec deck|leg press|leg curl|leg extension|hack squat|hip abduction|hip adduction|smith/.test(n))add("Weight machine");
 if(/band/.test(n))add("Resistance bands");
 if(/kettlebell/.test(n))add("Kettlebell");
 if(/bench|chest.supported|incline|preacher|spider/.test(n))add("Bench");
 if(/pull.?up|chin.?up|hanging/.test(n))add("Pull-up bar");
 if(/squat|bench press|barbell|landmine/.test(n))add("Squat rack");
 if(/dip/.test(n))add("Dip bars");
 if(!out.length)add("Other / varies");
 return out;
}
function renderBuilder(){
 const tab=$("builderTab"),tabs=["All",...groups()];
 if(!tabs.includes(builderTab))builderTab="All";
 $("builderTabs").innerHTML=tabs.map(g=>`<button type="button" role="tab" aria-selected="${builderTab===g}" class="builder-tab ${builderTab===g?'active':''}" data-builder-tab="${esc(g)}">${esc(g)}</button>`).join("");
 $("builderTabs").querySelectorAll("button").forEach(b=>b.onclick=()=>{builderTab=b.dataset.builderTab;renderBuilder()});
 const q=$("builderSearch").value.trim().toLowerCase();
 let items=(builderTab==="All"?groups().flatMap(g=>exercises(g).map(exercise=>({group:g,exercise}))):exercises(builderTab).map(exercise=>({group:builderTab,exercise})));
 if(q)items=items.filter(x=>(x.exercise+" "+x.group+" "+equipmentFor(x.group,x.exercise).join(" ")).toLowerCase().includes(q));
 if(builderEquipment.length)items=items.filter(x=>equipmentFor(x.group,x.exercise).some(e=>builderEquipment.includes(e)));
 const fav=data.favorites||[],routineItems=builderMode==="routine"?items.filter(x=>routineDraftItems.some(y=>y.group===x.group&&y.exercise===x.exercise)):[],remainingItems=items.filter(x=>!routineItems.some(y=>y.group===x.group&&y.exercise===x.exercise)),favoriteItems=remainingItems.filter(x=>fav.includes(draftKey(x.group,x.exercise))),ordinary=remainingItems.filter(x=>!fav.includes(draftKey(x.group,x.exercise)));
 const renderItem=x=>{
  const key=draftKey(x.group,x.exercise),isFav=fav.includes(key),checked=builderSelected.some(y=>y.group===x.group&&y.exercise===x.exercise);
  const alreadyAdded=builderMode==="routine"?routineDraftItems.some(y=>y.group===x.group&&y.exercise===x.exercise):workoutPlan.some(y=>y.group===x.group&&y.exercise===x.exercise);
  return `<div class="builder-choice ${checked?'selected':''} ${alreadyAdded?'already-added':''}"><label class="builder-choice-pick"><input type="checkbox" value="${esc(x.exercise)}" data-group="${esc(x.group)}" ${checked?'checked':''} ${alreadyAdded?'disabled':''}><span><b>${esc(x.exercise)}</b><small>${esc(x.group)} · ${esc(equipmentFor(x.group,x.exercise).join(", "))}${alreadyAdded?(builderMode==="routine"?' · In this routine':' · Already added'):''}</small></span></label><button type="button" class="favorite-toggle ${isFav?'is-favorite':''}" data-favorite="${esc(key)}" aria-label="${isFav?'Remove from':'Add to'} favorites">${isFav?'★':'☆'}</button></div>`;
 };
 const eqButton=$("equipmentFilterToggle");if(eqButton){eqButton.textContent=builderEquipment.length?`Equipment · ${builderEquipment.length} selected`:"Equipment filter";eqButton.setAttribute("aria-expanded",String(builderEquipmentOpen));}const eqClear=$("clearEquipmentFilter");if(eqClear)eqClear.classList.toggle("hidden",!builderEquipment.length);const searchClear=$("clearBuilderSearch");if(searchClear)searchClear.classList.toggle("hidden",!$("builderSearch").value);
 const eqPanel=$("equipmentFilterPanel");if(eqPanel){eqPanel.classList.toggle("hidden",!builderEquipmentOpen);eqPanel.innerHTML=EQUIPMENT_OPTIONS.map(e=>`<button type="button" class="equipment-chip ${builderEquipment.includes(e)?"active":""}" data-equipment="${esc(e)}" aria-pressed="${builderEquipment.includes(e)}">${esc(e)}</button>`).join("")+`<button type="button" class="equipment-clear" data-equipment-clear>Clear equipment filter</button>`;eqPanel.querySelectorAll("[data-equipment]").forEach(b=>b.onclick=()=>{const e=b.dataset.equipment;builderEquipment=builderEquipment.includes(e)?builderEquipment.filter(x=>x!==e):[...builderEquipment,e];renderBuilder()});eqPanel.querySelector("[data-equipment-clear]").onclick=()=>{builderEquipment=[];renderBuilder()};}
 $("builderChoices").innerHTML=(routineItems.length?`<div class="builder-subhead">Already in this routine (${routineItems.length})</div>${routineItems.map(renderItem).join("")}`:"")+(favoriteItems.length?`<div class="builder-subhead">Favorites</div>${favoriteItems.map(renderItem).join("")}`:"")+(ordinary.length?`${favoriteItems.length||routineItems.length?`<div class="builder-subhead">${builderTab==="All"?"All Exercises":"Exercises"}</div>`:""}${ordinary.map(renderItem).join("")}`:"")||'<p class="empty">No matching exercises found.</p>';
 $("builderChoices").querySelectorAll('input[type="checkbox"]').forEach(i=>i.onchange=()=>{const item={group:i.dataset.group,exercise:i.value};if(i.checked&&!builderSelected.some(x=>x.group===item.group&&x.exercise===item.exercise))builderSelected.push(item);else builderSelected=builderSelected.filter(x=>!(x.group===item.group&&x.exercise===item.exercise));renderBuilder()});
 $("builderChoices").querySelectorAll('[data-favorite]').forEach(b=>b.onclick=()=>{const key=b.dataset.favorite;data.favorites=data.favorites||[];data.favorites=data.favorites.includes(key)?data.favorites.filter(x=>x!==key):[...data.favorites,key];persist();renderBuilder()});
 const n=builderSelected.length;$("builderPanel").classList.toggle("has-selection",n>0||(builderMode==="routine"&&routineDraftItems.length>0));
 if(builderMode==="routine"){
  const nameInput=$("routineName");
  const added=`<div class="builder-current-list"><b>Routine exercises (${routineDraftItems.length}):</b><p class="hint">Your saved routine exercises are listed first above. Use Organize Exercises to create or edit supersets and circuits.</p></div>`;
  const pending=n?`<div class="builder-pending-list"><b>Selected to add (${n}):</b><ol>${builderSelected.map(x=>`<li>${esc(x.exercise)} <small>${esc(x.group)}</small></li>`).join("")}</ol></div>`:'';
  $("builderSelection").innerHTML=added+pending;
  $("builderSelection").querySelectorAll("[data-routine-remove]").forEach(b=>b.onclick=()=>{const i=+b.dataset.routineRemove;routineDraftItems.splice(i,1);renderBuilder();});
  $("builderSelection").querySelectorAll("[data-routine-up]").forEach(b=>b.onclick=()=>{const i=+b.dataset.routineUp;if(i>0){[routineDraftItems[i-1],routineDraftItems[i]]=[routineDraftItems[i],routineDraftItems[i-1]];renderBuilder();}});
  $("builderSelection").querySelectorAll("[data-routine-down]").forEach(b=>b.onclick=()=>{const i=+b.dataset.routineDown;if(i<routineDraftItems.length-1){[routineDraftItems[i+1],routineDraftItems[i]]=[routineDraftItems[i],routineDraftItems[i+1]];renderBuilder();}});
  const total=routineDraftItems.length+n;
  $("addAsSelected").textContent=n===1?"Add Exercise to Routine":n===2?"Add Superset to Routine":n>=3?`Add Circuit (${n}) to Routine`:"Select Exercises";
  $("addAsGroup").textContent=`Save Routine (${total})`;
  $("addAsSelected").disabled=n===0;$("addAsGroup").disabled=total===0||!nameInput.value.trim();
 }else{
  $("builderSelection").innerHTML=n?`<b>Selected in order:</b><ol>${builderSelected.map(x=>`<li>${esc(x.exercise)} <small>${esc(x.group)}</small></li>`).join("")}</ol>`:'<span class="hint">No exercises selected yet.</span>';
  $("addAsSelected").textContent=n===1?'Add Exercise (1)':n===2?'Add Superset (2)':n>=3?`Add Circuit (${n})`:'Add Exercise (0)';$("addAsGroup").textContent=`Add Exercises (${n})`;$("addAsSelected").disabled=n===0;$("addAsGroup").disabled=n===0;
 }
}
function openBuilder(){builderEquipment=[];builderEquipmentOpen=false;builderMode="workout";activeRoutineId=null;$("addAsGroup").classList.remove("hidden");$("builderPanel").querySelector("h3").textContent="Choose Exercises";$("workoutCelebration")?.classList.add("hidden");$("workoutPanel")?.classList.remove("hidden");builderSelected=[];$("builderPanel").classList.remove("has-selection");builderTab="All";$("builderSearch").value="";$("builderPanel").classList.remove("hidden");renderBuilder();requestAnimationFrame(()=>$("builderPanel").scrollIntoView({behavior:"smooth",block:"start",inline:"nearest"}));}
function addPlan(kind){if(!builderSelected.length)return;if(builderMode==="routine"){const id=Date.now();builderSelected.forEach((x,i)=>{if(!routineDraftItems.some(y=>y.group===x.group&&y.exercise===x.exercise))routineDraftItems.push({...x,kind,groupId:kind==="single"?`${id}-${i}`:id,order:i});});builderSelected=[];renderBuilder();return;}if(!workoutStartedAt)workoutStartedAt=Date.now();const id=Date.now();builderSelected.forEach((x,i)=>{const k=draftKey(x.group,x.exercise),old=data.drafts[k];if(old&&!isCardio(x.group,x.exercise)){old.setsData=(old.setsData||[]).map(r=>({...r,completed:false}));old.touched=false;}workoutPlan.push({...x,kind,groupId:kind==="single"?`${id}-${i}`:id,order:i});});persist();activePlanIndex=workoutPlan.length-builderSelected.length;activePlanRound=0;$("builderPanel").classList.add("hidden");$("activeWorkout").classList.remove("hidden");$("builderLaunch")?.classList.add("hidden");renderPlan();loadPlanExercise(activePlanIndex);builderSelected=[];}
function saveRoutineFromBuilder(){
 if(builderMode!=="routine")return;
 if(builderSelected.length){const id=Date.now()+routineDraftItems.length;builderSelected.forEach((x,i)=>{if(!routineDraftItems.some(y=>y.group===x.group&&y.exercise===x.exercise))routineDraftItems.push({...x,kind:"single",groupId:`${id}-${i}`,order:0});});builderSelected=[];}
 const name=$("routineName").value.trim();
 if(!name){$("routineName").focus();$("routineName").classList.add("invalid");return;}
 if(!routineDraftItems.length)return;
 normalizeGroupKinds(routineDraftItems);
 const existing=(data.routines||[]).find(r=>r.id===routineEditingId);
 data.routines=data.routines||[];
 if(existing){existing.name=name;existing.items=clone(routineDraftItems);}
 else data.routines.push({id:Date.now(),name,items:clone(routineDraftItems),createdAt:new Date().toISOString()});
 routineEditingId=null;routineDraftItems=[];builderSelected=[];persist();$("routineNameWrap").classList.add("hidden");restoreRoutineBuilderPlacement();builderMode="workout";$("builderPanel").classList.add("hidden");renderRoutines();showView("planning");
}

function planProgressMarkup(x){const draft=data.drafts[draftKey(x.group,x.exercise)]||{};if(isCardio(x.group,x.exercise)){const values=draft.cardioData||{};const completed=cardioIsComplete(x.exercise,values);return `<span class="plan-progress-count">${completed?'Done':'Not started'}</span><span class="plan-progress-track ${completed?'done':''}" role="progressbar" aria-valuenow="${completed?100:0}" aria-valuemin="0" aria-valuemax="100"><i style="width:${completed?100:0}%"></i></span>`;}if(isTimedExercise(x.group,x.exercise)){const seconds=+(draft.timedData?.seconds||0);return `<span class="plan-progress-count">${seconds?formatTimed(seconds):'Not started'}</span><span class="plan-progress-track ${seconds?'done':''}" role="progressbar" aria-valuenow="${seconds?100:0}" aria-valuemin="0" aria-valuemax="100"><i style="width:${seconds?100:0}%"></i></span>`;}const rows=draft.setsData||[];const total=rows.length||3,done=rows.filter(r=>r.completed).length;if(isBodyweightExercise(x.exercise)){const pct=total?Math.round(done/total*100):0;return `<span class="plan-progress-count">${done}/${total}</span><span class="plan-progress-track ${pct===100?'done':''}" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></span>`;}return `<span class="plan-progress-count">${done}/${total}</span><span class="plan-progress-bars">${Array.from({length:total},(_,i)=>`<i class="${rows[i]?.completed?'done':''}"></i>`).join('')}</span>`;}
function renderPlan(){document.body.classList.add("in-active-workout");updateWorkoutDashboard();$("organizeWorkout").onclick=()=>openOrganizer("workout");$("queueAddWorkout").onclick=openBuilder;$("builderLaunch")?.classList.add("hidden");const root=$("activeExerciseTabs");const groupsById=[];workoutPlan.forEach((x,i)=>{let g=groupsById.find(y=>y.id===x.groupId);if(!g){g={id:x.groupId,kind:x.kind,items:[]};groupsById.push(g)}g.items.push({...x,i})});root.innerHTML=groupsById.map(g=>`<section class="plan-group ${g.items.length>1&&g.kind!=='single'?'linked-group':''} ${g.items.some(x=>x.i===activePlanIndex)?'current-group':''}"><div class="plan-group-label"><span>${g.kind==='circuit'?'⟳':g.kind==='superset'?'⇄':'•'}</span>${g.kind==='circuit'?'Circuit':g.kind==='superset'?'Superset': 'Exercise'}${g.items.length>1?` · ${g.items.length}`:''}</div><div class="plan-group-items">${g.items.map(x=>`<div class="plan-tab-wrap"><button type="button" class="exercise-tab ${x.i===activePlanIndex?'active':''} ${((isTimedExercise(x.group,x.exercise)?+(data.drafts[draftKey(x.group,x.exercise)]?.timedData?.seconds||0)>0:isCardio(x.group,x.exercise)?Object.values(data.drafts[draftKey(x.group,x.exercise)]?.cardioData||{}).some(v=>v!==''&&v!==null&&v!==undefined&&Number(v)>0):(data.drafts[draftKey(x.group,x.exercise)]?.setsData||[]).length&&(data.drafts[draftKey(x.group,x.exercise)].setsData||[]).every(r=>r.completed)))?'exercise-complete':''}" data-plan-index="${x.i}"><b>${esc(x.exercise)}</b><small>${esc(x.group)}</small><span class="plan-set-progress">${planProgressMarkup(x)}</span></button><button class="remove-plan-item" type="button" data-remove-plan="${x.i}" aria-label="Remove ${esc(x.exercise)}">×</button></div>`).join('')}</div></section>`).join("");root.querySelectorAll("[data-plan-index]").forEach(b=>b.onclick=()=>{activePlanIndex=+b.dataset.planIndex;loadPlanExercise(activePlanIndex)});const activeTab=root.querySelector(".exercise-tab.active");if(activeTab){const scroller=activeTab.closest(".plan-group-items");if(scroller){const tabRect=activeTab.getBoundingClientRect(),scrollRect=scroller.getBoundingClientRect();if(tabRect.left<scrollRect.left+8)scroller.scrollBy({left:tabRect.left-scrollRect.left-12,behavior:"smooth"});else if(tabRect.right>scrollRect.right-8)scroller.scrollBy({left:tabRect.right-scrollRect.right+12,behavior:"smooth"});}}root.querySelectorAll('[data-remove-plan]').forEach(b=>b.onclick=()=>removePlanItem(+b.dataset.removePlan));const count=workoutPlan.length;$("planDescription").textContent=`${count} exercise${count===1?'':'s'} · ${groupsById.filter(g=>g.kind==='circuit'||g.kind==='superset').length} grouped block${groupsById.length===1?'':'s'}`;$("openBuilder").textContent="＋ Build Workout";if($("queueAddWorkout"))$("queueAddWorkout").onclick=openBuilder;}
let organizerItems=null,organizerMode="workout";
function normalizeGroupKinds(items){
 const groups=new Map();
 (items||[]).forEach((x,i)=>{
  if(x.groupId===undefined||x.groupId===null||x.groupId==="")x.groupId=`single-${Date.now()}-${i}`;
  const id=String(x.groupId);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(x);
 });
 groups.forEach((members,id)=>{
  const explicit=members.map(x=>x.kind).find(k=>k==="circuit"||k==="superset");
  if(explicit){
   members.forEach((x,i)=>{x.kind=explicit;x.order=i;});
  }else{
   // Legacy standalone exercises may share an ID; separate them instead of
   // silently converting the whole collection into a superset.
   members.forEach((x,i)=>{x.kind="single";x.groupId=members.length===1?id:`${id}-standalone-${i}-${Date.now()}`;x.order=0;});
  }
 });
}
function closeOrganizerModal(){
 const modal=$("organizeModal");if(modal)modal.classList.add("hidden");
 document.body.classList.remove("organizer-open");
 organizerItems=null;
}
function openOrganizer(mode="workout"){
 const organizerModal=$("organizeModal");if(organizerModal&&organizerModal.parentElement!==document.body)document.body.appendChild(organizerModal);
 if(mode==="routine"&&builderMode!=="routine"){return;}
 if(mode==="routine"&&builderSelected.length){
  const id=`routine-${Date.now()}-${routineDraftItems.length}`;
  builderSelected.forEach((x,i)=>{if(!routineDraftItems.some(y=>y.group===x.group&&y.exercise===x.exercise))routineDraftItems.push({...x,kind:"single",groupId:`${id}-${i}`,order:0});});
  builderSelected=[];renderBuilder();
 }
 const items=mode==="routine"?routineDraftItems:workoutPlan;
 organizerMode=mode;
 // Work on a private copy. Closing the organizer is Cancel; only Save commits.
 organizerItems=clone(items);
 if(organizerItems.length)normalizeGroupKinds(organizerItems);
 $("organizeTitle").textContent=mode==="routine"?"Organize Routine":"Organize Exercises";
 $("organizeModal").querySelector(".hint").textContent=mode==="routine"?"Exercises stay standalone unless you explicitly move them into a superset or circuit.":"Exercises stay standalone unless you explicitly move them into a superset or circuit.";
 renderOrganizer();
 $("organizeModal").classList.remove("hidden");
 document.body.classList.add("organizer-open");
}
function renderOrganizer(){
 const root=$("organizeList"),items=organizerItems||[],groups=[];
 items.forEach((x,i)=>{let g=groups.find(y=>String(y.id)===String(x.groupId));if(!g){g={id:x.groupId,kind:x.kind||"single",items:[]};groups.push(g);}g.items.push({x,i});});
 root.innerHTML=groups.map((g,gi)=>`<section class="organize-group-block"><div class="organize-group-heading"><span>${g.kind==="circuit"?"Circuit":g.kind==="superset"?"Superset":"Standalone"} · ${gi+1}</span><div class="organize-group-move"><button type="button" data-group-up="${gi}" aria-label="Move group ${gi+1} up" ${gi===0?"disabled":""}>↑</button><button type="button" data-group-down="${gi}" aria-label="Move group ${gi+1} down" ${gi===groups.length-1?"disabled":""}>↓</button></div></div>${g.items.map(({x,i},memberIndex)=>`<div class="organize-row"><div><strong>${esc(x.exercise)}</strong><small>${esc(x.group)}</small></div><div class="organize-controls"><button type="button" data-move-up="${i}" aria-label="Move ${esc(x.exercise)} up" ${memberIndex===0?"disabled":""}>↑</button><button type="button" data-move-down="${i}" aria-label="Move ${esc(x.exercise)} down" ${memberIndex===g.items.length-1?"disabled":""}>↓</button><select data-move-group="${i}" aria-label="Group for ${esc(x.exercise)}">${groups.map((d,j)=>`<option value="${String(d.id)}" ${String(d.id)===String(g.id)?"selected":""}>${d.kind==="circuit"?"Circuit":d.kind==="superset"?"Superset":"Standalone"} ${j+1}</option>`).join("")}<option value="new-single">New standalone</option><option value="new-superset">New superset</option><option value="new-circuit">New circuit</option></select></div></div>`).join("")}</section>`).join("");
 root.querySelectorAll("[data-move-up]").forEach(b=>b.onclick=()=>moveOrganizedItem(+b.dataset.moveUp,-1));
 root.querySelectorAll("[data-move-down]").forEach(b=>b.onclick=()=>moveOrganizedItem(+b.dataset.moveDown,1));
 root.querySelectorAll("[data-group-up]").forEach(b=>b.onclick=()=>moveOrganizedGroup(+b.dataset.groupUp,-1));
 root.querySelectorAll("[data-group-down]").forEach(b=>b.onclick=()=>moveOrganizedGroup(+b.dataset.groupDown,1));
 root.querySelectorAll("[data-move-group]").forEach(s=>s.onchange=()=>assignOrganizedGroup(+s.dataset.moveGroup,s.value));
}
function moveOrganizedItem(i,d){
 const items=organizerItems||[],item=items[i];if(!item)return;
 const members=items.map((x,index)=>({x,index})).filter(v=>String(v.x.groupId)===String(item.groupId));
 const pos=members.findIndex(v=>v.index===i),target=members[pos+d];if(!target)return;
 const a=items[i],b=items[target.index];items[i]=b;items[target.index]=a;
 if(organizerMode==="workout"){
  if(activePlanIndex===i)activePlanIndex=target.index;
  else if(activePlanIndex===target.index)activePlanIndex=i;
 }
 renderOrganizer();
}
function moveOrganizedGroup(groupIndex,d){
 const items=organizerItems||[],activeItem=organizerMode==="workout"?items[activePlanIndex]:null,groups=[];
 items.forEach((x,i)=>{let g=groups.find(y=>String(y.id)===String(x.groupId));if(!g){g={id:x.groupId,items:[]};groups.push(g);}g.items.push({x,i});});
 const targetIndex=groupIndex+d;if(groupIndex<0||targetIndex<0||targetIndex>=groups.length)return;
 const ordered=groups.map(g=>g.items.map(v=>v.x));
 const [moving]=ordered.splice(groupIndex,1);ordered.splice(targetIndex,0,moving);
 const reordered=ordered.flat();items.splice(0,items.length,...reordered);
 if(organizerMode==="workout"){
  const active=items.findIndex(x=>x===activeItem);if(active>=0)activePlanIndex=active;
 }
 renderOrganizer();
}
function assignOrganizedGroup(i,v){
 const items=organizerItems||[],x=items[i];if(!x)return;
 if(v.startsWith("new-")){x.groupId=`group-${Date.now()}-${i}-${Math.floor(Math.random()*100000)}`;x.kind=v==="new-single"?"single":v==="new-superset"?"superset":"circuit";}
 else {const dest=items.find(y=>String(y.groupId)===String(v));if(dest){x.groupId=dest.groupId;x.kind=dest.kind||"single";}}
 renderOrganizer();
}
function removeOrganizedItem(i){const items=organizerItems||[];if(i<0||i>=items.length)return;items.splice(i,1);normalizeGroupKinds(items);if(!items.length){const mode=organizerMode;closeOrganizerModal();if(mode==='routine'){routineDraftItems=[];renderBuilder();}else{workoutPlan=[];activePlanIndex=0;renderPlan();}}else renderOrganizer();}
function saveOrganizer(){
 const items=organizerItems||[],groups=[];
 items.forEach(x=>{let g=groups.find(y=>String(y.id)===String(x.groupId));if(!g){g={id:x.groupId,items:[]};groups.push(g);}g.items.push(x);});
 groups.forEach(g=>{const explicit=g.items.map(x=>x.kind).find(k=>k==="circuit"||k==="superset");const kind=explicit||"single";g.items.forEach((x,i)=>{x.kind=kind;x.order=i;});});
 if(organizerMode==="routine"){routineDraftItems=clone(items);renderBuilder();}else{workoutPlan=clone(items);persist();renderPlan();if(workoutPlan.length)loadPlanExercise(Math.min(activePlanIndex,workoutPlan.length-1));}
 closeOrganizerModal();
}
function removePlanItem(i){const item=workoutPlan[i];if(!item)return;if(!confirm(`Remove ${item.exercise} from this workout? Its unfinished draft will be kept.`))return;workoutPlan.splice(i,1);normalizeGroupKinds(workoutPlan);if(!workoutPlan.length){activePlanIndex=0;$('activeWorkout').classList.add('hidden');$('builderLaunch')?.classList.remove('hidden');$('openBuilder').textContent='＋ Build Workout';$('exerciseArea').classList.add('hidden');return;}if(i<activePlanIndex)activePlanIndex--;else if(i===activePlanIndex)activePlanIndex=Math.min(i,workoutPlan.length-1);loadPlanExercise(activePlanIndex)}
function renderExerciseHistory(){if(!$('exerciseHistoryPanel').classList.contains('hidden')){closeExerciseHistory();return;}const x=$('exercise').value,g=$('group').value;if(!x||!g)return;const entries=data.entries.filter(e=>e.group===g&&(e.exercise||e.name)===x).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||(+b.id||0)-(+a.id||0));const strength=entries.filter(e=>!e.cardioData).flatMap(e=>setsFor(e).map((set,i)=>({weight:+set.weight||0,reps:+set.reps||0,unit:e.unit||data.unit||'lb',date:e.date,entry:e,set:i+1})));const best=strength.reduce((m,v)=>v.weight>m.weight?v:m,{weight:0,reps:0,unit:data.unit||'lb'});const latest=entries[0];let recovery=0,recoveryLabel='No recent session';if(latest){let lastTime=latest.endedAt?new Date(latest.endedAt).getTime():new Date((latest.date||todayKey())+'T12:00:00').getTime();const elapsed=Math.max(0,Date.now()-lastTime);recovery=Math.min(100,Math.round(elapsed/(48*60*60*1000)*100));recoveryLabel=recovery>=100?'Estimated recovered':`${recovery}% estimated`;}const avgWeight=strength.length?strength.reduce((sum,v)=>sum+v.weight,0)/strength.length:0;const avgReps=strength.length?strength.reduce((sum,v)=>sum+v.reps,0)/strength.length:0;const stats=`<div class="exercise-history-summary"><div class="exercise-history-metrics"><div><small>Best set</small><strong>${strength.length?`${esc(best.weight)} ${esc(best.unit)} × ${esc(best.reps)}`:'—'}</strong></div><div><small>Sessions</small><strong>${entries.length}</strong></div><div><small>Average set</small><strong>${strength.length?`${avgWeight.toFixed(1)} ${esc(strength[0].unit)} × ${avgReps.toFixed(1)} reps`:'—'}</strong></div></div><div class="recovery-summary"><div class="recovery-summary-head"><strong>Estimated recovery</strong><b>${latest?recovery+'%':'—'}</b></div><div class="recovery-track"><i style="width:${latest?recovery:0}%"></i></div><small>${esc(recoveryLabel)} · simple time-based reference; the dashboard estimate also accounts for logged workload. Neither is a measurement of muscle readiness.</small></div></div>`;$('exerciseHistoryTitle').textContent=x+' History';$('exerciseHistoryContent').innerHTML=stats+(entries.length?entries.map(e=>{const date=e.date?prettyDate(e.date):'Date unavailable';const body=e.cardioData?esc(describeCardio(e)):esc(setsFor(e).map((s,i)=>`Set ${i+1}: ${s.weight??0} ${e.unit||data.unit||'lb'} × ${s.reps??10}`).join(' · '));return `<article class="exercise-history-entry"><strong>${esc(date)}</strong>${body}${e.notes?`<div><b>Note:</b> ${esc(e.notes)}</div>`:''}</article>`}).join(''):'<p class="personal-best-empty">No previous workouts recorded for this exercise yet.</p>');$('exerciseHistoryPanel').classList.remove('hidden');$('exerciseHistoryBtn').setAttribute('aria-expanded','true');$('lastInfo').classList.add('hidden');$('mediaInfo').classList.add('hidden');}
function closeExerciseHistory(){$("exerciseHistoryPanel").classList.add("hidden");$("exerciseHistoryBtn").setAttribute("aria-expanded","false");$("lastInfo").classList.remove("hidden");if(mediaFor($("exercise").value))$("mediaInfo").classList.remove("hidden");}
function abandonWorkout(){
 if(!workoutPlan.length)return;
 const title=$("workoutName")?.value.trim()||"this workout";
 const warning=`Abandon "${title}"?\n\nThis will discard the unfinished workout and any unsaved sets entered for its exercises. Previously completed workouts in History will not be affected.`;
 if(!confirm(warning))return;
 clearInterval(timerInterval);clearTimeout(timerHideTimeout);timerRunning=false;
 workoutPlan.forEach(x=>{delete data.drafts[draftKey(x.group,x.exercise)];});
 persist();
 workoutPlan=[];activePlanIndex=0;activePlanRound=0;workoutStartedAt=0;activeRoutineId=null;
 lastFinishedRoutineItems=[];lastFinishedRoutineName="";
 $("restTimerPanel")?.classList.add("hidden");
 $("activeWorkout")?.classList.add("hidden");
 $("exerciseArea")?.classList.add("hidden");
 $("builderPanel")?.classList.add("hidden");
 $("workoutCelebration")?.classList.add("hidden");
 $("builderLaunch")?.classList.remove("hidden");
 $("workoutName").value="Workout";$("workoutName").dataset.edited="";
 showView("workout");
}
function achievementEmblem(a){
 let key=a.badgeKey;
 if(!key){if((a.tier||"").includes("EXERCISE RECORD"))key="personal-best";else if((a.tier||"").includes("STREAK"))key="streak-master";else if(a.name==="Explorer"||a.name==="Exercise Explorer")key="exercise-explorer";else key="workout-warrior";}
 const files={"personal-best":"personal-best.png","workout-warrior":"workout-warrior.png","streak-master":"streak-master.png","exercise-explorer":"exercise-explorer.png","progress-pro":"progress-pro.png","consistency-king":"consistency-king.png","strength-superstar":"strength-superstar.png","volume-victor":"volume-victor.png","calorie-crusher":"calorie-crusher.png","comeback-champion":"comeback-champion.png","exercise-expert":"exercise-expert.png","legacy-lifter":"legacy-lifter.png"};
 return `<img class="achievement-art" src="achievement-badges/${files[key]||files["workout-warrior"]}" alt="${esc(a.name)} badge" loading="eager">`;
}
function finishWorkout(){if(!workoutPlan.length)return;const priorAchievementStatus=achievementSnapshot(data.entries||[]);const priorSessionCount=new Set(data.entries.map(e=>e.workoutId?`id:${e.workoutId}`:e.workoutName?`name:${e.date}:${e.workoutName}`:`date:${e.date}`)).size;const priorExerciseCount=new Set(data.entries.map(e=>`${e.group}|${e.exercise||e.name}`)).size;const count=workoutPlan.length;const title=$("workoutName")?.value.trim()||workoutPlan.map(x=>x.exercise).join(', ');if(!confirm(`Finish this workout with ${count} exercise${count===1?'':'s'}?`))return;clearInterval(timerInterval);clearTimeout(timerHideTimeout);timerRunning=false;updateWorkoutDashboard();lastFinishedRoutineItems=clone(workoutPlan);lastFinishedRoutineName=title;if(activeRoutineId!==null){const linkedRoutine=(data.routines||[]).find(r=>r.id===activeRoutineId);if(linkedRoutine&&title.trim()){linkedRoutine.name=title.trim();}}const workoutId=Date.now(),now=new Date().toISOString(),started=workoutStartedAt||Date.now();const duration=Math.max(0,Math.floor((Date.now()-started)/60000));const calories=$("workoutCalories")?.textContent||"—";let totalSets=0,totalVolume=0,completedExercises=0;const bests=[];workoutPlan.forEach(x=>{const k=draftKey(x.group,x.exercise),d=data.drafts[k];if(!d)return;if(isCardio(x.group,x.exercise)){if(d.cardioData&&cardioIsComplete(x.exercise,d.cardioData)){data.entries.push({id:Date.now()+data.entries.length,date:todayKey(),workoutId,workoutName:title,routineId:activeRoutineId||null,sessionDuration:duration,group:x.group,exercise:x.exercise,cardioData:d.cardioData,notes:d.notes||'',startedAt:d.startedAt,endedAt:now});completedExercises++;}delete data.drafts[k];return;}if(isTimedExercise(x.group,x.exercise)){const seconds=+(d.timedData?.seconds||0);if(seconds>0){data.entries.push({id:Date.now()+data.entries.length,date:todayKey(),workoutId,workoutName:title,routineId:activeRoutineId||null,sessionDuration:duration,group:x.group,exercise:x.exercise,timedData:{seconds},notes:d.notes||"",startedAt:d.startedAt,endedAt:now});completedExercises++;totalSets++;}delete data.drafts[k];return;}const rows=d.setsData||[],done=rows.filter(r=>r.completed);if(done.length){const prior=data.entries.filter(e=>e.group===x.group&&(e.exercise||e.name)===x.exercise).flatMap(e=>setsFor(e)).reduce((m,s)=>Math.max(m,+s.weight||0),0);const best=done.reduce((m,s)=>Math.max(m,+s.weight||0),0);if(best>prior)bests.push({exercise:x.exercise,group:x.group,weight:best,unit:data.unit||'lb',prior});totalSets+=done.length;totalVolume+=done.reduce((v,r)=>v+(+r.weight||0)*(+r.reps||0),0);completedExercises++;data.entries.push({id:Date.now()+data.entries.length,date:todayKey(),workoutId,workoutName:title,routineId:activeRoutineId||null,sessionDuration:duration,group:x.group,exercise:x.exercise,setsData:rows.map(r=>({weight:+r.weight||0,reps:+r.reps||10})),unit:data.unit||'lb',notes:d.notes||'',startedAt:d.startedAt,endedAt:now});}delete data.drafts[k];});persist();renderToday();const currentAchievementStatus=achievementSnapshot(data.entries||[]);const unlocked=[];currentAchievementStatus.forEach(current=>{const prior=priorAchievementStatus.find(x=>x.key===current.key);if(current.level>(prior?.level||0)){const detail=current.key==="workout-warrior"?`${current.milestone} workouts completed`:current.key==="streak-master"?`${current.milestone}-day workout streak`:current.key==="consistency-king"?`${current.milestone} consecutive training weeks`:current.key==="exercise-explorer"?`${current.milestone} different exercises tracked`:current.key==="progress-pro"?`${current.milestone}% training-volume growth`:current.key==="strength-superstar"?`${current.displayValue} strength milestone`:current.key==="volume-victor"?`${current.displayValue} accumulated`:current.key==="calorie-crusher"?`${current.displayValue} logged`:current.key==="comeback-champion"?"Returned after a 14+ day break":current.key==="exercise-expert"?`${current.milestone} sessions on one exercise`:current.key==="legacy-lifter"?`${current.milestone} lifetime workouts`:current.detail;unlocked.push({name:current.name,detail,tier:current.name.toUpperCase(),badgeKey:current.key});}});bests.forEach(b=>unlocked.push({name:`${b.exercise} · Personal Best`,detail:`New best: ${b.weight} ${b.unit}`,tier:"NEW EXERCISE RECORD",badgeKey:"personal-best"}));const awardPanel=$("celebrationAchievements");if(awardPanel){$("celebrationAchievementList").innerHTML=unlocked.map(a=>`<article class="celebration-award">${achievementEmblem(a)}<div><em>${a.tier} · NEW</em><strong>${esc(a.name)}</strong><small>${esc(a.detail)}</small></div></article>`).join("");awardPanel.classList.toggle("hidden",!unlocked.length);} $("celebrationWorkoutName").textContent=title;$("celebrationDuration").textContent=duration<60?`${duration} min`:`${Math.floor(duration/60)}h ${String(duration%60).padStart(2,'0')}m`;$("celebrationExercises").textContent=String(completedExercises);$("celebrationSets").textContent=String(totalSets);$("celebrationVolume").textContent=`${Math.round(totalVolume).toLocaleString()} ${data.unit||'lb'}`;$("celebrationCalories").textContent=calories;$("celebrationMuscles").textContent=`Muscle groups worked: ${[...new Set(workoutPlan.map(x=>x.group))].join(", ")||"—"}`;$("personalBestList").innerHTML=bests.length?bests.map(b=>`<div class="personal-best-item"><span class="trophy">🏆</span><div><strong>${esc(b.exercise)}</strong><small>New heaviest set: ${esc(b.weight)} ${esc(b.unit)}${b.prior?` (previous best ${esc(b.prior)} ${esc(b.unit)})`:" · First recorded performance"}</small></div></div>`).join(""):'<p class="personal-best-empty">No new weight records this time. Every workout counts.</p>';$("workoutPanel").classList.remove("hidden");$("workoutPanel").querySelectorAll(":scope > section.panel").forEach(section=>{if(section.id!=="workoutCelebration")section.classList.add("hidden")});$("activeWorkout").classList.add("hidden");$("builderPanel").classList.add("hidden");$("exerciseArea").classList.add("hidden");$("builderLaunch").classList.add("hidden");$("workoutCelebration").classList.remove("hidden");$("restDock").classList.add("hidden");$("builderPanel").classList.add("hidden");$("activeWorkout").classList.add("hidden");$("exerciseArea").classList.add("hidden");workoutPlan=[];activePlanIndex=0;activePlanRound=0;workoutStartedAt=0;activeRoutineId=null;$("workoutName").dataset.edited="";$("workoutName").value="Workout";window.scrollTo({top:0,behavior:'smooth'});}

function saveLastWorkoutAsRoutine(){
 if(!lastFinishedRoutineItems.length){alert("There is no completed workout to save.");return;}
 const name=prompt("Save this workout as a routine:",lastFinishedRoutineName||"My Workout");
 if(!name||!name.trim())return;
 data.routines=data.routines||[];
 data.routines.push({id:Date.now(),name:name.trim(),items:clone(lastFinishedRoutineItems),createdAt:new Date().toISOString()});
 persist();alert("Routine saved to Workout Planning.");showView("planning");
}
function loadPlanExercise(i){const x=workoutPlan[i];if(!x)return;fillGroupSelect($("group"),x.group);$("exerciseArea").classList.remove("hidden");populateExercises(x.exercise);renderPlan();updateWorkoutProgress();updateRestNext();if(autoNavigation){autoNavigation=false;const area=$("exerciseArea"),heading=$("exerciseHeading")?.closest(".exercise-heading-row");area.classList.remove("auto-nav-transition");heading?.classList.remove("auto-nav-transition");void area.offsetWidth;area.classList.add("auto-nav-transition");heading?.classList.add("auto-nav-transition");setTimeout(()=>{area.classList.remove("auto-nav-transition");heading?.classList.remove("auto-nav-transition")},750);}}
function clearPlan(){if(!confirm("Clear the current workout queue? Unfinished exercise drafts will be kept."))return;workoutPlan=[];activePlanIndex=0;activePlanRound=0;document.body.classList.remove("in-active-workout");$("activeWorkout").classList.add("hidden");$("group").value="";$("exerciseArea").classList.add("hidden");}
function mediaFor(name){let m={};try{m=JSON.parse(document.getElementById("mediaManifest").textContent)}catch(e){}return Object.values(m.exercises||{}).find(x=>(x.aliases||[x.name]).some(a=>a.toLowerCase()===String(name).toLowerCase()))}
function setTimer(seconds,auto=false){remaining=seconds;window.restDuration=seconds;renderTimer();if(auto)startTimer()}
function renderTimer(){const value=String(Math.floor(remaining/60)).padStart(2,"0")+":"+String(remaining%60).padStart(2,"0");if($("timerDisplay"))$("timerDisplay").textContent=value;const dock=$("restDockTime");if(dock)dock.textContent=value;const fill=$("restProgressFill");if(fill)fill.style.width=(remaining/Math.max(1,window.restDuration||remaining)*100)+"%"}
function startTimer(){clearInterval(timerInterval);clearTimeout(timerHideTimeout);timerRunning=true;$("restDock").classList.remove("hidden");if($("timerDisplay"))$("timerDisplay").classList.remove("timer-done");timerInterval=setInterval(()=>{remaining=Math.max(0,remaining-1);renderTimer();if(!remaining){clearInterval(timerInterval);timerRunning=false;if($("timerDisplay"))$("timerDisplay").classList.add("timer-done");$("restDockTime").textContent="DONE";timerHideTimeout=setTimeout(()=>$("restDock").classList.add("hidden"),2500)}},1000);updateRestNext()}

function isPlanItemUnfinished(x){const draft=data.drafts[draftKey(x.group,x.exercise)];if(isCardio(x.group,x.exercise)){const values=draft?.cardioData||{};return !cardioIsComplete(x.exercise,values);}const rows=draft?.setsData||[];/* A newly added exercise may not have a draft until it is first opened. Treat it as unfinished, not as already complete. */return !draft||!rows.length||rows.some(r=>!r.completed);}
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
 const all=workoutPlan.reduce((a,x)=>{
  const d=data.drafts[draftKey(x.group,x.exercise)]||{};
  if(isCardio(x.group,x.exercise)){
   const values=d.cardioData||{},complete=cardioIsComplete(x.exercise,values);
   a.total++;if(complete)a.done++;
   a.cardioMinutes+=+(values.time||0);a.cardioCalories+=+(values.calories||0);
  }else if(isTimedExercise(x.group,x.exercise)){
   a.total++;if(+(d.timedData?.seconds||0)>0)a.done++;
  }else{
   const rows=d.setsData||[],total=rows.length||3;
   a.total+=total;a.done+=rows.filter(r=>r.completed).length;
   a.volume+=rows.filter(r=>r.completed).reduce((v,r)=>v+(+r.weight||0)*(+r.reps||0),0);
  }
  return a;
 },{done:0,total:0,volume:0,cardioMinutes:0,cardioCalories:0});
 const pct=all.total?Math.round(all.done/all.total*100):0;const bar=$("workoutProgressBar"),fill=$("workoutProgressFill");if(bar){bar.setAttribute("aria-valuenow",String(pct));}if(fill)fill.style.width=pct+"%";
 const count=$("workoutProgress");if(count)count.textContent=`${all.done}/${all.total} items complete`;if($("workoutProgressPct"))$("workoutProgressPct").textContent=pct+"%";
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
function loadProfileSettings(){const p=data.profile||{},u=data.units||{};$("weightUnitPref").value=u.weight||data.unit||"lb";$("distanceUnitPref").value=u.distance||"mi";$("heightUnitPref").value=u.height||"in";$("energyUnitPref").value=u.energy||"kcal";$("weekStartPref").value=u.weekStart||"Sunday";$("profileWeight").placeholder=`Body weight (${$("weightUnitPref").value})`;$("profileHeight").placeholder=`Height (${$("heightUnitPref").value})`;$("profileWeight").value=p.weight??"";$("profileHeight").value=p.height??"";document.querySelectorAll(".pref-toggle").forEach(b=>b.classList.toggle("active",$(b.dataset.pref).value===b.dataset.value));}
function saveAllSettings(){data.profile={weight:$("profileWeight").value,height:$("profileHeight").value};data.units={weight:$("weightUnitPref").value,distance:$("distanceUnitPref").value,height:$("heightUnitPref").value,energy:$("energyUnitPref").value,weekStart:$("weekStartPref").value};data.unit=data.units.weight;data.settings.short=Math.max(5,+$("shortRest").value||45);data.settings.long=Math.max(10,+$("longRest").value||120);$("profileWeight").placeholder=`Body weight (${data.units.weight})`;$("profileHeight").placeholder=`Height (${data.units.height})`;document.querySelectorAll(".unit").forEach(b=>b.classList.toggle("active",b.dataset.unit===data.unit));persist();updateWorkoutProgress();}
function restoreAllDefaults(){if(!confirm("Restore all default settings? Body measurements, unit preferences, and rest timer settings will be reset."))return;data.profile={weight:"",height:""};data.units={weight:"lb",distance:"mi",height:"in",energy:"kcal",weekStart:"Sunday"};data.unit="lb";data.settings={short:45,long:120};loadProfileSettings();$("shortRest").value=45;$("longRest").value=120;saveAllSettings();}

function detachRoutineBuilder(){
 const panel=$("builderPanel"),host=$("planningPanel");
 if(!panel||!host)return;
 if(!$("routineBuilderPlaceholder")){
  const placeholder=document.createElement("div");placeholder.id="routineBuilderPlaceholder";
  panel.parentNode.insertBefore(placeholder,panel);
 }
 host.appendChild(panel);
 host.classList.add("routine-builder-mode");
}
function restoreRoutineBuilderPlacement(){
 const panel=$("builderPanel"),placeholder=$("routineBuilderPlaceholder");
 if(panel&&placeholder){placeholder.parentNode.insertBefore(panel,placeholder);placeholder.remove();}
 $("workoutPanel")?.classList.remove("routine-builder-mode");
 $("planningPanel")?.classList.remove("routine-builder-mode");
}
function openRoutineBuilder(editId=null){
 activeRoutineId=null;builderMode="routine";routineEditingId=editId;
 const existing=editId?(data.routines||[]).find(r=>r.id===editId):null;
 routineDraftItems=existing?clone(existing.items||[]):[];normalizeGroupKinds(routineDraftItems);builderSelected=[];builderTab="All";
 $("builderSearch").value="";$("routineName").value=existing?.name||"";
 $("routineNameWrap").classList.remove("hidden");
 detachRoutineBuilder();showView("planning");
 $("builderLaunch").classList.add("hidden");$("builderPanel").classList.remove("hidden");
 $("builderPanel").querySelector("h3").textContent=existing?"Edit Saved Routine":"Build a Saved Routine";
 $("closeBuilder").textContent="Cancel";$("addAsSelected").textContent="Select Exercises";
 $("addAsGroup").classList.remove("hidden");renderBuilder();window.scrollTo(0,0);
}

function routinePreviewMarkup(items){
 const groupsById=[];
 (items||[]).forEach((x,i)=>{
  let g=groupsById.find(y=>y.id===x.groupId);
  if(!g){g={id:x.groupId??`single-${i}`,kind:x.kind||"single",items:[]};groupsById.push(g);}
  g.items.push(x);
 });
 return groupsById.map(g=>`<div class="routine-preview-group ${g.kind!=="single"?"linked":""}"><span class="routine-preview-kind">${g.kind==="circuit"?"Circuit":g.kind==="superset"?"Superset":"Exercise"}${g.items.length>1?` · ${g.items.length}`:""}</span><div class="routine-preview-items">${g.items.map(x=>`<span>${esc(x.exercise)}</span>`).join("")}</div></div>`).join("");
}
function renderRoutines(){
 const root=$("routineList"),allRoutines=data.routines||[],query=($("routineSearch")?.value||"").trim().toLowerCase();
 const routines=allRoutines.filter(r=>!query||[r.name,...(r.items||[]).flatMap(x=>[x.exercise,x.group])].filter(Boolean).some(v=>String(v).toLowerCase().includes(query)));
 root.innerHTML=routines.length?routines.map(r=>`<article class="routine-card"><div class="routine-card-head"><div><strong>${esc(r.name)}</strong><small>${(r.items||[]).length} exercises</small></div><div class="routine-card-actions"><button class="primary routine-start" data-start-routine="${r.id}" type="button">Start</button><button class="text-btn" data-edit-routine="${r.id}" type="button">Edit</button><button class="text-btn" data-duplicate-routine="${r.id}" type="button">Duplicate</button>${r.stockId?`<button class="text-btn" data-reset-routine="${r.id}" type="button">Reset to Default</button>`:`<button class="text-btn danger-text" data-delete-routine="${r.id}" type="button">Delete</button>`}</div></div><div class="routine-exercise-preview">${routinePreviewMarkup(r.items||[])}</div></article>`).join(""):query?'<div class="empty">No routines match your search.</div>': '<div class="empty">No saved routines yet. Create one to build your training library.</div>';
 root.querySelectorAll("[data-start-routine]").forEach(b=>b.onclick=()=>startRoutine(+b.dataset.startRoutine));
 root.querySelectorAll("[data-delete-routine]").forEach(b=>b.onclick=()=>{if(!confirm("Delete this saved routine? Scheduled entries using it will remain but become unavailable."))return;data.routines=data.routines.filter(r=>r.id!==+b.dataset.deleteRoutine);Object.keys(data.schedule||{}).forEach(k=>{if(data.schedule[k]===+b.dataset.deleteRoutine)delete data.schedule[k]});persist();renderRoutines()});
 root.querySelectorAll("[data-edit-routine]").forEach(b=>b.onclick=()=>editRoutine(+b.dataset.editRoutine));
 root.querySelectorAll("[data-duplicate-routine]").forEach(b=>b.onclick=()=>{const r=data.routines.find(x=>x.id===+b.dataset.duplicateRoutine);if(!r)return;const name=prompt("Name the duplicated routine:",`${r.name} Copy`);if(!name||!name.trim())return;data.routines.push({...clone(r),id:Date.now(),name:name.trim(),stockId:null,stockName:null,createdAt:new Date().toISOString()});persist();renderRoutines();});
 root.querySelectorAll("[data-reset-routine]").forEach(b=>b.onclick=()=>{const r=data.routines.find(x=>x.id===+b.dataset.resetRoutine);if(!r||!confirm("Restore this stock routine to its original default?"))return;const i=Number(r.stockId.replace("stock-",""))-1,def=STOCK_ROUTINES[i];r.name=def[0];r.stockName=def[0];r.items=stockRoutineItems(def[1],i);persist();renderRoutines();});
 renderCalendar();
}
function startRoutine(id){
 const r=(data.routines||[]).find(x=>x.id===id);if(!r)return;
 clearInterval(timerInterval);clearTimeout(timerHideTimeout);timerRunning=false;
 $("workoutCelebration")?.classList.add("hidden");$("restTimerPanel")?.classList.add("hidden");
 $("exerciseArea")?.classList.add("hidden");$("activeWorkout")?.classList.add("hidden");
 workoutPlan=clone(r.items||[]).map(x=>({...x,groupId:x.groupId??Date.now()+Math.random()}));
 if(!workoutPlan.length)return;
 // finishWorkout hides the workout page sections; restore the normal workout surface before loading a routine again.
 $("workoutPanel").classList.remove("hidden");$("workoutPanel").querySelectorAll(":scope > section.panel").forEach(section=>section.classList.remove("hidden"));
 $("workoutCelebration")?.classList.add("hidden");$("restDock")?.classList.add("hidden");
 activeRoutineId=r.id;workoutStartedAt=Date.now();activePlanIndex=0;activePlanRound=0;
 $("workoutName").value=r.name;$("workoutName").dataset.edited="true";
 $("builderLaunch").classList.add("hidden");$("builderPanel").classList.add("hidden");
 showView("workout");$("workoutCelebration")?.classList.add("hidden");
 $("activeWorkout").classList.remove("hidden");renderPlan();loadPlanExercise(0);
}
function editRoutine(id){openRoutineBuilder(id);}
function dateKeyUTC(date){return `${date.getUTCFullYear()}-${String(date.getUTCMonth()+1).padStart(2,"0")}-${String(date.getUTCDate()).padStart(2,"0")}`;}
function recurringOccurrences(fromKey,toKey){
 const out={};const from=new Date(fromKey+"T00:00:00Z"),to=new Date(toKey+"T00:00:00Z");
 (data.recurringSchedule||[]).forEach(rule=>{
  const routine=(data.routines||[]).find(r=>String(r.id)===String(rule.routineId));
  const interval=Math.max(1,Math.min(365,+rule.everyDays||1));
  if(!routine||!/^\d{4}-\d{2}-\d{2}$/.test(rule.startDate||""))return;
  const start=new Date(rule.startDate+"T00:00:00Z");
  const first=start>from?start:from;
  const delta=Math.floor((first-start)/86400000);
  const advance=(interval-(delta%interval))%interval;
  const cursor=new Date(first.getTime()+advance*86400000);
  while(cursor<=to){
   const key=dateKeyUTC(cursor);
   if(!out[key])out[key]=[];
   if(!out[key].some(x=>String(x.id)===String(routine.id)))out[key].push({id:routine.id,name:routine.name,items:routine.items||[]});
   cursor.setUTCDate(cursor.getUTCDate()+interval);
  }
 });
 return out;
}
function renderRecurringSchedules(){
 const routineSelect=$("recurringRoutine"),list=$("recurringScheduleList");
 if(!routineSelect||!list)return;
 const routines=data.routines||[];
 routineSelect.innerHTML=`<option value="">Choose a routine</option>`+routines.map(r=>`<option value="${r.id}">${esc(r.name)}</option>`).join("");
 $("addRecurringSchedule").disabled=!routines.length;
 if(!$("recurringStartDate").value)$("recurringStartDate").value=todayKey();
 list.innerHTML=(data.recurringSchedule||[]).map(rule=>{
  const routine=routines.find(r=>String(r.id)===String(rule.routineId));
  return `<article class="recurring-rule" data-recurring-id="${rule.id}"><strong>${esc(routine?.name||"Missing routine")}</strong><label>Every <input type="number" min="1" max="365" value="${Math.max(1,+rule.everyDays||1)}" data-recurring-days="${rule.id}"> days</label><label>Starting <input type="date" value="${esc(rule.startDate||todayKey())}" data-recurring-date="${rule.id}"></label><label>Start time <input type="time" value="${esc(rule.time||"")}" data-recurring-time="${rule.id}"></label><button class="text-btn danger-text" type="button" data-delete-recurring="${rule.id}">Remove</button></article>`;
 }).join("")||'<p class="hint">No interval schedules yet.</p>';
 list.querySelectorAll("[data-recurring-days],[data-recurring-date],[data-recurring-time]").forEach(input=>input.onchange=()=>{
  const rule=(data.recurringSchedule||[]).find(x=>String(x.id)===String(input.dataset.recurringDays||input.dataset.recurringDate||input.dataset.recurringTime));
  if(!rule)return;
  if(input.dataset.recurringDays)rule.everyDays=Math.max(1,Math.min(365,+input.value||1));
  else if(input.dataset.recurringDate&&/^\\d{4}-\\d{2}-\\d{2}$/.test(input.value))rule.startDate=input.value;else if(input.dataset.recurringTime)rule.time=input.value;
  persist();renderWorkoutMonth();
 });
 list.querySelectorAll("[data-delete-recurring]").forEach(button=>button.onclick=()=>{
  data.scheduleTimes=data.scheduleTimes&&typeof data.scheduleTimes==="object"?data.scheduleTimes:{};data.recurringSchedule=(data.recurringSchedule||[]).filter(x=>String(x.id)!==String(button.dataset.deleteRecurring));
  persist();renderRecurringSchedules();renderWorkoutMonth();
 });
}
function renderWorkoutMonth(){
 const root=$("workoutMonthCalendar");if(!root)return;
 const year=calendarMonth.getFullYear(),month=calendarMonth.getMonth();
 $("calendarMonthLabel").textContent=calendarMonth.toLocaleDateString(undefined,{month:"long",year:"numeric"});
 const first=new Date(year,month,1);
 const weekStartsSunday=(data.units?.weekStart||"Sunday")==="Sunday";
 const offset=weekStartsSunday?first.getDay():(first.getDay()+6)%7;
 const daysInMonth=new Date(year,month+1,0).getDate();
 const weekdayNames=weekStartsSunday?["Sun","Mon","Tue","Wed","Thu","Fri","Sat"]:["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
 const groups=new Map();
 (data.entries||[]).forEach(e=>{
  if(!e.date)return;
  const date=dateKey(e.date),name=(e.workoutName||"Workout").trim()||"Workout";
  const key=e.workoutId!==undefined&&e.workoutId!==null?`${date}|${String(e.workoutId)}`:`${date}|${name}`;
  if(!groups.has(key))groups.set(key,{date,name,entries:[]});
  const g=groups.get(key);g.entries.push(e);if(e.workoutName)g.name=e.workoutName;
 });
 const byDate={};groups.forEach(g=>{(byDate[g.date]??=[]).push(g)});
 const monthStart=`${year}-${String(month+1).padStart(2,"0")}-01`;
 const monthEnd=`${year}-${String(month+1).padStart(2,"0")}-${String(daysInMonth).padStart(2,"0")}`;
 const plannedByDate=recurringOccurrences(monthStart,monthEnd);
 const monthCursor=new Date(year,month,1),todayKeyValue=todayKey();
 while(monthCursor.getMonth()===month){
  const key=`${year}-${String(month+1).padStart(2,"0")}-${String(monthCursor.getDate()).padStart(2,"0")}`;
  if(key>=todayKeyValue){
   const weekday=monthCursor.toLocaleDateString("en-US",{weekday:"long"});
   const routineId=data.schedule?.[weekday];
   const routine=(data.routines||[]).find(r=>String(r.id)===String(routineId));
   if(routine){plannedByDate[key]=plannedByDate[key]||[];if(!plannedByDate[key].some(x=>String(x.id)===String(routine.id)))plannedByDate[key].push({id:routine.id,name:routine.name,items:routine.items||[]});}
  }
  monthCursor.setDate(monthCursor.getDate()+1);
 }
 const cells=weekdayNames.map(d=>`<div class="month-weekday">${d}</div>`);
 for(let i=0;i<offset;i++)cells.push('<div class="month-day outside"></div>');
 for(let day=1;day<=daysInMonth;day++){
  const key=`${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
  const workouts=byDate[key]||[],today=key===todayKeyValue,selected=key===calendarSelectedDate;
  const completedDot=workouts.length?'<span class="calendar-dot completed" style="display:block;flex:0 0 10px;width:10px;height:10px;min-width:10px;min-height:10px;border-radius:50%;background:#C6FF00;opacity:1;visibility:visible" title="Completed workout" aria-label="Completed workout"></span>':'';
  const plannedItems=plannedByDate[key]||[];
  const plannedDot=plannedItems.length?'<span class="calendar-dot planned" style="display:block;flex:0 0 10px;width:10px;height:10px;min-width:10px;min-height:10px;border-radius:50%;background:transparent;border:2px solid #8BC400;box-sizing:border-box;opacity:1;visibility:visible" title="Planned routine" aria-label="Planned routine"></span>':"";
  cells.push(`<button type="button" class="month-day month-day-button${today?" today":""}${selected?" selected":""}${workouts.length?" has-workout":""}${plannedItems.length?" has-planned":""}" data-month-date="${key}" aria-pressed="${selected}" aria-label="${prettyDate(key)}${workouts.length?", completed workout":""}${plannedItems.length?", planned routine":""}"><span class="month-date">${day}</span><span class="month-day-dots">${completedDot}${plannedDot}</span></button>`);
 }
 const total=offset+daysInMonth,tail=(7-total%7)%7;
 for(let i=0;i<tail;i++)cells.push('<div class="month-day outside"></div>');
 const selectedWorkouts=byDate[calendarSelectedDate]||[];
 const selectedPlans=plannedByDate[calendarSelectedDate]||[];
 const details=[];
 if(selectedWorkouts.length){
  details.push(`<section class="month-detail-group"><h4>Completed</h4>${selectedWorkouts.map(w=>`<article class="month-detail-workout"><strong>${esc(w.name)}</strong><div class="month-detail-exercises">${w.entries.map(e=>`<div class="month-detail-exercise"><span>${esc(e.exercise)}</span><small>${esc(e.cardioData?describeCardio(e):describeSets(e))}</small>${e.notes?`<small>Note: ${esc(e.notes)}</small>`:""}</div>`).join("")}</div></article>`).join("")}</section>`);
 }
 if(selectedPlans.length){
  details.push(`<section class="month-detail-group planned-detail"><h4>Planned</h4>${selectedPlans.map(w=>`<article class="month-detail-workout"><strong>${esc(w.name)}</strong><div class="month-detail-exercises">${(w.items||[]).map(e=>`<div class="month-detail-exercise"><span>${esc(e.exercise)}</span><small>${esc(e.group||"")}${e.kind&&e.kind!=="single"?` · ${esc(e.kind)}`:""}</small></div>`).join("")||'<small>Exercise details unavailable.</small>'}</div></article>`).join("")}</section>`);
 }
 root.innerHTML=`${cells.join("")}<section class="month-selected-details"><div class="section-head"><h3>${prettyDate(calendarSelectedDate)}</h3><span class="hint">${selectedWorkouts.length+selectedPlans.length?`${selectedWorkouts.length} completed · ${selectedPlans.length} planned`:"No workouts scheduled"}</span></div>${details.length?details.join(""):'<p class="hint">No completed or planned workouts for this date.</p>'}</section>`;
 root.querySelectorAll("[data-month-date]").forEach(button=>button.onclick=()=>{calendarSelectedDate=button.dataset.monthDate;renderWorkoutMonth()});
}

function routineEstimatedMinutes(routine){
 const items=Array.isArray(routine?.items)?routine.items:[];
 const fallback=Math.max(10,items.length*10);
 const routineId=String(routine?.id??"");
 const sessions=new Map();
 (data.entries||[]).forEach(e=>{
  if(String(e.routineId??"")!==routineId||!e.workoutId)return;
  const key=String(e.workoutId),s=sessions.get(key)||{start:Infinity,end:0};
  const a=e.startedAt?new Date(e.startedAt).getTime():NaN,b=e.endedAt?new Date(e.endedAt).getTime():NaN;
  if(Number.isFinite(a))s.start=Math.min(s.start,a);
  if(Number.isFinite(b))s.end=Math.max(s.end,b);
  sessions.set(key,s);
 });
 const mins=[...sessions.values()].map(s=>Math.round((s.end-s.start)/60000)).filter(n=>n>=5&&n<=300);
 if(!mins.length)return fallback;
 return Math.max(5,Math.round(mins.reduce((a,b)=>a+b,0)/mins.length));
}
function formatMinutes(mins){
 mins=Math.max(0,Math.round(mins||0));
 return mins<60?`${mins} min`:`${Math.floor(mins/60)}h ${String(mins%60).padStart(2,"0")}m`;
}
function weekStartFor(key){
 const d=new Date(key+"T12:00:00"),sunday=(data.units?.weekStart||"Sunday")==="Sunday";
 const back=sunday?d.getDay():(d.getDay()+6)%7;
 d.setDate(d.getDate()-back);return d;
}
function addDaysKey(key,n){
 const d=new Date(key+"T12:00:00");d.setDate(d.getDate()+n);
 return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

function renderCalendar(){
 renderWorkoutMonth();
 const root=$("weeklyCalendar");if(!root)return;
 const weekStart=weekStartFor(calendarSelectedDate),weekStartKey=dateKey(weekStart);
 const days=Array.from({length:7},(_,i)=>addDaysKey(weekStartKey,i));
 const weekdayNames=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
 const groups=new Map();
 (data.entries||[]).forEach(e=>{
  if(!e.date)return;const d=dateKey(e.date),name=(e.workoutName||"Workout").trim()||"Workout";
  const k=e.workoutId!==undefined&&e.workoutId!==null?`${d}|${e.workoutId}`:`${d}|${name}`;
  if(!groups.has(k))groups.set(k,{date:d,name,entries:[]});
  groups.get(k).entries.push(e);
 });
 const completed={};groups.forEach(g=>(completed[g.date]??=[]).push(g));
 const recurring=recurringOccurrences(days[0],days[6]);
 const planned={};
 days.forEach(day=>{
  if(day<todayKey())return;
  const dt=new Date(day+"T12:00:00"),weekday=weekdayNames[dt.getDay()];
  const routineId=data.schedule?.[weekday],routine=(data.routines||[]).find(r=>String(r.id)===String(routineId));
  if(routine){planned[day]=planned[day]||[];planned[day].push({...routine,source:"weekday",time:data.scheduleTimes?.[weekday]||""});}
  (recurring[day]||[]).forEach(r=>{if(!planned[day]?.some(x=>String(x.id)===String(r.id))){planned[day]=planned[day]||[];planned[day].push({...r,source:"interval",time:(data.recurringSchedule||[]).find(q=>String(q.routineId)===String(r.id)&&q.startDate<=day)?.time||""});}});
 });
 const selectedPlans=planned[calendarSelectedDate]||[],selectedDone=completed[calendarSelectedDate]||[];
 const rangeLabel=`${prettyDate(days[0])} – ${prettyDate(days[6])}`;
 $("weeklyRangeLabel")&&($("weeklyRangeLabel").textContent=rangeLabel);
 root.innerHTML=`<div class="dated-week-grid">${days.map(day=>{
  const plans=planned[day]||[],done=completed[day]||[],chosen=day===calendarSelectedDate;
  const names=[...done.map(x=>`<span class="week-event completed-event">${esc(x.name)}</span>`),...plans.map(x=>`<span class="week-event planned-event">${esc(x.name)}</span>`)];
  return `<button type="button" class="dated-week-day${chosen?" selected":""}" data-week-date="${day}" aria-pressed="${chosen}"><span class="week-day-heading">${new Date(day+"T12:00:00").toLocaleDateString(undefined,{weekday:"short"})} <b>${Number(day.slice(-2))}</b></span>${names.join("")||'<span class="week-empty">Rest / open</span>'}</button>`;
 }).join("")}</div>
 <section class="calendar-routine-details"><div class="section-head"><h3>${prettyDate(calendarSelectedDate)}</h3><span class="hint">${selectedDone.length} completed · ${selectedPlans.length} planned</span></div>
 ${selectedDone.map(w=>`<article class="month-detail-workout"><strong>${esc(w.name)}</strong><div class="month-detail-exercises">${w.entries.map(e=>`<div class="month-detail-exercise"><span>${esc(e.exercise)}</span><small>${esc(e.cardioData?describeCardio(e):describeSets(e))}</small></div>`).join("")}</div></article>`).join("")}
 ${selectedPlans.map(r=>`<article class="month-detail-workout planned-detail"><strong>${esc(r.name)}</strong><p class="hint">${(r.items||[]).length} exercises · Estimated ${formatMinutes(routineEstimatedMinutes(r))}${r.time?` · Planned for ${esc(r.time)}`:""}</p><div class="routine-preview">${routinePreviewMarkup(r.items||[])}</div><button type="button" class="primary small-primary" data-start-scheduled="${r.id}">Start Workout</button></article>`).join("")}
 ${!selectedDone.length&&!selectedPlans.length?'<p class="hint">No completed or planned workouts for this date.</p>':""}
 </section>`;
 root.querySelectorAll("[data-week-date]").forEach(b=>b.onclick=()=>{calendarSelectedDate=b.dataset.weekDate;calendarMonth=new Date(calendarSelectedDate+"T12:00:00");renderCalendar()});
 root.querySelectorAll("[data-start-scheduled]").forEach(b=>b.onclick=()=>startRoutine(Number(b.dataset.startScheduled)));
 const weekdayRoot=$("weeklyCalendarTemplate");
 if(weekdayRoot){
  const weekDays=(data.units?.weekStart||"Sunday")==="Sunday"?weekdayNames:[...weekdayNames.slice(1),"Sunday"];
  weekDays.forEach(day=>{});
  weekdayRoot.innerHTML=`<div class="weekly-days">${weekDays.map(day=>{
   const id=data.schedule?.[day],r=(data.routines||[]).find(x=>String(x.id)===String(id));
   return `<article class="calendar-day"><div class="calendar-day-select"><strong>${day}</strong><span>${r?esc(r.name):"Rest / Open"}</span></div><label>Routine<select data-schedule-day="${day}"><option value="">Rest / Open</option>${(data.routines||[]).map(x=>`<option value="${x.id}" ${String(x.id)===String(id)?"selected":""}>${esc(x.name)}</option>`).join("")}</select></label><label>Start time<input type="time" value="${esc(data.scheduleTimes?.[day]||"")}" data-schedule-time="${day}"></label></article>`;
  }).join("")}</div>`;
  weekdayRoot.querySelectorAll("[data-schedule-day]").forEach(s=>s.onchange=()=>{data.schedule=data.schedule||{};if(s.value)data.schedule[s.dataset.scheduleDay]=+s.value;else delete data.schedule[s.dataset.scheduleDay];persist();renderCalendar()});
  weekdayRoot.querySelectorAll("[data-schedule-time]").forEach(t=>t.onchange=()=>{data.scheduleTimes=data.scheduleTimes||{};if(t.value)data.scheduleTimes[t.dataset.scheduleTime]=t.value;else delete data.scheduleTimes[t.dataset.scheduleTime];persist();renderCalendar()});
 }
 renderRecurringSchedules();
}

function showView(name){
 if(name==="workout"&&!workoutPlan.length&&$("builderPanel")?.classList.contains("hidden")){
   const panel=$("workoutPanel");
   panel?.classList.remove("hidden");
   panel?.querySelectorAll(":scope > section.panel").forEach(section=>{
     if(section.id!=="workoutCelebration")section.classList.remove("hidden");
   });
   $("workoutCelebration")?.classList.add("hidden");
   $("builderLaunch")?.classList.remove("hidden");
   $("activeWorkout")?.classList.add("hidden");
   $("exerciseArea")?.classList.add("hidden");
 }
 const views={workout:"workoutPanel",planning:"planningPanel",manage:"managePanel",backup:"backupPanel",history:"historyPanel",analytics:"analyticsPanel"};
 Object.entries(views).forEach(([key,id])=>{const el=$(id);if(el){el.classList.toggle("hidden",key!==name);el.setAttribute("aria-hidden",key!==name);}});
 document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===name));
 $("menuPop").classList.add("hidden");$("historyBtn").setAttribute("aria-expanded","false");
 if(name==="planning"){
   const panel=$("planningPanel");panel.classList.remove("hidden");panel.style.display="block";
   try{renderRoutines();}catch(err){console.error("Workout Planning render failed",err);$("routineList").innerHTML='<div class="empty">Workout Planning could not load its routine list. Your saved workout data has not been changed. Please return to Workout and try again.</div>';}
 }
 if(name==="manage")renderManage();
 if(name==="backup"){loadProfileSettings();$("shortRest").value=data.settings.short;$("longRest").value=data.settings.long;}
 if(name==="history")renderHistory();
 if(name==="analytics")renderAnalytics();
 window.scrollTo(0,0);
}
function submitExercise(){
 const g=$("group").value,x=$("exercise").value,cardio=isCardio(g,x),rows=cardio?[]:readRows(),cardioData=cardio?readCardio():null;
 if(!g||!x||(cardio?!cardioIsComplete(x,cardioData):(!rows.length||rows.some(s=>!s.reps||+s.reps<1)))){alert(cardio?"Enter At Least One Cardio Measurement.":"Enter At Least One Set With Valid Reps.");return}
 const k=draftKey(g,x),draft=data.drafts[k]||{startedAt:new Date().toISOString()};const now=new Date().toISOString(),otherDrafts=Object.values(data.drafts).filter(d=>draftKey(d.group,d.exercise)!==k&&d.touched===true),circuit=otherDrafts.length>0;
 const e={id:Date.now(),date:todayKey(),group:g,exercise:x,setsData:cardio?[]:rows.map(s=>({weight:+s.weight||0,reps:+s.reps})),...(cardio?{cardioData}:{unit:data.unit||"lb"}),notes:$("notes").value.trim(),startedAt:draft.startedAt,endedAt:now,circuit};
 data.entries.push(e);delete data.drafts[k];persist();renderToday();if(!cardio)setTimer(circuit?data.settings.short:data.settings.long,true);$("savedMsg").textContent=cardio?"Cardio Session Saved.":"Workout Saved. Rest Timer Started.";fillGroupSelect($("group"),"");$("exerciseArea").classList.add("hidden");$("notes").value="";$("setRows").innerHTML="";$("cardioFields").innerHTML="";$("lastInfo").textContent="Select a muscle group to log your next workout.";
}
function renderToday(){
 const today=todayKey();const todays=data.entries.filter(e=>e.date===today);let arr=todays;
 if(!arr.length&&data.entries.length){const latestDate=data.entries.reduce((latest,e)=>e.date>latest?e.date:latest,"");arr=data.entries.filter(e=>e.date===latestDate);}
 arr=arr.sort((a,b)=>(+b.id||0)-(+a.id||0));$("sessionCount").textContent=arr.length?`${arr.length} ${arr.length===1?"entry":"entries"}`:"0 entries";
 $("todayEntries").innerHTML=arr.length?arr.map(entryHTML).join(""):'<div class="empty">No Recent Workouts Yet.</div>';
 bindEntryActions($("todayEntries"));
}
function describeCardio(e){const fields=cardioFields[e.exercise]||[];return fields.filter(([k])=>e.cardioData?.[k]!==undefined&&e.cardioData[k]!==''&&e.cardioData[k]!==null).map(([k,label,unit])=>`${label}: ${e.cardioData[k]} ${unit}`).join(' · ')}
function describeSets(e){return setsFor(e).map((s,i)=>`S${i+1}: ${s.weight||0} ${e.unit} × ${s.reps}`).join(" · ")}
function entryHTML(e){return `<div class="entry" data-entry-id="${esc(e.id)}"><strong>${esc(e.exercise)}</strong><small>${e.workoutName?`Workout: ${esc(e.workoutName)}<br>`:""}${esc(e.group)} · ${prettyDate(e.date)}<br>${esc(e.cardioData?describeCardio(e):describeSets(e))}${e.notes?"<br>"+esc(e.notes):""}</small><div class="entry-actions"><button class="text-btn" type="button" data-edit-entry="${esc(e.id)}">Edit</button><button class="text-btn danger-text" type="button" data-delete-entry="${esc(e.id)}">Delete</button></div></div>`}
function renderHistory(){const query=($("historySearch")?.value||"").trim().toLowerCase();const all=[...data.entries].sort((x,y)=>y.date.localeCompare(x.date)||y.id-x.id);const a=all.filter(e=>!query||[e.exercise,e.group,e.workoutName,e.notes,e.date,prettyDate(e.date),e.cardioData?describeCardio(e):describeSets(e)].filter(Boolean).some(v=>String(v).toLowerCase().includes(query)));$("historyEntries").innerHTML=a.length?a.map(entryHTML).join(""):query?'<div class="empty">No workout history matches your search.</div>':'<div class="empty">No workouts logged yet.</div>';bindEntryActions($("historyEntries"))}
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
$("openBuilder").onclick=openBuilder;$("closeBuilder").onclick=()=>{const wasRoutine=builderMode==="routine";if(wasRoutine){$("routineNameWrap").classList.add("hidden");restoreRoutineBuilderPlacement();}builderMode="workout";$("workoutPanel").classList.remove("routine-builder-mode");$("builderPanel").classList.add("hidden");$("addAsGroup").classList.remove("hidden");$("builderLaunch").classList.remove("hidden");$("builderPanel").querySelector("h3").textContent="Choose Exercises";$("closeBuilder").textContent="Cancel";routineEditingId=null;routineDraftItems=[];builderSelected=[];if(wasRoutine)showView("planning");};$("builderSearch").addEventListener("input",()=>{const clear=$("clearBuilderSearch");if(clear)clear.classList.toggle("hidden",!$("builderSearch").value);renderBuilder()});$("clearBuilderSearch").onclick=()=>{$("builderSearch").value="";$("clearBuilderSearch").classList.add("hidden");$("builderSearch").focus();renderBuilder()};$("clearEquipmentFilter").onclick=()=>{builderEquipment=[];renderBuilder()};$("equipmentFilterToggle").onclick=()=>{builderEquipmentOpen=!builderEquipmentOpen;renderBuilder()};$("routineName").addEventListener("input",()=>{$("routineName").classList.remove("invalid");if(builderMode==="routine")renderBuilder();});
$("addAsSelected").onclick=()=>addPlan(builderSelected.length===1?"single":builderSelected.length===2?"superset":"circuit");
$("addAsGroup").onclick=()=>{if(builderMode==="routine")saveRoutineFromBuilder();else addPlan("single")};$("workoutName").addEventListener("input",()=>{$("workoutName").dataset.edited="true"});$("finishWorkout").onclick=finishWorkout;$("abandonWorkout").onclick=abandonWorkout;$("saveCompletedAsRoutine").onclick=saveLastWorkoutAsRoutine;$("manageFromBuilder").onclick=()=>{ $("builderPanel").classList.add("hidden");showView("manage");};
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

$("restMinus").onclick=()=>{remaining=Math.max(0,remaining-15);renderTimer();if(!remaining){clearInterval(timerInterval);timerRunning=false;$("restDock").classList.add("hidden")}};$("restPlus").onclick=()=>{remaining+=15;renderTimer()};$("restSkip").onclick=()=>{clearInterval(timerInterval);clearTimeout(timerHideTimeout);timerRunning=false;remaining=0;renderTimer();$("restDock").classList.add("hidden")};$("restAddWorkout").onclick=()=>{openBuilder();};$("restFinishWorkout").onclick=finishWorkout;$("exerciseHistoryBtn").onclick=renderExerciseHistory;$("closeExerciseHistory").onclick=closeExerciseHistory;$("celebrationDone").onclick=()=>{showView("workout");$("workoutCelebration").classList.add("hidden");$("workoutPanel").classList.remove("hidden");$("workoutPanel").querySelectorAll(":scope > section.panel").forEach(section=>section.classList.remove("hidden"));$("activeWorkout").classList.add("hidden");$("builderPanel").classList.add("hidden");$("exerciseArea").classList.add("hidden");$("builderLaunch").classList.remove("hidden");$("openBuilder").textContent="＋ Build Workout";$("openBuilder").disabled=false;window.scrollTo({top:0,behavior:"smooth"});};
["profileWeight","profileHeight","weightUnitPref","distanceUnitPref","heightUnitPref","energyUnitPref","weekStartPref","shortRest","longRest"].forEach(id=>$(id).addEventListener("input",()=>{if(id.endsWith("UnitPref")){if(id==="weightUnitPref")$("profileWeight").placeholder=`Body weight (${$(id).value})`;if(id==="heightUnitPref")$("profileHeight").placeholder=`Height (${$(id).value})`;}saveAllSettings();}));
document.querySelectorAll(".pref-toggle").forEach(b=>b.addEventListener("click",()=>{const select=$(b.dataset.pref);select.value=b.dataset.value;document.querySelectorAll(`.pref-toggle[data-pref="${b.dataset.pref}"]`).forEach(x=>x.classList.toggle("active",x===b));if(b.dataset.pref==="weightUnitPref")$("profileWeight").placeholder=`Body weight (${b.dataset.value})`;if(b.dataset.pref==="heightUnitPref")$("profileHeight").placeholder=`Height (${b.dataset.value})`;saveAllSettings();}));
$("restoreAllDefaults").onclick=restoreAllDefaults;
$("manageGroup").onchange=()=>renderManage($("manageGroup").value);
$("toggleNewGroup").onclick=()=>{const row=$("newGroupRow"),opening=row.classList.contains("hidden");row.classList.toggle("hidden");$("toggleNewGroup").setAttribute("aria-expanded",String(opening));if(opening)$("newGroup").focus();};
$("addGroup").onclick=()=>{const n=$("newGroup").value.trim();if(!n)return;if(n.toLowerCase()==="other"){alert("Other Is Not A Muscle Group.");return;}if(!data.groups.includes(n))data.groups.push(n);$("newGroup").value="";persist();$("newGroupRow").classList.add("hidden");$("toggleNewGroup").setAttribute("aria-expanded","false");renderManage(n)};
$("manageAddExercise").onclick=()=>{if(!$("manageGroup").value){alert("Select a Muscle Group First.");return;}addExerciseTo($("manageGroup").value)};
$("manageList").onclick=e=>{const b=e.target.closest("button");if(!b)return;const g=$("manageGroup").value,n=b.dataset.rename||b.dataset.hide;if(b.dataset.rename){const nn=prompt("New exercise name:",n);if(nn&&nn.trim()){data.custom[g]=[...(data.custom[g]||[]),nn.trim()];data.hidden=[...(data.hidden||[]),g+"::"+n];}}else if(b.dataset.hide){data.hidden=[...(data.hidden||[]),g+"::"+n]}persist();renderManage()};
$("exerciseInfo").onclick=()=>{const m=mediaFor($("exercise").value);if(!m)return;$("mediaInfo").innerHTML=`<div class="media-image-wrap"><img src="${esc(m.image)}" alt="${esc(m.name)}"><button class="media-close" type="button" aria-label="Close exercise illustration" title="Close">×</button></div><p>${esc(m.steps.join(" "))}</p>`;$("mediaInfo").classList.toggle("hidden");const close=$("mediaInfo").querySelector(".media-close");if(close)close.onclick=()=> $("mediaInfo").classList.add("hidden")};
function renderBackupStatus(){const el=$("lastBackupStatus");if(!el)return;const stamp=data.settings?.lastBackupAt;el.textContent=stamp?`Last backup on this device: ${new Date(stamp).toLocaleString()}`:"Last backup: Not yet exported from this device.";}
$("backupExport").onclick=()=>{data.settings=data.settings||{};data.settings.lastBackupAt=new Date().toISOString();persist();renderBackupStatus();download("workout-log-full-backup.json",JSON.stringify(fullBackup(),null,2),"application/json");};
$("backupFile").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{
 const raw=JSON.parse(await f.text());const restored=normalizeBackup(raw);
 if(!confirm(`Restore ${restored.entries.length} workout entries and ${Object.values(restored.custom).reduce((n,a)=>n+a.length,0)} custom exercises? This replaces the data currently in this app.`)){e.target.value="";return;}
 const existingRoutines=Array.isArray(data.routines)?clone(data.routines):[];
 const importedRoutines=Array.isArray(restored.routines)?restored.routines:[];
 const mergedRoutines=[...existingRoutines];
 importedRoutines.forEach(r=>{const i=mergedRoutines.findIndex(x=>String(x.id)===String(r.id)||(r.stockId&&x.stockId===r.stockId));if(i>=0)mergedRoutines[i]=r;else mergedRoutines.push(r);});
 restored.routines=mergedRoutines;
 if(!Object.keys(restored.schedule||{}).length)restored.schedule=clone(data.schedule||{});
 if(!(restored.recurringSchedule||[]).length)restored.recurringSchedule=clone(data.recurringSchedule||[]);
 if(!restored.scheduleTimes||!Object.keys(restored.scheduleTimes).length)restored.scheduleTimes=clone(data.scheduleTimes||{});
 data=restored;data.settings=data.settings||{};installStockRoutines();persist();renderBackupStatus();fillGroupSelect($("group"),"");$("group").selectedIndex=0;$("exerciseArea").classList.add("hidden");renderToday();renderHistory();renderManage();
 $("shortRest").value=data.settings.short;$("longRest").value=data.settings.long;
 document.querySelectorAll(".unit").forEach(b=>b.classList.toggle("active",b.dataset.unit===data.unit));alert("Full backup restored, including custom exercises and settings.");
 }catch(err){alert("That backup file could not be read or has an unsupported format. No existing data was changed.");}finally{e.target.value=""}};
$("csvExport").onclick=()=>{const rows=[["Date","Muscle Group","Exercise","Set","Weight","Unit","Reps","Cardio Details","Notes"]];data.entries.forEach(e=>{if(e.cardioData)rows.push([e.date,e.group,e.exercise,"","","","",describeCardio(e),e.notes||""]);else setsFor(e).forEach((s,i)=>rows.push([e.date,e.group,e.exercise,i+1,s.weight,e.unit,s.reps,"",e.notes||""]));});download("workout-history.csv",rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\n"),"text/csv")};
function download(name,text,type){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
$("createRoutine").onclick=openRoutineBuilder;
$("routineTab").onclick=()=>{$("routineTab").classList.add("active");$("calendarTab").classList.remove("active");$("routineLibraryView").classList.remove("hidden");$("weeklyCalendarView").classList.add("hidden")};
$("calendarTab").onclick=()=>{$("calendarTab").classList.add("active");$("routineTab").classList.remove("active");$("weeklyCalendarView").classList.remove("hidden");$("routineLibraryView").classList.add("hidden");renderCalendar()};
$("weeklyPrev").onclick=()=>{calendarSelectedDate=addDaysKey(calendarSelectedDate,-7);renderCalendar()};
$("weeklyNext").onclick=()=>{calendarSelectedDate=addDaysKey(calendarSelectedDate,7);renderCalendar()};
$("weeklyToday").onclick=()=>{calendarSelectedDate=todayKey();renderCalendar()};
$("calendarPrevMonth").onclick=()=>{calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()-1,1);calendarSelectedDate=`${calendarMonth.getFullYear()}-${String(calendarMonth.getMonth()+1).padStart(2,"0")}-01`;renderWorkoutMonth()};
$("calendarNextMonth").onclick=()=>{calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+1,1);calendarSelectedDate=`${calendarMonth.getFullYear()}-${String(calendarMonth.getMonth()+1).padStart(2,"0")}-01`;renderWorkoutMonth()};
$("calendarToday").onclick=()=>{const now=new Date();calendarMonth=new Date(now.getFullYear(),now.getMonth(),1);calendarSelectedDate=todayKey();renderWorkoutMonth()};
$("addRecurringSchedule").onclick=()=>{
 const routineId=+$("recurringRoutine").value,everyDays=Math.max(1,Math.min(365,+$("recurringInterval").value||1)),startDate=$("recurringStartDate").value;
 if(!routineId||!/^\d{4}-\d{2}-\d{2}$/.test(startDate)){alert("Choose a routine and a valid first planned date.");return;}
 data.recurringSchedule=data.recurringSchedule||[];
 data.recurringSchedule.push({id:Date.now(),routineId,everyDays,startDate,time:""});
 persist();renderRecurringSchedules();renderWorkoutMonth();
};
$("weekStartPref").addEventListener("change",()=>{data.units=data.units||{};data.units.weekStart=$("weekStartPref").value;persist();renderWorkoutMonth();renderCalendar()});
document.getElementById("themeToggle").addEventListener("click",e=>{e.preventDefault();e.stopPropagation();toggleTheme();});applyTheme(localStorage.getItem("workout-log-theme")||"dark");
$("routineSearch").addEventListener("input",renderRoutines);
$("historySearch").addEventListener("input",renderHistory);
// Every destination is a complete page; start on the workout log.
showView("workout");
$("today").textContent=new Date().toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"});
installStockRoutines();persist();
fillGroupSelect($("group"),"");$("group").selectedIndex=0;
if(data.unit){document.querySelectorAll(".unit").forEach(b=>b.classList.toggle("active",b.dataset.unit===data.unit))}else data.unit="lb";
$("shortRest").value=data.settings.short;$("longRest").value=data.settings.long;renderToday();setTimer(data.settings.short);
function mediaManifestLoad(){fetch("./exercise-media/manifest.json").then(r=>r.json()).then(m=>{document.body.insertAdjacentHTML("beforeend",`<script type="application/json" id="mediaManifest">${JSON.stringify(m).replace(/</g,"\\u003c")}<\/script>`)}).catch(()=>{});}
renderBackupStatus();mediaManifestLoad();
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js"));
setInterval(()=>{if(workoutPlan.length)updateWorkoutDashboard()},15000);
document.addEventListener("click",e=>{if(e.target.closest("#organizeWorkout")){e.preventDefault();openOrganizer("workout");}});
$("organizeWorkout").onclick=()=>openOrganizer("workout");
$("organizeRoutine").onclick=e=>{e.preventDefault();if(builderMode!=="routine")return;openOrganizer("routine");};
$("closeOrganize").onclick=()=>{closeOrganizerModal();};

$("timedStart").onclick=startTimed;$("timedStop").onclick=stopTimed;$("timedReset").onclick=resetTimed;
$("timedSeconds").addEventListener("input",()=>{clearInterval(timedStopwatchInterval);timedStopwatchStarted=0;timedElapsed=Math.max(0,Math.floor(+$("timedSeconds").value||0));renderTimed();saveDraft(true);});
$("closeOrganize")?.addEventListener("click",closeOrganizerModal);
$("saveOrganize")?.addEventListener("click",saveOrganizer);
$("organizeModal")?.addEventListener("click",e=>{if(e.target===$("organizeModal"))closeOrganizerModal();});
})();