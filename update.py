from pathlib import Path
p=Path('/mnt/data/v418/app.js')
s=p.read_text()
old='''function renderExerciseHistory(){if(!$('''
# replace complete single-line function
start=s.index('function renderExerciseHistory(){')
end=s.index('\nfunction closeExerciseHistory',start)
new=r'''function renderExerciseHistory(){if(!$('exerciseHistoryPanel').classList.contains('hidden')){closeExerciseHistory();return;}const x=$('exercise').value,g=$('group').value;if(!x||!g)return;const entries=data.entries.filter(e=>e.group===g&&(e.exercise||e.name)===x).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||(+b.id||0)-(+a.id||0));const strength=entries.filter(e=>!e.cardioData).flatMap(e=>setsFor(e).map((set,i)=>({weight:+set.weight||0,reps:+set.reps||0,unit:e.unit||data.unit||'lb',date:e.date,entry:e,set:i+1})));const best=strength.reduce((m,v)=>v.weight>m.weight?v:m,{weight:0,reps:0,unit:data.unit||'lb'});const latest=entries[0];let recovery=0,recoveryLabel='No recent session';if(latest){let lastTime=latest.endedAt?new Date(latest.endedAt).getTime():new Date((latest.date||todayKey())+'T12:00:00').getTime();const elapsed=Math.max(0,Date.now()-lastTime);recovery=Math.min(100,Math.round(elapsed/(48*60*60*1000)*100));recoveryLabel=recovery>=100?'Estimated recovered':`${recovery}% estimated`;}const totalVolume=strength.reduce((sum,v)=>sum+v.weight*v.reps,0);const stats=`<div class="exercise-history-summary"><div class="exercise-history-metrics"><div><small>Best set</small><strong>${strength.length?`${esc(best.weight)} ${esc(best.unit)} × ${esc(best.reps)}`:'—'}</strong></div><div><small>Sessions</small><strong>${entries.length}</strong></div><div><small>Logged volume</small><strong>${strength.length?Math.round(totalVolume).toLocaleString()+' '+esc(data.unit||'lb'):'—'}</strong></div></div><div class="recovery-summary"><div class="recovery-summary-head"><strong>Estimated recovery</strong><b>${latest?recovery+'%':'—'}</b></div><div class="recovery-track"><i style="width:${latest?recovery:0}%"></i></div><small>${esc(recoveryLabel)} · time-based estimate using 48 hours since last logged session, not a measurement of muscle readiness.</small></div></div>`;$('exerciseHistoryTitle').textContent=x+' History';$('exerciseHistoryContent').innerHTML=stats+(entries.length?entries.map(e=>{const date=e.date?prettyDate(e.date):'Date unavailable';const body=e.cardioData?esc(describeCardio(e)):esc(setsFor(e).map((s,i)=>`Set ${i+1}: ${s.weight??0} ${e.unit||data.unit||'lb'} × ${s.reps??10}`).join(' · '));return `<article class="exercise-history-entry"><strong>${esc(date)}</strong>${body}${e.notes?`<div><b>Note:</b> ${esc(e.notes)}</div>`:''}</article>`}).join(''):'<p class="personal-best-empty">No previous workouts recorded for this exercise yet.</p>');$('exerciseHistoryPanel').classList.remove('hidden');$('exerciseHistoryBtn').setAttribute('aria-expanded','true');$('lastInfo').classList.add('hidden');$('mediaInfo').classList.add('hidden');}'''
s=s[:start]+new+s[end:]
# Replace Recent Activity renderer with richer metrics for each exercise.
old='''function renderToday(){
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
}'''
new='''function renderToday(){
 const today=todayKey();const todays=data.entries.filter(e=>e.date===today);let arr=todays;
 if(!arr.length&&data.entries.length){const latestDate=data.entries.reduce((latest,e)=>e.date>latest?e.date:latest,"");arr=data.entries.filter(e=>e.date===latestDate);}
 arr=arr.sort((a,b)=>(+b.id||0)-(+a.id||0));$("sessionCount").textContent=arr.length?`${arr.length} ${arr.length===1?"entry":"entries"}`:"0 entries";
 $("todayEntries").innerHTML=arr.length?arr.map(e=>{const base=entryHTML(e);if(e.cardioData)return base;const sets=setsFor(e);if(!sets.length)return base;const best=sets.reduce((m,v)=>((+v.weight||0)>(+m.weight||0)?v:m),sets[0]);const volume=sets.reduce((sum,v)=>sum+(+v.weight||0)*(+v.reps||0),0);const metric=`<div class="recent-entry-metrics"><span><small>Best set</small><b>${esc(best.weight||0)} ${esc(e.unit||data.unit||'lb')} × ${esc(best.reps||0)} reps</b></span><span><small>Total volume</small><b>${Math.round(volume).toLocaleString()} ${esc(e.unit||data.unit||'lb')}</b></span></div>`;return base.replace('<div class="entry-actions">',metric+'<div class="entry-actions">');}).join(""):'<div class="empty">No Recent Workouts Yet.</div>';
 bindEntryActions($("todayEntries"));
}'''
assert old in s
s=s.replace(old,new)
p.write_text(s)
