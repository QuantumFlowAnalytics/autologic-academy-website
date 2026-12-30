import * as E from './physics.mjs';
import {jobCard} from './job-card.mjs';
import {camera,diagram,component,icon,sheets,traceReplay} from './views.mjs';
const $=id=>document.getElementById(id);
const storeKey='bay17.case.v4';
const initial=()=>({
 s:E.baseline(),p:{kind:'V',red:'P',black:'N',wire:'rail'},tab:'bay',sheet:0,lead:'red',entries:[],choice:'',fixed:false,tests:[],recheck:false,hints:0,finished:false,scan:false,interview:false
});
let a=initial(),persist=true;
try{
 const old=JSON.parse(localStorage.getItem(storeKey));
 if(old&&old.s&&Array.isArray(old.entries))a=old;
}catch{persist=false}
function save(){
 try{localStorage.setItem(storeKey,JSON.stringify(a))}catch{persist=false}
}
let tid;
function toast(msg){
 clearTimeout(tid);$('toast').textContent=msg;$('toast').hidden=false;
 tid=setTimeout(()=>$('toast').hidden=true,3300);
}
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const mode=()=>a.fixed?'ok':E.actual;
const calc=()=>E.circuit(a.s,mode());
const read=()=>E.reading(a.s,a.p,mode());
const before=()=>a.entries.filter(x=>!x.after&&x.possible);
const status=()=>E.review(before());
const stateCopy=()=>structuredClone(a.s);
const loaded=()=>before().filter(x=>x.repeatable&&x.abnormal);
const names=['Left rear','Right rear','High stop','Left front','Right front','Plate'];
const tabs=[['bay','Bay'],['meter','Meter'],['isolate','Isolate'],['repair','Repair'],['log','Log']];
const navButton=([key,t])=>`<button data-action="tab" data-id="${key}" ${a.tab===key?'aria-current="page"':''}>${icon(key)}${t}${key==='log'&&a.entries.length?'<b>'+a.entries.length+'</b>':''}</button>`;
const row=(label,body)=>`<div class="labelrow"><span class="eyebrow">${label}</span>${body||''}</div>`;
const action=(label,k,id='',cls='',ico='',attrs='')=>`<button type="button" class="${cls}" data-action="${k}" data-id="${id}" ${attrs}>${ico?icon(ico):''}${label}</button>`;
const opts=(items,current)=>Object.entries(items).map(([v,t])=>`<option value="${v}" ${current===v?'selected':''}>${safe(t)}</option>`).join('');
const step=(ok,t)=>`<div class="step ${ok?'done':''}"><i class="checkmark">${ok?icon('check'):''}</i><span>${t}</span></div>`;
const badge=txt=>`<span class="tag">${txt}</span>`;
function control(k,label,yes,no){
 return `<button data-action="toggle" data-id="${k}" aria-pressed="${a.s[k]}" class="${k==='power'&&!a.s[k]?'isolated':''}">${icon(k)}<span><strong>${label}</strong><small>${a.s[k]?yes:no}</small></span></button>`;
}
function observeButton(){
 const already=hasItem(null);
 return action(already?'Scene saved':'Save observation','scene','','primary',already?'check':'plus');
}
function hasItem(p){
 const id=[a.s.power,E.loadKey(a.s),[...a.s.open].sort().join('.'),p?p.kind+E.pointName(p):'view',a.fixed].join('|');
 return a.entries.some(x=>x.id===id);
}
function readings(c){
 const levels=c.labels;
 const item=n=>`<span class="reading ${levels[n]==='Off'?'off':''}">${levels[n]}</span>`;
 return `<div class="casestatus" aria-label="Live visual checks"><span class="captext">Lamps</span><span class="captext">Left</span><span class="captext">Right</span><span>Rear cluster</span>${item(0)}${item(1)}<span>Front position</span>${item(3)}${item(4)}</div>
 <div class="labelrow small"><span>High stop &nbsp;<b class="mono">${levels[2]}</b></span><span>Plate &nbsp;<b class="mono">${levels[5]}</b></span></div>`;
}
function bay(c){
 return `<div class="cols case">${camera(c)}
  <section class="panel ticket">
   ${row('Job 17 &nbsp; / &nbsp; Lighting',badge('12 V · Petrol'))}
   <h1>After dark</h1>
   <blockquote>“A driver said I was riding the brakes. I’d taken my foot off the pedal. It’s happened twice on the late run.”</blockquote>
   <div class="actions">${action('History','history','','','doc')}${action('Scan van','scan','','','scan')}</div>
  </section>
  <section class="panel livepanel">
   <div class="labelrow"><h2>Live observations</h2><span class="small">${a.s.power?E.loads[E.loadKey(a.s)]:'Supply isolated'}</span></div>
   ${readings(c)}
   <p class="small">${a.fixed?'Recreate the original complaint and compare the lamp response.':status().seen?'Observation recorded. Use the meter or isolate a branch to test your explanation.':'Operate the sidelights and brake independently. Save what you see under the complaint conditions.'}</p>
   <div class="actions">${observeButton()}${action('Open meter','tab','meter','','meter')}</div>
  </section>
 </div>`;
}
function meterPanel(c){
 const r=E.reading(a.s,a.p,mode(),c),clamp=a.p.kind==='A',ohm=a.p.kind==='Ω';
 const prev=[...a.entries].reverse().find(x=>x.p&&x.p.kind===a.p.kind&&E.pointName(x.p)===E.pointName(a.p));
 const delta=prev&&Number.isFinite(r.n)&&prev.result!=='OL'?Number(E.numberOf(r).replace('−','-'))-parseFloat(prev.result.replace('−','-')):null;
 const note=r.block||(clamp?'Positive current follows the selected direction. A minus sign means reverse flow.':ohm?'Cold network estimate. Parallel paths count. OL means no conductive path.':'Red minus COM. All voltages are steady-state DC.');
 const lead=(key,name)=>`<div class="lead"><button class="${a.lead===key?'chosen':''}" data-action="lead" data-id="${key}" aria-pressed="${a.lead===key}"><i class="pip ${key}"></i>${name}</button><select aria-label="${name} test point" data-input="${key}">${opts(Object.fromEntries(Object.entries(E.pins).map(([k,v])=>[k,k+' · '+v])),a.p[key])}</select></div>`;
 return `<section class="panel meterbox">
  ${row('Digital meter',badge('Simulated'))}
  <div class="segments">${[['V','DC volts'],['Ω','Ohms'],['A','Clamp A']].map(([k,t])=>action(t,'kind',k,'','','aria-pressed="'+(a.p.kind===k)+'"')).join('')}</div>
  <div class="readout">
   <div class="measure"><span>${clamp?'DC CLAMP':E.pointName(a.p)}</span><span>${a.s.power?E.loads[E.loadKey(a.s)]:'Isolated'}</span></div>
   <output class="numeric" aria-live="polite">${E.numberOf(r)}<i>${r.u}</i></output>
   <div class="small ${r.block?'amber':''}">${note}</div>
  </div>
  ${clamp?`<div class="stack tight"><label for="wire">Clamped conductor</label><select id="wire" data-input="wire">${opts(E.clips,a.p.wire)}</select></div>`:`<div class="leads">${lead('red','Red')}${lead('black','COM')}</div>`}
  ${clamp?'':'<div class="pin-name">Red · '+E.pins[a.p.red]+'<br>COM · '+E.pins[a.p.black]+'</div>'}
  <div class="metertools">${clamp?'':action('Swap leads','swap')}${action(hasItem(a.p)?'Reading saved':'Save reading','measure','','primary',hasItem(a.p)?'check':'plus',r.block?'disabled':'')}</div>
  ${prev?`<div class="recent">Last saved &nbsp; ${prev.result} &nbsp;·&nbsp; ${E.fmtState(prev.s)}${delta!==null?'<p class="cyan">Change &nbsp; '+(delta>0?'+':'')+delta.toFixed(2).replace('-','−')+' '+r.u+'</p>':''}</div>`:''}
  ${a.fixed?`<p class="small">${a.recheck?'Electrical retest saved.':'Repeat one of the original abnormal live measurements. You can recall its setup from Repair.'}</p>`:''}
 </section>`;
}
function meter(c){
 const r=E.reading(a.s,a.p,mode(),c);
 return `<div class="cols meterlayout">
 <section class="panel drawpanel">
  <div class="labelrow"><h2>Wiring diagram</h2>${badge('Reference')}</div>
  <div class="segments">${sheets.map((v,i)=>action(v,'sheet',i,'','','aria-pressed="'+(i===a.sheet)+'"')).join('')}</div>
  <div class="labelrow"><span class="small">${a.p.kind==='A'?'Tap a point for DC volts':'Next point · '+(a.lead==='red'?'red probe':'COM probe')}</span><strong class="mono cyan">${E.val(r)}</strong></div>
  ${diagram(a.s,a.p,a.sheet,a.lead)}
  <p class="small">Matching letters connect across sheets. N is battery negative. The drawing shows intended wiring only.</p>
  <div class="actions">${action('Isolate a section','tab','isolate')}${action('Save reading','measure','','primary','',r.block?'disabled':'')}</div>
 </section>${meterPanel(c)}</div>`;
}
function isolation(c){
 return `<div class="cols">
 <section class="panel assembly">
  ${row('Isolation bench',badge(a.s.open.length+' open'))}
  <h1>Separate a branch</h1>
  <p>Tap a fuse or plug to disconnect it. Tap again to refit. The bench cuts power during each change and restores your settings.</p>
  <h3>Fuse panel</h3><div class="fuses">${E.ids.slice(0,3).map(k=>component(k,a.s.open.includes(k))).join('')}</div>
  <h3>Connectors</h3><div class="plugs">${E.ids.slice(3).map(k=>component(k,a.s.open.includes(k))).join('')}</div>
  <div class="actions">${action('Refit all','refit','','','',a.s.open.length?'':'disabled')}${action('Save observation','scene','','primary','plus')}</div>
 </section>
 <div class="stack isopreview">
  <section class="panel">
   ${row('Retained meter',badge(a.p.kind==='Ω'?'Ω':a.p.kind==='A'?'DC A':'DC V'))}
   <div class="labelrow"><span>${E.pointName(a.p)}</span><h2 class="mono cyan">${E.val(E.reading(a.s,a.p,mode(),c))}</h2></div>
   ${readings(c)}
   <div class="actions">${action('Change probes','tab','meter')}${action('Save reading','measure','','primary','',read().block?'disabled':'')}</div>
  </section>
  ${camera(c)}
 </div></div>`;
}
function gates(){
 const v=status();
 return `<div>
 ${step(v.seen,'Save a faulty lamp pattern in the bay with everything fitted.')}
 ${step(v.metered,'Save a live electrical reading that differs from the healthy circuit.')}
 ${step(v.isolated,'Repeat a faulty condition with one or more components disconnected. Save a restored response or an abnormal isolated resistance.')}
 ${step(v.one,'Narrow the evidence to one location.')}
 </div>`;
}
function job(){
 const v=status();
 return `<div class="cols">
 <section class="panel">
  ${row('Repair authorisation',badge(v.ready?'Evidence ready':'Investigating'))}
  <h1>Prove the fault</h1>
  <p>Each saved result is compared with seven possible faults and a healthy reference. Only the circuit evidence counts.</p>
  ${gates()}
  <div class="report"><strong>${v.remaining.length} ${v.remaining.length===1?'explanation still fits':'explanations still fit'}</strong><p class="small">${v.one?'Select the repair that your own tests support.':'Repeat the same test on opposite sides of a connection to separate the possibilities.'}</p></div>
  <div class="actions">${action('View log','tab','log','','log')}${action('Guidance','help','','','help')}</div>
 </section>
 <section class="panel">
  <h2>Work order</h2>
  <p>Choose a location based on the evidence you have collected.</p>
  <label class="stack tight"><strong>Repair location</strong><select id="choice" data-input="choice"><option value="">Select a location</option>${opts(Object.fromEntries(Object.entries(E.jobs).map(([k,v])=>[k,v[0]])),a.choice)}</select></label>
  ${a.choice?`<p class="report">${E.jobs[a.choice][1]}</p>`:''}
  ${action('Review repair','submit','','primary','repair',!a.choice||!v.ready?'disabled':'')}
  <p class="small">${v.ready?'Before authorising the job, check the evidence against your selected location.':'Complete the four evidence checks to enable the work order. No parts have been changed.'}</p>
 </section></div>`;
}
function verifyPage(c){
 const k=E.loadKey(a.s);
 const original=loaded()[0];
 return `<div class="cols">
  <section class="panel">
   ${row('Post-repair checks',badge(a.tests.length+' / 4'))}
   <h1>Verify the repair</h1>
   <p>Use the vehicle controls to set each combination. Run each check with all plugs and fuses fitted.</p>
   <div class="casekeys">${E.loads.map((label,i)=>`<div class="step ${a.tests.includes(i)?'done':''} ${i===k&&a.s.power?'active':''}"><i class="checkmark">${a.tests.includes(i)?icon('check'):''}</i><span>${label}</span></div>`).join('')}</div>
   ${action(a.tests.includes(k)&&a.s.power?'Recheck this state':'Test this state','verify','','primary','check')}
   <hr class="sep"><h3>Electrical retest</h3>
   <div class="report"><strong>${E.pointName(original.p)} · ${original.result} before repair</strong><p class="small">${E.fmtState(original.s)}</p></div>
   <p class="small">${a.recheck?'A matching retest has been saved and agrees with the healthy reference.':'Recall the original meter and switch settings, then save the new reading.'}</p>
   ${action('Recall meter setup','recall','','','meter')}
   ${action('Finish job','finish','','primary','',!readyToFinish()?'disabled':'')}
  </section>
  <div class="stack">${camera(c)}<section class="panel">${readings(c)}<p class="small">${E.fmtState(a.s)}</p></section></div>
 </div>`;
}
function finalView(){
 const old=before().find(x=>!x.p&&x.abnormal&&E.clean(x.s));
 const compare=a.entries.find(x=>x.after&&x.repeat);
 return `<div class="cols">
 <section class="panel">
  ${row('Job 17 · Verified',badge('4 / 4 complete'))}
  <h1>Two circuits had become one</h1>
  <p>The removable trailer socket insert had an unintended 0.08 Ω connection between stop pin 6 and left position pin 7. This resistance is the planted model value. The physical reason for the bridge has not been established.</p>
  <p>With sidelights on, current went from F8 along L, through X5 and X6, across the bridge and back into S. It powered all three stop lamps with the pedal released. Braking alone sent current the other way, lighting the left front position lamp and the number plate.</p>
  <div class="report"><strong>Repair verified</strong><p>Replacing the insert separated the two feeds. All four lighting combinations now agree with the reference.</p></div>
  <div class="actions">${action('Job card','print','','primary','doc')}${action('Restart','reset','','','reset')}</div>
 </section>
 <section class="panel">
  <h2>Your proof</h2>
  <div class="eyebrow">${E.loads[E.loadKey(old.s)]}</div>
  <p>Before &nbsp; ${sceneText(old.labels)}</p>
  <p>After &nbsp; ${sceneText(E.circuit(old.s,'ok').labels)}</p>
  <hr class="sep">
  <h3>${E.pointName(compare.p)}</h3><dl><dt>Before repair</dt><dd>${compare.was}</dd><dt>After repair</dt><dd>${compare.result}</dd></dl>
  ${traceReplay(a.s.power?E.loadKey(a.s):0,E.circuit({...a.s,open:[]}))}
  <h3>Why the fuse held</h3>
  <p>This was a link between two lamp feeds. The filaments limited the current. With just the sidelights on, F8 supplied ${E.circuit({...E.baseline(),side:true}).amps.F8.toFixed(2)} A at steady state in this model.</p>
  ${action('Review evidence','tab','log','','log')}
 </section></div>`;
}
function sceneText(values){
 return ['Rear L/R '+values[0]+'/'+values[1],'high stop '+values[2],'front L/R '+values[3]+'/'+values[4],'plate '+values[5]].join(' · ');
}
function entries(print=false){
 const rows=a.entries.map((x,i)=>{
  const what=x.title||(x.p?E.pointName(x.p):'Lamp observation');
  const value=x.p?x.result:x.title?x.result:sceneText(x.labels);
  return `<li><div class="labelrow"><h3>${i+1}. ${what}</h3>${x.p?'<output>'+value+'</output>':''}</div>
   ${!x.p?'<p>'+value+'</p>':''}<p>${x.after?'After repair · ':''}${E.fmtState(x.s)}</p>
   ${x.repeat?'<p class="cyan">Electrical retest matched the healthy reference.</p>':''}
   ${!print&&x.p?action('Recall test','recall',String(i),'link'):''}</li>`;
 });
 return rows.length?`<ol class="entries">${(print?rows:rows.reverse()).join('')}</ol>`:'<p>No results saved yet. Start with the customer complaint and record what the lights do.</p>';
}
function logView(){
 return `<div class="cols">
  <section class="panel">
   ${row('Evidence log',badge(a.entries.length+' saved'))}
   <h1>Job record</h1><p class="small">${persist?'Progress is stored in this browser.':'Storage unavailable. This session stays in memory only.'} Recalling a test restores its load, connections and probe positions.</p>
   ${entries()}
  </section>
  <section class="panel">
   <h2>${a.fixed?'Verification':'Evidence checks'}</h2>
   ${a.fixed?`<p>${a.tests.length} of 4 lighting combinations passed. Electrical retest ${a.recheck?'complete':'pending'}.</p>`:gates()}
   ${action(a.finished?'View result':a.fixed?'Verify repair':'Review work order','tab','repair','primary','repair')}
   ${action('Print job card','print','','','doc')}
  </section></div>`;
}
function render(){
 const priorCamera=document.querySelector('.camera');
 const c=calc(),focus=document.activeElement;
 const target=focus?.dataset?.action,key=focus?.dataset?.id,field=focus?.dataset?.input;
 $('nav').innerHTML=tabs.map(navButton).join('');
 $('controls').innerHTML=control('power','Supply','Connected','Isolated')+control('side','Sidelights','On','Off')+control('brake','Brake','Pressed','Released');
 const items=[];
 if(!a.s.power||a.s.open.length)items.push(`<div class="badgebar">${a.s.power?'':'Supply isolated. '}${a.s.open.length?'Open · '+a.s.open.join(', '):''}${action('Restore setup','restore','','link')}</div>`);
 if(a.fixed&&a.tab!=='repair')items.push(`<div class="badgebar">${a.finished?'Job verified':'Repair fitted · '+a.tests.length+'/4 states passed'}${action(a.finished?'View result':'Verify','tab','repair','link')}</div>`);
 $('notice').innerHTML=items.join('');
 $('page').innerHTML=({bay,meter,isolate:isolation,log:logView,repair:a.finished?finalView:a.fixed?verifyPage:job})[a.tab](c);
 const nextCamera=document.querySelector('.camera');
 if(priorCamera&&nextCamera){
  const old=priorCamera.querySelectorAll('.light');
  nextCamera.querySelectorAll('.light').forEach((lamp,i)=>old[i].setAttribute('opacity',lamp.getAttribute('opacity')));
  priorCamera.querySelector('.scene').setAttribute('aria-label',nextCamera.querySelector('.scene').getAttribute('aria-label'));
  priorCamera.querySelector('.camstats').innerHTML=nextCamera.querySelector('.camstats').innerHTML;
  nextCamera.replaceWith(priorCamera);
 }
 if(field)document.querySelector('[data-input="'+field+'"]')?.focus({preventScroll:true});
 else if(target&&focus&&!document.contains(focus)){
  const b=[...document.querySelectorAll('[data-action="'+target+'"]')].find(x=>x.dataset.id===key);
  b?.focus({preventScroll:true});
 }
 save();
}


