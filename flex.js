// Read-only weekly scenarios. Changes here never write a session or change a target.
window.FlexWeek=(()=>{
 const optional=r=>+r.km>0 && /Monday AM optional/i.test(r.detail||'') && !r.id && r.i===0 && r.am==='Easy recovery';
 const amount=rows=>rows.reduce((s,r)=>s+(+r.km||0),0);
 const summary=rows=>{
   const core=rows.filter(r=>!optional(r)),days=rs=>new Set(rs.filter(r=>+r.km>0).map(r=>r.date)).size;
   return {core:amount(core),full:amount(rows),days:days(core),allDays:days(rows)};
 };
 function planner(rows){
   const {core,full,days,allDays}=summary(rows);
   if(!full)return '';
   const n=x=>x+' run day'+(x===1?'':'s');
   return `<details class="flex-week"><summary>Compare mileage <span>${fmt(core)}${full>core?'–'+fmt(full):''} km</span></summary>
   <form onsubmit="return false" oninput="FlexWeek.calculate(this)" data-km="${core}">
    <div class="flex-line"><span>Core · ${n(days)}</span><b>${fmt(core)} km</b></div>
    ${full>core?'<label class="flex-line"><input type="checkbox" name="include" value="'+(full-core)+'"><span>Include optional run · '+n(allDays)+'</span><b>+'+fmt(full-core)+' km</b></label>':''}
    <label class="flex-line"><span>Try additional km</span><input name="extra" type="number" inputmode="decimal" min="0" step="0.1" placeholder="0"></label>
    <div class="flex-line"><span>Projected week</span><output aria-live="polite">${fmt(core)} km</output></div>
    <small>Preview only. Your plan, mileage target and recorded distance stay unchanged.</small>
   </form></details>`;
 }
 function calculate(form){
  const {include,extra}=form.elements;
  const distance=+form.dataset.km+(include?.checked?+include.value:0)+(Number(extra.value)||0);
  form.querySelector('output').textContent=extra.validity.valid?fmt(distance)+' km':'Check distance';
 }
 function sleep(){
   const clock=minutes=>{const m=(minutes+1440)%1440;return (Math.floor(m/60)%12||12)+':'+String(m%60).padStart(2,'0')+(m<720?' AM':' PM')};
   const table=n=>[390,420].map(w=>'<div class="flex-line"><span>Wake '+clock(w)+'</span><b>'+clock(w-n-30)+'</b></div>').join('');
   return `<details class="flex-week"><summary>Plan bedtime</summary><label>Sleep goal<select onchange="this.closest('details').querySelectorAll('[data-bed]').forEach(p=>p.hidden=p.dataset.bed!==this.value)"><option value="480">8h</option><option value="510">8h 30m</option><option value="540">9h</option></select></label><small>Lights out tonight · allows 30 min to fall asleep</small>${[480,510,540].map(n=>'<div data-bed="'+n+'" '+(n===480?'':'hidden')+'>'+table(n)+'</div>').join('')}</details>`;
 }
 return {optional,summary,planner,calculate,sleep};
})();

