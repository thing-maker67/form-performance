/* FORM 3 — athlete overview. All readings are actual records or explicitly labelled estimates. */
(() => {
  const durationAny=hours=>{if(hours===null||!Number.isFinite(hours)||hours<0)return '—';const m=Math.round(hours*60);return Math.floor(m/60)+'h '+String(m%60).padStart(2,'0')+'m'};
  const h=esc, number=v=>num(v), valid=(v,min,max)=>number(v)!==null&&+v>=min&&+v<=max;
  const phase=w=>w>=19?'Post-block review':w>=17?'Taper':w%4===3?'Deload':w<8?'Base':w<14?'Build':'Race-specific';
  const dateText=d=>new Date(d+'T12:00:00').toLocaleDateString('en-CA',{weekday:'long',month:'short',day:'numeric'});
  const dateBack=(date,n)=>{const x=new Date(date+'T12:00:00'); x.setDate(x.getDate()-n); return localDate(x)};
  const rowsBetween=(xs,a,b)=>xs.filter(x=>x.date>=a&&x.date<=b);
  const mean=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null;
  const median=xs=>{const a=xs.slice().sort((x,y)=>x-y);return a.length?(a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2:null};
  const read=(rows,key,min,max)=>rows.filter(x=>valid(x[key],min,max)).map(x=>+x[key]);
  function weekInfo(){
    const now=today(), dates=v2PeriodDays(), first=dates[0].date,last=dates[6].date,w=weekNow(),bound=w<=18;
    const allSchedule=window.formSeason3?formSeason3.schedule(formSeason3.load()):null;
    const p=allSchedule?rowsBetween(allSchedule,first,last):(bound?plan(w):[]), runs=rowsBetween(runHistory(),first,now).filter(x=>+x.distance>0), logs=rowsBetween(data.logs,first,now);
    const distance=runKm(runs), plannedKm=p.reduce((sum,x)=>sum+(+x.km||0),0),target=allSchedule&&p.length?(plannedKm>0?{km:plannedKm,source:'planned'}:null):v201WeeklyTarget(p,bound&&p.some(x=>x.date===now),w);
    const activeDates=new Set([...logs.filter(x=>['Run','Strength','Station'].includes(x.kind)),...runs].map(x=>x.date));
    const scheduled=p.filter(x=>+x.km>0||!/^(rest|recovery|not set)$/i.test(x.pm||'Rest'));
    const plannedDates=new Set(scheduled.filter(x=>x.date<=now).map(x=>x.date));
    const daysRecorded=[...plannedDates].filter(x=>activeDates.has(x)).length;
    const plannedDue=plannedDates.size;
    return {now,dates,first,last,w,bound,p,runs,logs,distance,target,activeDates,daysRecorded,plannedDue,scheduled};
  }
  window.formWeek=weekInfo;
  function weekTrack(i){
    const values=i.dates.map(d=>runKm(i.runs.filter(r=>r.date===d.date))),max=Math.max(1,...values);
    return '<div class="v3-days">'+i.dates.map((d,j)=>'<div title="'+h(d.full+': '+fmt(values[j])+' km')+'" class="'+(d.date===i.now?'is-today':'')+'"><div class="v3-daytrack"><i style="height:'+100*values[j]/max+'%"></i></div><small>'+d.label+'</small><b>'+ (values[j]>0?fmt(values[j]):'·')+'</b></div>').join('')+'</div>';
  }
  function recoveryStats(){
    const all=recs().filter(x=>x.date<=today()), seven=rowsBetween(all,dateBack(today(),6),today());
    const reference=rowsBetween(all,dateBack(today(),28),dateBack(today(),1));
    const sleeps=read(seven,'sleep',0,24),hrv=read(reference,'hrv',1,300),rest=read(reference,'resthr',20,250);
    return {all,seven,sleeps,hrv,rest,sleepMean:mean(sleeps),debt:sleeps.length?sleeps.reduce((s,x)=>s+Math.max(0,8-x),0):null,baselineHrv:hrv.length>=7?median(hrv):null,baselineRest:rest.length>=7?median(rest):null};
  }
  function best5(){
    const r=runHistory().filter(x=>Math.abs(+x.distance-5)<=.05&&+x.duration>0);
    return r.length?Math.min(...r.map(x=>+x.duration)):null;
  }
  function fmtMinutes(m){if(m===null||!Number.isFinite(m))return '—';const s=Math.round(m*60);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
  function session(i){
    const list=i.p.filter(x=>x.date===i.now),d=list[0],idx=d?.i??i.p.indexOf(d),w=d?.w??i.w;
    if(!d)return '<section class="v3-session v3-span"><p class="eyebrow">Training</p><h2>No scheduled session today</h2><button onclick="go(\'Plan\')">Open plan</button></section>';
    const strength=d?.id?null:plannedStrength(idx,w);
    const start=strength?'<button class="full" onclick="startActive('+idx+','+w+')">Start '+h(strength.label)+'</button>':'<button class="full secondary" onclick="go(\'Plan\')">View detailed plan</button>';
    return '<section class="v3-session"><p class="eyebrow">01 / Morning · planned</p><h2>'+h(d.am)+'</h2><p class="v3-session-number">'+h(d.km)+' <small>km</small></p><p class="muted">'+h(d.detail)+'</p><button class="secondary full" onclick="kind=\'Run\';go(\'Log\')">Log run manually</button></section><section class="v3-session"><p class="eyebrow">02 / Evening · planned</p><h2>'+h(d.pm)+'</h2>'+(strength?'<p class="muted">'+strength.rows.filter(x=>x.sets).length+' prescribed strength exercises</p>':'<p class="muted">See the plan for session details.</p>')+start+(list.length>1?'<p class="muted">'+(list.length-1)+' additional planned session(s). <a href="#" onclick="event.preventDefault();go(\'Plan\')">View all in Plan</a></p>':'')+'</section>';
  }
  const priorRecovery=recoverySummary;
  recoverySummary=function(){
    let s=priorRecovery(),a=recoveryStats();
    const extra='<div class="v3-reference"><div><small>28-day HRV median</small><b>'+ (a.baselineHrv===null?'—':Math.round(a.baselineHrv)+' ms')+'</b><small>'+a.hrv.length+' prior readings</small></div><div><small>28-day resting HR</small><b>'+ (a.baselineRest===null?'—':Math.round(a.baselineRest)+' bpm')+'</b><small>'+a.rest.length+' prior readings</small></div></div>';
    return s.replace(' <div class="v201-rec-actions">',extra+' <div class="v201-rec-actions">');
  };
  v2Today=function(){
    const i=weekInfo(),p=i.target?i.distance/i.target.km:null,c=2*Math.PI*44,arc=c*Math.min(1,p??0),races=data.profile.race&&/^\d{4}-\d{2}-\d{2}$/.test(data.profile.race)?Math.ceil((Date.parse(data.profile.race)-Date.parse(i.now))/86400000):null;
    const seasonRaces=window.formSeason3?formSeason3.raceList(formSeason3.load()):[],upcoming=seasonRaces.find(r=>r.date>=i.now);
    const raceCount=upcoming?Math.ceil((Date.parse(upcoming.date)-Date.parse(i.now))/86400000):races;
    const recent=runHistory().filter(r=>r.date<=i.now).slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3),pr=best5(),latest=recs().filter(r=>valid(r.vo2,10,100)&&r.date<=i.now).at(-1);
    const ringer='<div class="v3-ringline"><svg viewBox="0 0 100 100" role="img" aria-label="'+(p===null?'No target':Math.round(p*100)+' percent of weekly target')+'"><circle cx="50" cy="50" r="44" class="v3-ring-track"/>'+(arc>0?'<circle cx="50" cy="50" r="44" class="v3-ring-value" stroke-dasharray="'+arc+' '+c+'"/>':'')+'</svg><span><strong>'+fmt(i.distance)+'</strong><small> KM / '+(i.target?fmt(i.target.km)+' KM '+h(i.target.source):'NO TARGET')+'</small><b>'+(p===null?'Set a weekly target in Coach':i.runs.length?Math.round(p*100)+'% of weekly target':'No runs recorded this week')+'</b></span></div>';
    $('screen').innerHTML='<div class="v3-top"><div><p class="eyebrow">'+h(dateText(i.now))+' · '+phase(i.w)+'</p><h1>Today<span>.</span></h1></div><div class="v3-countdown"><small>Race countdown</small><b>'+(raceCount===null?'—':raceCount<0?'Past':raceCount)+'</b><small>'+(raceCount===null?'Set race in Plan':raceCount>=0?'days':'Review race')+'</small></div></div>'
      + (data.active?'<div class="v3-active"><div><small>Workout in progress</small><b>'+h(data.active.name)+'</b></div><button onclick="kind=\'Strength\';go(\'Log\')">Resume</button></div>':'')
      + '<div class="v3-dashboard"><section class="v3-distance"><p class="eyebrow">This week / distance</p>'+ringer+weekTrack(i)+'</section><section class="v3-adherence"><p class="eyebrow">Training record</p><strong>'+i.daysRecorded+'<span> / '+i.plannedDue+'</span></strong><p>Planned training days elapsed with recorded activity</p><small>Activity presence is not proof that the full prescription was completed.</small><button class="secondary full" onclick="go(\'Plan\')">Open plan</button></section>'
      + '<div class="v3-span v3-recover">'+recoverySummary()+'</div>'+session(i)
      + '<section class="v3-span v3-recent"><div class="v3-sectionheading"><h2>Recent runs</h2><button class="secondary" onclick="go(\'Stats\')">Progress</button></div>'+(recent.length?recent.map(r=>'<div class="row"><div><b>'+h(r.name||'Run')+'</b><br><small>'+h(r.date)+' · '+(r.cloud||r.source==='Garmin'?'Garmin':'Manual')+'</small></div><div>'+fmt(r.distance)+' km<br><small>'+pace(r.distance,r.duration)+'</small></div></div>').join(''):'<p class="muted">No recorded runs yet.</p>')+'</section>'
      + '<section class="v3-pr"><small>Recorded near-5 km effort</small><b>'+fmtMinutes(pr)+'</b><small>Goal: under 20:00 · measured activities between 4.95–5.05 km</small></section><section class="v3-pr"><small>Latest recorded VO₂ max</small><b>'+(latest?h(latest.vo2):'—')+'</b><small>'+(latest?h(latest.date):'No measurement')+'</small></section></div>';
  };
  function loadRecoveryPanel(a){
    const runs=runHistory(),observations=a.all.slice(-14).filter(r=>valid(r.sleep,0,24)).map(r=>({date:r.date,sleep:r.sleep,km:runKm(runs.filter(x=>x.date===r.date)),logged:runs.some(x=>x.date===r.date)}));
    return '<section class="card"><h2>Sleep & running context</h2><small>Same-date recorded sleep and run distance; association only, not causation or total training load.</small>'+ (observations.length?observations.map(x=>'<div class="row"><div>'+h(x.date)+'<br><small>'+sleepTime(x.sleep)+'</small></div><small>'+(x.logged?fmt(x.km)+' km run':'No run recorded')+'</small></div>').join(''):'<p>No paired dates recorded.</p>')+'</section>';
  }
  const prevSleep=renderSleep;
  window.formBody3=function(){
    const date=$('v3-body-date').value,lb=$('v3-body-weight').value,waist=$('v3-body-waist').value,sore=$('v3-body-sore').value,notes=$('v3-body-notes').value.trim();
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>today()||(!lb&&!waist&&!sore&&!notes)||lb&&!valid(lb,1,1000)||waist&&!valid(waist,1,150)||sore&&!valid(sore,0,10))return alert('Enter at least one valid measurement or note.');
    const previous=data.body3;data.body3=(previous||[]).filter(x=>x.date!==date).concat({date,weight:lb||null,waist:waist||null,soreness:sore||null,notes});if(!save())data.body3=previous;render();
  }
  function bodyPanel(){
    const latest=(data.body3||[]).slice().sort((a,b)=>b.date.localeCompare(a.date))[0];
    return '<section class="card"><h2>Body / check-in</h2><p class="muted">Optional manual measurements and observations, saved on this device. No diagnosis or automatic training change.</p>'+(latest?'<p>'+h(latest.date)+' · '+(latest.weight?h(latest.weight)+' lb · ':'')+(latest.waist?h(latest.waist)+' in · ':'')+(latest.soreness!==null?'Soreness '+h(latest.soreness)+'/10':'')+'</p>':'<small>No body check-in recorded.</small>')+'<form onsubmit="event.preventDefault();formBody3()"><label>Date<input id="v3-body-date" type="date" value="'+today()+'" max="'+today()+'" required></label><div class="grid"><label>Body weight / lb<input id="v3-body-weight" type="number" min="1" step=".1" max="1000"></label><label>Waist / in<input id="v3-body-waist" type="number" min="1" step=".1" max="150"></label></div><label>Soreness / 0–10<input id="v3-body-sore" type="number" min="0" max="10"></label><label>Injury or soreness notes<textarea id="v3-body-notes" maxlength="500"></textarea></label><button>Save check-in</button></form><details><summary>History</summary>'+((data.body3||[]).slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,20).map(x=>'<div class="row"><div>'+h(x.date)+'<br><small>'+h(x.notes||'')+'</small></div><small>'+[x.weight?h(x.weight)+' lb':'',x.waist?h(x.waist)+' in':'',x.soreness!==null?'Soreness '+h(x.soreness)+'/10':''].filter(Boolean).join(' · ')+'</small></div>').join('')||'<small>No history.</small>')+'</details></section>';
  }
  renderSleep=function(){
    prevSleep(); const a=recoveryStats();
    $('screen').insertAdjacentHTML('beforeend','<section class="card"><h2>Recovery context / estimates</h2><div class="v3-reference"><div><small>7-day recorded sleep average</small><b>'+sleepTime(a.sleepMean)+'</b><small>'+a.sleeps.length+' of 7 days recorded</small></div><div><small>Estimated shortfall vs 8h</small><b>'+durationAny(a.debt)+'</b><small>Recorded days only; no missing-day assumption</small></div></div><p class="muted">Sleep shortfall sums the deficit below 8 hours on measured nights. It is not a medical sleep-debt calculation.</p></section>'+loadRecoveryPanel(a)+bodyPanel());
  };
  const reportBase3=report;
  report=function(){
    const i=weekInfo(),a=recoveryStats();
    const rec=a.all.slice(-28).map(x=>({date:x.date,sleep:sleepTime(x.sleep),score:x.score??null,hrv:x.hrv??null,restingHeartRate:x.resthr??null,source:x.source||'Manual',fatigue:x.fatigue??null,pain:x.pain??null}));
    const runs=runHistory().filter(x=>x.date<=i.now).sort((x,y)=>x.date.localeCompare(y.date)).slice(-40).map(x=>({date:x.date,distanceKm:+x.distance,durationMin:+x.duration,averageHr:num(x.hr),rpe:num(x.rpe),type:x.name,source:x.cloud||x.source==='Garmin'?'Garmin':'Manual'}));
    return reportBase3()+'\n\nFORM 3 recorded weekly context (missing data stays unknown): '+JSON.stringify({weekStart:i.first,recordedKm:i.distance,plannedKm:i.target?.km??null,sleepAverage:sleepTime(a.sleepMean),recordedSleepDays:a.sleeps.length,plannedDaysWithRecordedActivity:i.daysRecorded,planDaysElapsed:i.plannedDue})+'\nAvailable recovery observations: '+JSON.stringify(rec)+'\nAvailable running records: '+JSON.stringify(runs)+'\nDo not infer unrecorded performances, diagnose injuries, or alter the training plan automatically. State uncertainty and suggest changes for approval.';
  };
  const coachBase3=renderCoach;
  renderCoach=function(){
    coachBase3();const i=weekInfo(),a=recoveryStats(),prev=rowsBetween(runHistory(),dateBack(i.first,7),dateBack(i.first,1)),kmPrev=runKm(prev),strength=i.logs.filter(x=>x.kind==='Strength'),completedSets=strength.reduce((n,x)=>n+(+x.sets||0),0);
    const head=$('screen').querySelector('h1');
    head?.insertAdjacentHTML('afterend','<section class="card"><p class="eyebrow">Weekly review · '+h(i.first)+'</p><h2>Recorded performance</h2><div class="v3-reference"><div><small>Distance this week</small><b>'+fmt(i.distance)+' km</b><small>Previous full week: '+fmt(kmPrev)+' km</small></div><div><small>Recorded strength sets</small><b>'+completedSets+'</b><small>'+new Set(strength.map(x=>x.name)).size+' exercises</small></div><div><small>Plan days with activity</small><b>'+i.daysRecorded+' / '+i.plannedDue+'</b><small>Not full-session completion</small></div><div><small>Sleep / 7 days</small><b>'+sleepTime(a.sleepMean)+'</b><small>'+a.sleeps.length+' days recorded</small></div></div><p class="muted">Compare weeks at equivalent elapsed durations before drawing conclusions. Missing sessions and recovery values are unknown, not zero. Plan changes require your approval.</p></section>');
  };
  const render3=render;
  render=function(){
    render3();
    const btn=$('nav')?.querySelector('button[onclick="go(\'Log\')"]');
    if(btn){btn.childNodes[btn.childNodes.length-1].textContent='Train';btn.setAttribute('aria-label','Train')}
    if(page==='Plan'){const season=$('sf-season'),host=$('screen');if(season){const heading=document.createElement('div');heading.innerHTML='<p class="eyebrow">Training roadmap</p><h1>Plan.</h1>';host.prepend(heading);const details=document.createElement('details');details.className='v3-original-plan';details.innerHTML='<summary>Original weekly prescriptions / edit</summary>';for(const node of [...host.children])if(node!==season&&node!==heading)details.append(node);host.append(details)}}
    document.body.classList.toggle('v3-today',page==='Today');
    document.body.classList.toggle('v3-gym',page==='Log'&&kind==='Strength'&&!!data.active);
  };
})();