function popup(title,body){
 $('dialogTitle').textContent=title;$('dialogBody').innerHTML=body;
 if(!$('dialog').open)$('dialog').showModal();
 $('dialog').scrollTop=0;
}
function close(){if($('dialog').open)$('dialog').close()}
function move(tab){
 a.tab=tab;close();render();window.scrollTo({top:0,behavior:'instant'});
}
function addOther(title,result){
 const id=title+E.fmtState(a.s)+a.fixed;
 if(!a.entries.some(x=>x.id===id))a.entries.push({id,title,result,s:stateCopy(),after:a.fixed});
 save();
}
function addResult(measure){
 const item=E.evidenceItem(a.s,measure?a.p:null,mode());
 if(!item){toast(read().block);return}
 if(a.entries.some(x=>x.id===item.id)){toast('This result is already in your log.');return}
 item.after=a.fixed;
 if(measure&&a.fixed){
  const was=loaded().find(x=>x.p.kind===a.p.kind&&E.pointName(x.p)===E.pointName(a.p)&&E.fmtState(x.s)===E.fmtState(a.s));
  if(was&&!item.abnormal){a.recheck=true;item.repeat=true;item.was=was.result}
 }
 a.entries.push(item);
 render();
 toast(item.repeat?'Electrical retest passed.':measure?'Reading saved · '+item.result:'Lamp observation saved.');
}
function history(){
 a.interview=true;
 addOther('Customer history','Late shifts, no trailer connected. Previous owner changed a rear bulb. A trailer lighting check was carried out last month.');
 render();
 popup('Customer interview',`<div class="eyebrow">Job 17 · Panel van · 2006</div>
 <blockquote>“I’ve only been told about it after dusk. The pedal comes straight back up. There’s nothing on the dash and I don’t have a trailer on.”</blockquote>
 <h3>Recent work</h3><p>A rear bulb was replaced by the previous owner. The van also had a trailer lighting check last month. No repair invoice is available.</p>
 <h3>Vehicle layout</h3><p>Conventional switched lighting, two twin-filament rear bulbs, a separate high stop and a directly wired seven-pin accessory socket. Ignition is on and the engine is stopped.</p>
 <p class="small">History saved. Reports of earlier work are leads to investigate.</p>${action('Back to bay','close','','primary')}`);
}
function scan(){
 if(!a.s.power){popup('Scan unavailable','<p>Supply isolated. Reconnect the supply to communicate with the engine controller.</p>'+action('Close','close'));return}
 a.scan=true;
 const input=a.s.brake?'Pressed':'Released';
 addOther('Engine scan','Online. Independent pedal input '+input.toLowerCase()+'. No stored DTCs. Lamp circuits unmonitored.');
 render();
 popup('Vehicle scan',`<div class="eyebrow">Simulated · Instant snapshot</div>
 <dl><dt>Engine controller</dt><dd>Online</dd><dt>Engine speed</dt><dd>0 rpm</dd><dt>Module supply</dt><dd>${calc().volts.P.toFixed(2)} V</dd><dt>Pedal input B</dt><dd>${input}</dd><dt>Stored DTCs</dt><dd>None</dd></dl>
 <p>Input B is an independent pedal sensor. It cannot confirm the electrical state of lamp contact S1. The van has no bulb monitoring and no lamp output data.</p>
 <p class="small">Snapshot saved to the job record.</p>${action('Close scan','close','','primary')}`);
}
const hints=[
 'Start with all components fitted. Compare brake only with sidelights only. Include the front lamps and high stop in your observations.',
 'Compare the requested function with the voltage at its feed using N as COM. Try both switch combinations. An independent pedal signal cannot prove the lamp switch is open.',
 'Follow any unexpected voltage into the other loads on the same bus. Check the return under load. Use the clamp to find both the magnitude and the direction of current.',
 'Keep the same demand during an isolation comparison. Record the changed response, then move the separation point farther down the same branch. For resistance, isolate the supply and separate the item from parallel loads.'
];
function help(){
 popup('Workshop guide',`<ol><li>Use <b>Bay</b> to interview the driver, scan the van and save a faulty lamp pattern.</li><li>Set the load in the top bar. In <b>Meter</b>, choose probes or tap diagram points. Save meaningful readings.</li><li>Use <b>Isolate</b> to separate a plug or fuse. Repeat the same test. Check your evidence in <b>Log</b>.</li><li>Choose a repair and verify all four switch states, then repeat a saved electrical test.</li></ol>
 <p class="small">The simulation starts with all lamps off. Controls latch until changed. Each measured quantity belongs to this fictional circuit.</p>
 <hr class="sep"><h3>Optional guidance · ${a.hints}/4</h3>
 ${hints.slice(0,a.hints).map((s,i)=>'<p><b>'+(i+1)+'. </b>'+s+'</p>').join('')}
 <div class="actions">${a.hints<4?action('Next hint','hint'):''}${action('Back to work','close','','primary')}</div>`);
}
function model(){
 popup('About this simulation',`<div class="eyebrow">Trace Method · Engineering notes</div>
 <p>A fictional UK panel van built around an evidence-led process and 34 years of automotive experience. All readings, customer statements, history and scan results are simulated. The vehicle photograph is an illustration.</p>
 <h3>What the model calculates</h3>
 <p>A 12.65 V source with 33 mΩ combined source and main-feed resistance drives a switched network. The solver balances current at each node. Wires, fuses, contacts and loaded earths have resistance. Disconnecting a plug changes the network.</p>
 <p>Stop and tail filaments use 21 W and 5 W reference loads at 12 V. The centre lamp uses 16 W. The current curve approximates a voltage exponent of 0.55 with finite cold resistance. Light output approximates an exponent of 3.5. Lens brightness is illustrative.</p>
 <h3>Limits</h3><p>Steady states only. No warm-up transient, inrush, fuse heating, battery depletion, meter loading or automatic fuse trips. Ω mode uses the cold small-signal equivalent. OL means open circuit. A floating voltage is flagged separately.</p>
 <p>Rear L/R indicate visible intensity, not the identity of the glowing filament. The reference diagrams omit unrelated wiring. X5 and X6 are fictional connector names. The accessory branch has no relay or trailer attached. The engine controller samples a separate brake contact.</p>
 <p>Recorded readings are compared with a healthy model and seven single-fault possibilities. Agreement bands of 0.10 V, 0.09 A and 0.05 Ω are training rules only. Real vehicles may have other faults or multiple faults.</p>
 <h3>Technical references</h3>
 <p><a target="_blank" rel="noreferrer" href="https://www.durite.co.uk/amfile/file/download/file/3583/product/3482/">Durite · 12N pin functions</a><br>
 <a target="_blank" rel="noreferrer" href="https://www.hella.com/salesapp/production/4200/1902_BR_Bulbs_2022_HELLA_DE.pdf">HELLA · Automotive lamp catalogue</a><br>
 <a target="_blank" rel="noreferrer" href="https://w140.com/tekwiki/images/7/75/Component_news_103.pdf#page=2">Tektronix · Incandescent lamp parameters</a></p>
 <p>Training only. No manufacturer specifications, real-vehicle repair instructions or roadworthiness assessment.</p>${action('Close','close','','primary')}`);
}
function includeJob(){
 const check=E.service(before(),a.choice);
 if(check==='blocked'){toast('Complete the evidence checks first.');return}
 if(check==='unsupported'){
  popup('Work order held',`<p>Your selected repair does not account for every recorded test. No part has been changed.</p><p>Compare the meter readings and the last point where disconnecting a branch altered the symptom.</p><div class="actions">${action('View log','tab','log')}${action('Reconsider','close','','primary')}</div>`);return;
 }
 popup('Confirm virtual repair',`<p>Your chosen location accounts for all the readings saved in this case.</p><div class="report">${E.jobs[a.choice][1]}</div>
 <p>The bench will isolate power, renew the component, refit every plug and fuse, and return both switches to off. Your evidence stays in the log.</p>
 <div class="actions">${action('Cancel','close')}${action('Fit repair','fit','','primary')}</div>`);
}
function readyToFinish(){return a.fixed&&a.recheck&&a.tests.length===4&&E.clean(a.s)}
function verify(){
 const result=E.verify(a.s,mode()),k=E.loadKey(a.s);
 if(result.ok&&!a.tests.includes(k)){
  a.tests.push(k);addOther('Verification · '+E.loads[k],sceneText(calc().labels));
 }
 render();toast(result.why);
}
function printJob(){
 $('paper').innerHTML=jobCard(a);
 popup('Job card', '<div class="printcopy">'+$('paper').innerHTML+'</div><div class="actions">'+action('Close card','close')+action('Print','sendprint','','primary','doc')+'</div>');
}
function confirmReset(){
 popup('Restart job 17?',`<p>This clears the simulated repair, test log and hints for this case on this device.</p><div class="actions">${action('Keep working','close')}${action('Restart case','clear','','primary')}</div>`);
}
function handle(k,id){
 clearTimeout(tid);$('toast').hidden=true;
 if(k==='tab')return move(id);
 if(k==='close')return close();
 if(k==='history')return history();
 if(k==='scan')return scan();
 if(k==='help')return help();
 if(k==='hint'){a.hints=Math.min(4,a.hints+1);save();return help()}
 if(k==='model')return model();
 if(k==='reset')return confirmReset();
 if(k==='clear'){$('paper').replaceChildren();$('dialogBody').replaceChildren();a=initial();return move('bay')}
 if(k==='print')return printJob();
 if(k==='sendprint'){close();window.print();return}
 if(k==='toggle'){a.s[id]=!a.s[id];$('live').textContent=E.fmtState(a.s)+'. '+sceneText(calc().labels)}
 if(k==='component'){
  if(a.s.open.includes(id)){a.s.open=a.s.open.filter(v=>v!==id);toast(id+' refitted.')}
  else {a.s.open.push(id);toast(id+(id[0]==='F'?' removed.':' disconnected.'))}
 }
 if(k==='restore'){a.s.power=true;a.s.open=[];toast('Supply, fuses and plugs restored.')}
 if(k==='refit'){a.s.open=[];toast('All fuses and connectors refitted.')}
 if(k==='kind')a.p.kind=id;
 if(k==='lead')a.lead=id;
 if(k==='sheet')a.sheet=Number(id);
 if(k==='swap')[a.p.red,a.p.black]=[a.p.black,a.p.red];
 if(k==='probe'){
  if(a.p.kind==='A'){a.p.kind='V';a.lead='red'}
  a.p[a.lead]=id;
  a.lead=a.lead==='red'?'black':'red';
  toast(E.pointName(a.p)+' · '+E.val(read()));
 }
 if(k==='scene'||k==='measure')return addResult(k==='measure');
 if(k==='submit')return includeJob();
 if(k==='fit'){
  if(E.service(before(),a.choice)!=='accepted'||a.fixed)return;
  a.fixed=true;a.s=E.baseline();a.tests=[];a.recheck=false;
  addOther('Repair fitted',E.jobs[a.choice][1]);return move('repair');
 }
 if(k==='recall'){
  const original=id===''?loaded()[0]:a.entries[Number(id)];
  if(original?.p){
   a.s=structuredClone(original.s);a.p=structuredClone(original.p);
   move('meter');toast('Test settings restored. Read the meter again.');
  }return;
 }
 if(k==='verify'&&a.fixed)return verify();
 if(k==='finish'&&readyToFinish()){a.finished=true;a.s=stateCopy();a.s.side=true;a.s.brake=false;return move('repair')}
 render();
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button[data-action]');if(!b||b.disabled)return;
 handle(b.dataset.action,b.dataset.id||'');
});
document.addEventListener('change',ev=>{
 const k=ev.target.dataset.input;
 clearTimeout(tid);$('toast').hidden=true;
 if(!k)return;
 if(k==='choice')a.choice=ev.target.value;
 else a.p[k]=ev.target.value;
 render();
});
$('help').innerHTML=icon('help');$('reset').innerHTML=icon('reset');$('dismiss').innerHTML=icon('close');
render();

