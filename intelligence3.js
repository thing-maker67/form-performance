/* FORM 3.0 Intelligence. Read-only derived views; no writes or invented samples. */
(() => {
'use strict';
const valid=(n)=>n!==null&&n!==undefined&&n!==''&&Number.isFinite(+n);
const positive=n=>valid(n)&&+n>0;
const sum=(xs,f)=>xs.reduce((a,b)=>a+f(b),0);
const format=(n,d=1)=>valid(n)?new Intl.NumberFormat('en-CA',{maximumFractionDigits:d}).format(+n):'—';
const date=(d)=>localDate(d);
const day=(value)=>new Date(value+'T12:00:00');
const shift=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x;};
const dates=(period,offset=0,reference=today())=>{
 const d=day(reference), y=d.getFullYear(),m=d.getMonth();
 let a,b;
 if(period==='Week'){a=shift(d,-(d.getDay()+6)%7+offset*7);b=shift(a,6);}
 if(period==='Month'){a=new Date(y,m+offset,1,12);b=new Date(y,m+offset+1,0,12);}
 if(period==='Quarter'){const q=Math.floor(m/3)*3+offset*3;a=new Date(y,q,1,12);b=new Date(y,q+3,0,12);}
 if(period==='Year'){a=new Date(y+offset,0,1,12);b=new Date(y+offset,12,0,12);}
 return [date(a),date(b)];
};
const normalize=s=>String(s||'').trim().toLowerCase().replace(/[–—]/g,'-');
const groups=[
 [/calf|pogo/,'Calves','Ankle extension'],
 [/squat|split squat|lunge|leg press/,'Quadriceps / glutes','Squat / lunge'],
 [/deadlift|hip thrust|good morning|kettlebell swing/,'Posterior chain','Hip hinge'],
 [/bench|push.?up|chest press/,'Chest / triceps','Horizontal push'],
 [/row(?!erg)/,'Back / biceps','Horizontal pull'],
 [/pull.?up|chin.?up|pulldown/,'Back / biceps','Vertical pull'],
 [/push press|overhead press|shoulder press/,'Shoulders / triceps','Vertical push'],
 [/pallof|plank|crunch|core|ab wheel/,'Core','Trunk stability'],
 [/carry/,'Grip / core','Carry'],
 [/curl/,'Biceps','Elbow flexion'],
 [/tricep/,'Triceps','Elbow extension']
];
const classify=n=>{const v=normalize(n);const row=groups.find(g=>g[0].test(v));return row?row.slice(1):['Unclassified','Unclassified'];};
const isWork=l=>l.kind==='Strength'&&l.done!==false&&!l.warmup&&!l.warmUp&&!['warmup','warm-up','warm up'].includes(normalize(l.setType||l.type))&&valid(l.weight)&&+l.weight>=0&&Number.isInteger(+l.reps)&&+l.reps>0&&Number.isInteger(+(l.sets??1))&&+(l.sets??1)>0;
const tonnage=l=>+l.weight*+l.reps*+(l.sets??1);
const e1rm=l=>+l.weight>0&&+l.reps<=12?(+l.reps===1?+l.weight:+l.weight*(1+(+l.reps)/30)):null;
const best=(xs,f)=>{const v=xs.map(f).filter(valid);return v.length?Math.max(...v):null;};
const running=x=>x&&positive(x.distance)&&positive(x.duration);
const timeLabel=m=>{if(!valid(m))return '—';const s=Math.round(m*60);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
const weightedPace=xs=>xs.length?sum(xs,x=>+x.duration)/sum(xs,x=>+x.distance):null;
const inside=(x,a,b)=>typeof x.date==='string'&&x.date>=a&&x.date<=b&&x.date<=today();
let period='Week',offset=0,mode='Running',lift='';
function panel(title,body,cls=''){return '<section class="i3-panel '+cls+'"><h2>'+title+'</h2>'+body+'</section>';}
const empty=t=>'<p class="i3-note">'+esc(t)+'</p>';
const metric=(label,n,sub='')=>'<div class="i3-kpi"><small>'+esc(label)+'</small><strong>'+esc(n)+'</strong><small>'+esc(sub)+'</small></div>';
function rows(arr){return arr.length?arr.map(([a,b])=>'<div class="i3-row"><span>'+esc(a)+'</span><span>'+esc(b)+'</span></div>').join(''):empty('No matching recorded data.');}
function plot(points,unit,scatter=false){
 const clean=points.filter(p=>valid(p.y)&&valid(p.x));if(!clean.length)return empty('No matching recorded data.');
 const minX=Math.min(...clean.map(p=>p.x)),maxX=Math.max(...clean.map(p=>p.x)),minY=Math.min(...clean.map(p=>p.y)),maxY=Math.max(...clean.map(p=>p.y));
 const px=x=>18+((maxX===minX)?.5:(x-minX)/(maxX-minX))*284,py=y=>94-((minY===maxY)?.5:(y-minY)/(maxY-minY))*76;
 const sorted=clean.slice().sort((a,b)=>a.x-b.x);
 return '<svg class="i3-chart" viewBox="0 0 320 122" role="img" aria-label="'+esc(unit+' recorded values')+'"><path class="i3-grid" d="M18 18H302 M18 56H302 M18 94H302"/>'+(!scatter&&sorted.length>1?'<path d="'+sorted.map((p,i)=>(i?' L':'M')+px(p.x)+' '+py(p.y)).join('')+'" stroke="currentColor" fill="none" stroke-width="1.7"/>':'')+clean.map(p=>'<circle cx="'+px(p.x)+'" cy="'+py(p.y)+'" r="3"><title>'+esc(p.label+' · '+format(p.y)+' '+unit)+'</title></circle>').join('')+'<text x="18" y="113">'+esc(scatter?format(minX)+' bpm':sorted[0].label)+'</text><text x="302" y="113" text-anchor="end">'+esc(scatter?format(maxX)+' bpm':sorted.at(-1).label)+'</text></svg><div class="i3-note">'+format(minY)+' – '+format(maxY)+' '+esc(unit)+'</div>';
}
function planned(a,b){let kms=0,count=0;for(let w=0;w<volumes.length;w++)for(const p of plan(w))if(p.date>=a&&p.date<=b&&p.date<=today()){kms+=positive(p.km)?+p.km:0;count++;}return {kms,count};}
function runningView(a,b){
 const all=runHistory().filter(running).filter(x=>x.date<=today());
 const runs=all.filter(x=>inside(x,a,b)).sort((x,y)=>x.date.localeCompare(y.date));
 const km=sum(runs,x=>+x.distance),t=sum(runs,x=>+x.duration);
 const withHR=runs.filter(x=>positive(x.hr)&&+x.hr<250);
 // Fixed comparison band to reduce HR-driven confounding. No adjustment for slope or terrain.
 const comparable=withHR.filter(x=>+x.hr>=140&&+x.hr<=150);
 const five=all.filter(x=>Math.abs(+x.distance-5)<0.015).sort((x,y)=>+x.duration-+y.duration)[0];
 const p=planned(a,b);
 const rvo=recs().filter(x=>inside(x,a,b)&&positive(x.vo2));
 const load=runs.filter(x=>valid(x.rpe)&&+x.rpe>=1&&+x.rpe<=10);
 const dpts=runs.map(x=>({x:Date.parse(x.date),y:+x.duration/+x.distance,label:x.date}));
 const mileageDates=[...new Set(runs.map(x=>period==='Year'?x.date.slice(0,7):x.date))].sort();
 const mileage=mileageDates.map(d=>({x:Date.parse(d.length===7?d+'-01':d),y:sum(runs.filter(x=>x.date.startsWith(d)),x=>+x.distance),label:d}));
 return '<div class="i3-kpis">'+metric('Recorded mileage',runs.length?format(km)+' km':'—',runs.length+' activities')+metric('Average pace',runs.length?timeLabel(t/km)+'/km':'—','Distance-weighted')+metric('Plan vs actual',p.count?format(km)+' / '+format(p.kms)+' km':'—','Plan through today')+metric('Fastest logged 5K',five?timeLabel(+five.duration):'—',five?five.date+' · goal 20:00':'Log a measured 5K')+'</div>'+
 panel('Sub-20 progress',five?'<div class="i3-row"><span>'+esc(timeLabel(+five.duration))+' recorded</span><strong>'+esc(+five.duration<20?'Goal achieved':(+five.duration===20?'Exactly 20:00':timeLabel(+five.duration-20)+' above target'))+'</strong></div>'+empty('Exact activity distance ≈5.00 km only; not a split estimate. Device timing may differ from official race results.'):empty('No measured 5 km activity available. Longer runs are not used to estimate 5K records.'))+
 panel('Mileage trend',plot(mileage,'km')+empty('Recorded mileage by '+(period==='Year'?'calendar month':'date')+'; missing dates not estimated.'))+
 panel('Pace progression',plot(dpts,'min/km')+empty('Lower minutes per kilometre indicates faster pace. Daily multiple runs remain separate samples.'))+
 panel('Pace vs heart rate',plot(withHR.map(x=>({x:+x.hr,y:+x.duration/+x.distance,label:x.date})),'min/km',true)+empty('Average HR versus whole-run average pace only; lower pace values indicate faster running.'))+
 panel('Aerobic efficiency',plot(comparable.map(x=>({x:Date.parse(x.date),y:(+x.distance*60/+x.duration)/+x.hr,label:x.date})),'km/h/bpm')+empty('Estimate using average HR 140–150 bpm; compare similar terrain and conditions. This is not a physiological threshold measurement.'))+
 panel('VO₂ max history',plot(rvo.map(x=>({x:Date.parse(x.date),y:+x.vo2,label:x.date})),'mL/kg/min')+empty('Only recorded recovery VO₂ max values; no model-generated estimates.'))+
 panel('Session load',load.length?'<p class="i3-number">'+format(sum(load,x=>+x.duration*+x.rpe))+' AU</p>'+empty(load.length+' / '+runs.length+' runs have RPE. Estimated session-RPE load = minutes × RPE; not Garmin training load.'):empty('No recorded RPE available. Garmin training load is not included in current run records.'))+
 panel('Heart rate zones & GPS',empty('Current synced activity summaries contain average HR, distance and duration only. Time-in-zone, GPS maps and Garmin training load require the original streams; no distribution or route is reconstructed.'));
}
function strengthView(a,b){
 const all=data.logs.filter(isWork).filter(x=>x.date<=today());
 const current=all.filter(x=>inside(x,a,b));
 const names=[...new Set(all.map(x=>x.name).filter(Boolean))].sort();
 if(lift&&!names.includes(lift))lift='';
 const chosen=current.filter(x=>!lift||x.name===lift);
 const history=all.filter(x=>!lift||x.name===lift);
 const prior=history.filter(x=>x.date<a);
 const selectedDates=[...new Set(chosen.map(x=>x.date))].sort();
 const grouped=(xs,idx)=>{const out={};for(const x of xs){const n=classify(x.name)[idx];out[n]=(out[n]||0)+ +(x.sets??1);}return Object.entries(out).sort((a,b)=>b[1]-a[1]);};
 const map=grouped(chosen,0), balance=grouped(chosen,1), max=Math.max(1,...map.map(x=>x[1]));
 let bars=map.map(([name,n])=>'<div class="i3-heat"><span>'+esc(name)+'</span><span class="i3-bar"><i style="width:'+n/max*100+'%"></i></span><b>'+n+'</b></div>').join('');
 const selectedMetrics=lift?metric('Estimated 1RM',best(chosen,e1rm)===null?'—':format(best(chosen,e1rm))+' lb','Epley, ≤12 reps')+metric('Prior best e1RM',best(prior,e1rm)===null?'—':format(best(prior,e1rm))+' lb','Before selected period'):'';
 return '<label>Exercise<select id="i3-exercise"><option value="">All exercises</option>'+names.map(n=>'<option value="'+esc(n)+'" '+(n===lift?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label><div class="i3-kpis">'+metric('External load volume',chosen.length?format(sum(chosen,tonnage))+' lb·reps':'—','Weight × reps × sets')+metric('Working sets',chosen.length?format(sum(chosen,x=>+(x.sets??1)),0):'—',selectedDates.length+' training dates')+selectedMetrics+'</div>'+
 panel('Volume trend',plot(selectedDates.map(d=>({x:Date.parse(d),y:sum(chosen.filter(x=>x.date===d),tonnage),label:d})),'lb·reps')+empty('Volume uses recorded load, not inferred bodyweight; known warm-up sets excluded.'))+
 panel('Estimated 1RM trend',lift?plot(selectedDates.map(d=>({x:Date.parse(d),y:best(chosen.filter(x=>x.date===d),e1rm),label:d})),'lb')+empty('Estimated using Epley formula for 2–12 reps; actual single-rep load otherwise. Not a measured maximum.'):empty('Select one exercise to compare like-for-like load progression.'))+
 panel('Progressive overload',rows(names.filter(n=>!lift||n===lift).map(n=>{const l=history.filter(x=>x.name===n), ds=[...new Set(l.map(x=>x.date))].sort();const a=ds.at(-2), b=ds.at(-1);if(!a)return [n,'One recorded date'];const pa=best(l.filter(x=>x.date===a),e1rm),pb=best(l.filter(x=>x.date===b),e1rm);return [n,pa!==null&&pb!==null?format(pa)+' → '+format(pb)+' lb estimated ('+(pb>=pa?'+':'')+format(pb-pa)+' lb)':'Comparable estimate unavailable'];}))+empty('Latest two recorded working-set dates for each exercise, not a recommendation to increase load.'))+
 panel('Working-set distribution',bars||empty('No logged working sets.'))+panel('Movement pattern balance',rows(balance.map(([k,v])=>[k,v+' sets']))+empty('Classification is based on exercise name and primary movement only. Unrecognized exercises remain Unclassified.'))+
 panel('Exercise history & records',rows(names.filter(n=>!lift||n===lift).map(n=>[n,'Heaviest logged: '+format(best(all.filter(x=>x.name===n),x=>+x.weight))+' lb']))+rows(selectedDates.slice(-20).reverse().map(d=>[d,chosen.filter(x=>x.date===d).map(x=>x.name+' '+x.weight+' lb × '+x.reps+' × '+(x.sets??1)).join(' · ')])));
}
function update(){
 const host=document.getElementById('i3-module');if(!host)return;
 const [a,b]=dates(period,offset);
 host.innerHTML='<div class="i3-head"><p class="eyebrow">ATHLETE INTELLIGENCE</p><h2>Training analysis</h2></div><div class="i3-tabs" role="group" aria-label="Analytics discipline">'+['Running','Strength'].map(n=>'<button class="secondary" data-i3-mode="'+n+'" aria-pressed="'+(mode===n)+'">'+n+'</button>').join('')+'</div><div class="i3-tabs" role="group" aria-label="Analytics period">'+['Week','Month','Quarter','Year'].map(n=>'<button class="secondary" data-i3-period="'+n+'" aria-pressed="'+(period===n)+'">'+n+'</button>').join('')+'</div><div class="i3-range"><button class="secondary" id="i3-prev" aria-label="Previous period">‹</button><small>'+esc(a+' — '+b)+'</small><button class="secondary" id="i3-next" aria-label="Next period" '+(offset===0?'disabled':'')+'>›</button></div>'+(mode==='Running'?runningView(a,b):strengthView(a,b));
 host.querySelectorAll('[data-i3-mode]').forEach(el=>el.onclick=()=>{mode=el.dataset.i3Mode;update();});
 host.querySelectorAll('[data-i3-period]').forEach(el=>el.onclick=()=>{period=el.dataset.i3Period;offset=0;update();});
 document.getElementById('i3-prev').onclick=()=>{offset--;update();};document.getElementById('i3-next').onclick=()=>{if(offset<0){offset++;update();}};
 const choice=document.getElementById('i3-exercise');if(choice)choice.onchange=()=>{lift=choice.value;update();};
}
const original=renderStats;
renderStats=function(){
 original();
 const host=document.createElement('section');host.id='i3-module';
 const p2=document.getElementById('p2-module');
 if(p2){p2.after(host); const sync=()=>{host.hidden=!!p2.querySelector('[id="p2-view1"][aria-pressed="true"]');};new MutationObserver(sync).observe(p2,{childList:true,subtree:true});sync();}
 else document.getElementById('screen').append(host);
 update();
};
window.FORM3Intelligence={dates,classify,e1rm,tonnage,isWork,weightedPace};
})();
