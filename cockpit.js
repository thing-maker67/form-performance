(()=>{
let selected='',mode='Plan',metric='sleep',offset=0;
const h=esc,short=d=>new Date(d+'T12:00:00').toLocaleDateString('en-CA',{month:'short',day:'numeric'}),shift=(d,n)=>{let x=new Date(d+'T12:00:00');x.setDate(x.getDate()+n);return localDate(x)},sum=(xs,f)=>xs.reduce((a,b)=>a+Number(f(b)||0),0),btn=(text,cmd,cls='')=>`<button class="${cls}" onclick="${cmd}">${text}</button>`,base=v2Today;
window.dash=(key,val)=>{if(key==='date')selected=val;if(key==='mode')mode=val;if(key==='offset'){offset=val;selected=''}if(key==='metric')metric=val;let main=document.querySelector('main'),top=main.scrollTop;render();main.scrollTop=top};
const choose=(key,val,label,active)=>btn(label,"dash('"+key+"',"+JSON.stringify(val).replaceAll('"',"'")+")",active?'chosen':'');
const oldGo=go;go=function(p){if(p==='Today'){offset=0;selected=''}oldGo(p)};
v2Today=function(){
base();const host=document.querySelector('.os'),grid=host.querySelector('.tiles'),i=formWeek(),now=i.now,block=formSeason3.schedule(formSeason3.load()),runs=runHistory().filter(x=>x.date<=now&&x.distance>0),first=shift(i.first,offset*7),days=Array.from({length:7},(_,j)=>shift(first,j)),rows=block.filter(x=>days.includes(x.date)),todayRows=rows.filter(x=>x.date===(selected||(!offset?now:first))),active=selected||(!offset?now:first),weekNum=Math.floor((Date.parse(first)-Date.parse(dateAt(0)))/604800000),weekStart=weekNum>=0&&weekNum<19?weekNum:0;
let series=Array.from({length:19},(_,j)=>{let date=dateAt(j*7),end=dateAt(j*7+6),km=sum(block.filter(d=>d.date>=date&&d.date<=end),d=>d.km),done=runs.filter(d=>d.date>=date&&d.date<=end);return {date,km,actual:done.length?sum(done,d=>d.distance):null}});
let cap=Math.max(1,...series.flatMap(d=>[d.km,d.actual])),total=sum(rows,d=>d.km),recorded=runs.filter(d=>days.includes(d.date)),strength=todayRows.find(d=>!d.id&&plannedStrength(d.i,d.w)),last=series[18],idx=Math.round((Date.parse(dateAt(0))-Date.parse(i.first))/604800000);
const group=(arr,key,current)=>'<div class="switch">'+arr.map(([v,l])=>choose(key,v,l,v===current)).join('')+'</div>';
const future=block.filter(x=>x.date>now&&(+x.km||plannedStrength(x.i,x.w))).sort((a,b)=>a.date.localeCompare(b.date))[0];
const race=grid.querySelector('.race');race.querySelector('.periods')?.remove();
race.insertAdjacentHTML('beforeend','<div class="flex-actions">'+btn('Season planner',"go('Plan')",'glass')+btn('Test progress',"go('Stats');$('p2-view2').click()",'glass')+'</div>');
grid.querySelector('.week').remove();grid.querySelector('.schedule').remove();
const intro=host.querySelector('.intro');intro.querySelector('h1').innerHTML='Training overview<span>.</span>';
intro.querySelector('.primary').outerHTML=btn(data.active?'Resume workout':'Start workout',data.active?"kind='Strength';go('Log')":strength&&active===now?'startActive('+strength.i+','+strength.w+')':"kind='Strength';go('Log')",'primary');
race.insertAdjacentHTML('afterend',`<section class="season"><div class="ot"><h2>Season volume</h2>${group([['Plan','Plan'],['Actual','Recorded']],'mode',mode)}</div>
<strong>${mode==='Plan'?fmt(total):recorded.length?fmt(sum(recorded,d=>d.distance)):'—'} <small>km · ${weekNum>=0&&weekNum<19?'Week '+(weekNum+1)+' of 19':short(first)}</small></strong>
<div class="plot">${series.map(({date,km,actual},j)=>{let n=mode==='Plan'?km:actual;return choose('offset',idx+j,'<i style="height:'+Math.max(1,(n||0)*100/cap)+'%"></i>',j===weekNum).replace('<button','<button aria-label="Week '+(j+1)+'" title="'+short(date)+' · '+(n==null?'No record':fmt(n)+' km')+'"')}).join('')}</div>
<div class="phases">${['Base','Build','Race prep','Taper'].map((n,j)=>'<div style="flex:'+ [8,6,3,2][j]+'">'+n+'</div>').join('')}</div>
<small>${short(dateAt(0))} – ${short(dateAt(132))} · ${mode==='Plan'?'Full plan incl. optional runs':series.some(d=>d.actual)?'Recorded runs':'No recorded runs in this block'}</small></section>
<section class="strip"><div class="ot"><h2>${short(first)} – ${short(days[6])}</h2><div class="switch">${choose('offset',offset-1,'Prev',false)}${choose('offset',0,'This week',!offset)}${choose('offset',offset+1,'Next',false)}</div></div>
<div class="seven">${days.map(d=>{let set=rows.filter(x=>x.date===d),k=sum(set,x=>x.km),am=(set[0]?.am||'Unscheduled')+(set.some(FlexWeek.optional)?' · optional':''),pm=set[0]?.pm||'',has=runs.some(x=>x.date===d)||data.logs.some(x=>x.date===d&&['Strength','Station'].includes(x.kind));return choose('date',d,'<small>'+['S','M','T','W','T','F','S'][new Date(d+'T12:00:00').getDay()]+' '+Number(d.slice(-2))+(has?' •':'')+'</small><b>'+(k?fmt(k)+'<em> km</em>':set.length?'Rest':'—')+'</b><span>'+h(am)+'</span>',active===d)}).join('')}</div>
<div class="session"><div><small>${active===now?'Today':short(active)}</small>${todayRows.map(d=>'<div><b>AM</b> '+h(d.am)+(FlexWeek.optional(d)?' (optional)':'')+' &nbsp; <b>PM</b> '+h(d.pm)+'</div>').join('')||' · No session scheduled'}${active===now&&future?'<p>Next · '+short(future.date)+' · '+h(+future.km?future.am+' · '+future.km+' km':future.pm)+'</p>':''}</div>${data.active?btn('Resume workout',"kind='Strength';go('Log')",'primary'):strength?btn((active===now?'Start ':'Train today · ')+h(plannedStrength(strength.i,strength.w).label),'startActive('+strength.i+','+strength.w+')','primary'):btn('Open plan',"go('Plan')",'glass')}</div>
${todayRows.some(x=>x.detail&&+x.km)?'<details><summary>Session details</summary>'+todayRows.map(x=>'<p>'+h(x.detail)+'</p>').join('')+'</details>':''}${FlexWeek.planner(rows)}</section>`);
let recovery=grid.querySelector('.recover'),records=recs(),hist=Array.from({length:14},(_,j)=>records.find(x=>x.date===shift(now,j-13))),pts=hist.map(d=>Number(d?.[metric])||null),ceiling=Math.max(...pts,metric==='sleep'?8:1),measure=x=>metric==='sleep'?sleepTime(x):x+(metric==='hrv'?' ms':' bpm');
recovery.querySelector('.readings').insertAdjacentHTML('afterend',group([['sleep','Sleep'],['hrv','HRV'],['resthr','Resting HR']],'metric',metric)+
(pts.some(Boolean)?'<div class="mini">'+pts.map((x,j)=>'<i title="'+short(shift(now,j-13))+' · '+(x?measure(x):'Missing')+'" style="height:'+(x?x*100/ceiling:1)+'%"></i>').join('')+(metric==='sleep'?'<b style="bottom:'+800/ceiling+'%">8h</b>':'')+'</div><small>14 days · '+pts.filter(Boolean).length+' readings</small>':'<p>No readings in the past 14 days</p>'));
recovery.insertAdjacentHTML('beforeend',FlexWeek.sleep());
const find=n=>[...grid.children].find(e=>e.querySelector('h2')?.textContent===n);
let strengthBox=find('Strength'),logged=i.logs.filter(x=>x.kind==='Strength'&&!x.warmup),prescribed=i.p.flatMap(d=>d.id?[]:plannedStrength(d.i,d.w)?.rows||[]).filter(x=>x.sets),map=new Map();
for(let x of logged.length?logged:prescribed){let key=FORM3Intelligence.classify(x.name)[0];map.set(key,(map.get(key)||0)+Number(x.sets||1))}
strengthBox.classList.add('split');strengthBox.querySelectorAll('p').forEach(p=>p.remove());strengthBox.querySelector('strong').textContent=sum([...map.values()],x=>x)+' '+(logged.length?'logged':'planned')+' sets';
strengthBox.querySelector('strong').insertAdjacentHTML('afterend','<small>This week · Primary muscles</small>'+[...map].sort((a,b)=>b[1]-a[1]).map(([n,v])=>'<div class="muscle">'+h(n)+'<div><i style="width:'+100*v/Math.max(...map.values())+'%"></i></div>'+v+'</div>').join(''));
find('HYROX').classList.add('lab');find('Fuel').classList.add('nutrition');
};
})();
