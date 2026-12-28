(()=>{
const h=esc, day=d=>new Date(d+'T12:00:00'),short=d=>day(d).toLocaleDateString('en-CA',{month:'short',day:'numeric'}),round=x=>Math.round(x*10)/10;
let pick=today(),range=7;
const train="kind='Strength';go('Log')",btn=(name,action,cls='')=>`<button class="${cls}" onclick="${action}">${name}</button>`;
window.ovPick=d=>{pick=d;render();if(matchMedia("(max-width:680px)").matches)document.querySelector(".schedule")?.scrollIntoView({block:"nearest"})};
window.ovRange=n=>{range=n;render()};
window.ovStats=m=>{go('Stats');document.getElementById(m==='HYROX'?'p2-view1':'p2-view0')?.click();if(m!=='HYROX'){const b=document.querySelector('[data-i3-mode="'+m+'"]');b?.click();$('i3-module')?.scrollIntoView()}};
window.ovBody=f=>{const v=Object.fromEntries(new FormData(f));if(!v.kg&&!v.fat){alert('Enter weight or body fat.');return}const old=data.body31;const prev=old?.find(x=>x.date===v.date);if(prev){v.kg||=prev.kg;v.fat||=prev.fat}data.body31=[...(old||[]).filter(a=>a.date!==v.date),v].sort((a,b)=>a.date.localeCompare(b.date));if(save())render();else data.body31=old};
const bar=(v,max)=>'<i style="width:'+Math.min(100,v*100/max)+'%"></i>';
const title=(name,link,action)=>'<div class="ot"><h2>'+name+'</h2>'+btn(link,action,'txt')+'</div>';
const baseGo=go;go=function(target){if(target==='Today')pick=today();baseGo(target)};
const prior=v2Today;
window.ovClassic=()=>{prior();$('screen').insertAdjacentHTML('beforeend',btn('Open Fuel',"go('Fuel')"));document.querySelector('main').scrollTop=0};
v2Today=function(){
let i=formWeek(),s=formSeason3.load(),race=formSeason3.raceList(s).find(r=>r.date>=i.now),days=i.dates.map(d=>d.date),list=i.p.filter(d=>d.date===pick),p=list[0],km=days.map(d=>i.p.filter(x=>x.date===d).reduce((a,b)=>a+(+b.km||0),0)),dist=days.map(d=>runKm(i.runs.filter(x=>x.date===d))),max=Math.max(1,...km,...dist),r=recs().filter(x=>x.date<=i.now).at(-1),fuel=s.fuel.filter(x=>x.date===i.now),ml=fuel.filter(x=>x.type==='water').reduce((a,b)=>a+(+b.ml||0),0),meals=fuel.filter(x=>x.type==='meal'),body=data.body31||[],latest=body.at(-1),lift=i.logs.filter(x=>x.kind==='Strength'&&!x.warmup),runs=runHistory().filter(x=>x.date<=i.now&&x.distance>0).sort((a,b)=>b.date.localeCompare(a.date)),last=runs[0],bench=data.hyroxV2?.benchmarks||[];
let strength=p&&!p.id&&plannedStrength(p.i,p.w);
const current=i.p.find(x=>x.date===i.now&&!x.id),session=current&&plannedStrength(current.i,current.w);
let week=i.w>=0&&i.w<19&&i.p.length?'Week '+(i.w+1)+' / 19':'Season';
let labels=['M','T','W','T','F','S','S'];
let goal=race?race.date:'2027-04-21',left=Math.round((Date.parse(goal)-Date.parse(i.now))/86400000);
let history=Array.from({length:range},(_,j)=>{let d=day(i.now);d.setDate(d.getDate()+j-range+1);return localDate(d)}),values=history.map(d=>runs.filter(x=>x.date===d).reduce((a,b)=>a+Number(b.distance),0));
$('screen').innerHTML=`<div class="os">
<div class="ot intro"><div><small>${day(i.now).toLocaleDateString('en-CA',{weekday:'long',month:'long',day:'numeric'})}</small><h1>Overview<span>.</span></h1></div>${btn(data.active?'Resume workout':session?'Start '+h(session.label):'Start workout',!data.active&&session?'startActive('+current.i+','+current.w+')':train,'primary')}</div>
<div class="tiles">
<section class="race"><div class="front"><small>${race?'Next race':'Men’s Open Doubles'}</small><h2>${h(race?.name||'HYROX Ottawa')}</h2><div class="big">${left>=0?left+' <em>days</em>':'Set date'}</div><p>${race?h(short(goal)+' · '+h(race.division||'Race day')):'To target window · Apr 21–25, 2027'}</p></div>
<div class="periods">${['Base','Build','Race prep','Taper'].map((n,j)=>{let a=[0,8,14,17,19];return '<div style="flex:'+(a[j+1]-a[j])+'"><div>'+bar(i.p.length?Math.max(0,i.w-a[j]+1):0,a[j+1]-a[j])+'</div>'+n+'</div>'}).join('')}</div></section>
<section class="week">${title('Training week','Plan',"go('Plan')")}<div class="big">${i.runs.length?round(i.distance):'—'} <em>/ ${i.target?round(i.target.km):'—'} km</em></div>
<div class="chart">${days.map((d,j)=>btn('<div><b style="height:'+km[j]*100/max+'%"></b><i style="height:'+dist[j]*100/max+'%"></i></div>'+labels[j],"ovPick('"+d+"')",pick===d?'sel':'').replace('<button','<button aria-label="'+d+' planned '+km[j]+' km, recorded '+round(dist[j])+' km"')).join('')}</div><div class="legend"><i></i>Recorded <i></i>Planned <span>${week}</span></div></section>
<section class="schedule">${title(pick===i.now?'Today':short(pick),pick===i.now?'Schedule':'Today',pick===i.now?"go('Plan')":"ovPick(today())")}
${list.map(x=>['am','pm'].map((k,j)=>'<details><summary><small>'+k.toUpperCase()+'</small>'+h(x[k]||'Unscheduled')+(j||!+x.km?'':' · '+h(x.km)+' km')+'</summary><p>'+h(j?(plannedStrength(x.i,x.w)?.rows||[]).map(a=>a.name).join(' · ')||x.pm:x.detail)+'</p></details>').join('')).join('')||'<p>No scheduled sessions</p>'}
${strength&&!data.active?btn('Start '+h(strength.label),'startActive('+p.i+','+p.w+')','primary'):''}</section>
<section class="recover">${title('Recovery','Sleep details',"go('Sleep')")}<div class="readings">${[['Sleep',sleepTime(r?.sleep)],['HRV',r?.hrv?r.hrv+' ms':'—'],['Resting HR',r?.resthr?r.resthr+' bpm':'—']].map(([k,v])=>'<div><small>'+k+'</small><strong>'+h(v)+'</strong></div>').join('')}</div><div class="ot"><p>${r?'Latest · '+short(r.date):'No readings on this device'}</p>${btn('Check in',"kind='Recovery';go('Log')",'txt')}</div>${cloudPanel()}</section>
<section class="runs">${title('Running','Analysis',"ovStats('Running')")}<div class="ot"><strong>${runs.some(x=>history.includes(x.date))?round(values.reduce((a,b)=>a+b,0))+' km':'No runs logged'}</strong><div>${[7,28,90].map(n=>btn(n+'D','ovRange('+n+')',range===n?'on':'txt')).join('')}</div></div><div class="trend">${values.map((v,j)=>'<div title="'+history[j]+' · '+round(v)+' km" style="height:'+Math.max(2,v*100/Math.max(1,...values))+'%;background:'+(v?'#c6ed91':'#545952')+'"></div>').join('')}</div><p>${short(history[0])} – ${short(i.now)} · Daily distance</p><hr>${last?'Last run · '+short(last.date)+' · '+round(last.distance)+' km · '+h(pace(last.distance,last.duration)):'Sync Garmin or log your first run.'}</section>
<section>${title('Strength','History',"ovStats('Strength')")}<strong>${lift.length||'—'} working sets</strong><p>This week · Warmups excluded</p>${[...new Set(lift.map(x=>x.name))].map(n=>'<p>'+h(n)+' · '+lift.filter(x=>x.name===n).length+' sets</p>').join('')}${btn(data.active?'Resume workout':'Gym mode',train,'secondary')}</section>
<section>${title('HYROX','Race lab',"ovStats('HYROX')")}<strong>Open Doubles</strong><p>Ottawa · ${bench.filter(b=>b?.division==='Open Doubles').length} Doubles benchmarks</p>${btn('Test progress',"go('Stats');$('p2-view2').click()",'txt')} ${btn('Station matrix',"ovStats('HYROX')",'secondary')}</section>
<section id="sf-fuel-link">${title('Fuel','Open fuel',"go('Fuel')")}${meals.length||ml?'<strong>'+meals.length+' meals · '+ml+' ml</strong><p>Logged today</p>':'<p>Optional meal and water log</p>'}${meals.map(m=>'<p>'+h(m.name)+'</p>').join('')}</section>
<section>${title('Body','Measurements',"$('measure').open=!$('measure').open")}<strong>${latest?h(latest.kg||'—')+' kg · '+h(latest.fat||'—')+'% fat':'No entries yet'}</strong><p>${latest?h(latest.date):'Track weight and body fat'}</p><details id="measure"><summary>Log or review</summary><form onsubmit="event.preventDefault();ovBody(this)"><label>Date<input required type="date" name="date" value="${i.now}" max="${i.now}"></label><label>Weight (kg)<input type="number" step=".1" min="1" name="kg"></label><label>Body fat (%)<input type="number" min="0" max="100" step=".1" name="fat"></label><button>Save for date</button></form>${body.slice().reverse().map(x=>'<p>'+h(x.date)+' · '+h(x.kg||'—')+' kg · '+h(x.fat||'—')+'%</p>').join('')}</details></section>
</div><p>Workout logs and measurements stay in this browser. ${btn('Classic overview','ovClassic()','txt')}</p></div>`;
};
})();