// Five-kilometre test times do not add distance to the activity log.
window.FormTests=(()=>{
 const clock=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
 const delta=(now,was)=>now===was?'Same time':clock(Math.abs(now-was))+(now<was?' faster':' slower');
 const tests=()=>Array.isArray(data.tests5k)?data.tests5k:[];
 const history=surface=>tests().filter(x=>x.surface===surface&&x.date<=today()&&+x.seconds>0).sort((a,b)=>a.date.localeCompare(b.date));
 function comparison(surface){
   const rows=history(surface),last=rows.at(-1),prev=rows.at(-2);
   if(!last)return '';
   return `<section class="p2-instrument"><h2>${surface} · 5 km</h2>
   <div class="p2-kpi">${clock(last.seconds)} <small>${prev?delta(last.seconds,prev.seconds)+' vs previous':'Baseline'}</small></div>
   <p>Best ${clock(Math.min(...rows.map(r=>r.seconds)))} · ${last.seconds<1200?'Sub-20 achieved':clock(last.seconds-1199)+' to 19:59'}</p>
   <details><summary>${rows.length} recorded · latest ${esc(last.date)}</summary>${rows.slice().reverse().map(x=>'<div class="flex-line"><span>'+esc(x.date)+'</span><b>'+clock(x.seconds)+'</b><button class="secondary" type="button" data-remove-test="'+tests().indexOf(x)+'">Remove</button></div>').join('')}</details></section>`;
 }
 function station(rows,label){
   const results=stationNames.map((name,i)=>{
     const series=rows.filter(x=>Number(x.times[i])>0),latest=series.at(-1),prev=series.at(-2);
     return latest?'<div class="flex-line"><span>'+esc(name)+'<br><small>'+esc(latest.date)+'</small></span><b>'+clock(+latest.times[i])+'</b><small>'+(prev?delta(+latest.times[i],+prev.times[i]):'Baseline')+'</small></div>':'';
   }).join('');
   return '<section class="p2-instrument"><h2>Station retests</h2><p>'+esc(label)+'</p>'+(results?'<small>Latest time vs previous test with the same setup</small>'+results:'<p>Record a station time to establish a baseline.</p>')+'<button class="secondary full" type="button" id="test-stations">Set up or log stations</button></section>';
 }
 function panel(rows,label){
   const actual=comparison('Outdoor')+comparison('Treadmill');
   const runs=runHistory().filter(r=>r.date<=today()&&Math.abs(+r.distance-5)<=0.05&&r.duration>0).sort((a,b)=>b.date.localeCompare(a.date));
   return `<section class="p2-instrument"><h2>5K tests</h2><small>Goal · under 20:00</small>
   ${actual||'<p>Save your first timed 5K. Outdoor and treadmill results are tracked separately.</p>'}
   <details ${actual?'':'open'}><summary>Log 5K test</summary>
   <form id="save-test">
   ${runs.length?'<label>Prefill from a run<select name="source" onchange="if(this.value){const [d,t]=this.value.split(\'|\');this.form.elements.date.value=d;this.form.elements.result.value=t}"><option value="">Manual entry</option>'+runs.map(r=>'<option value="'+esc(r.date)+'|'+clock(Math.round(r.duration*60))+'">'+esc(r.date)+' · '+fmt(r.distance)+' km · '+clock(Math.round(r.duration*60))+'</option>').join('')+'</select></label><small>Confirm the exact 5K time before saving.</small>':''}
   <div class="p2-fields"><label>Test date<input type="date" required name="date" value="${today()}" max="${today()}"></label><label>Conditions<select name="surface" required><option value="">Choose</option><option>Outdoor</option><option>Treadmill</option></select></label></div>
   <label>Finish time (mm:ss)<input required name="result" placeholder="mm:ss" maxlength="6" pattern="[0-9]{1,3}:[0-5][0-9]"></label>
   <small>Only the result is saved here. Weekly mileage stays the same.</small><button class="full">Save test</button></form></details></section>${station(rows,label)}`;
 }
 function commit(next){
   const old=data.tests5k;data.tests5k=next;
   if(save())return true;
   data.tests5k=old;return false;
 }
 function bind(refresh,open){
   const form=$('save-test');if(!form)return;
   $('test-stations').onclick=open;
   form.onsubmit=e=>{
     e.preventDefault();const {date,result,surface}=Object.fromEntries(new FormData(form)),[m,s]=result.split(':').map(Number),seconds=m*60+s;
     if(!Number.isInteger(seconds)||seconds<=0||s>59||date>today()||!['Outdoor','Treadmill'].includes(surface))return alert('Check the date, conditions and finish time.');
     if(history(surface).some(x=>x.date===date&&x.seconds===seconds))return alert('This test is already saved.');
     if(commit([...tests(),{date,surface,seconds}]))refresh('5K test saved.');
   };
   document.querySelectorAll('[data-remove-test]').forEach(b=>b.onclick=()=>{
     if(confirm('Remove this test result? The original activity will stay in your log.')&&commit(tests().filter((_,i)=>i!==Number(b.dataset.removeTest))))refresh('Test removed.');
   });
 }
 return {panel,bind,comparison,station};
})();
