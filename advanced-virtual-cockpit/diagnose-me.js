/* Trace Method Advanced Cockpit — evidence workbench v0.3 review candidate.
   Existing case data is simulated, pre-authored training material, not OEM evidence. */
(() => {
'use strict';
const cases=window.DIAGNOSE_ME_SCENARIOS, root=document.getElementById('diagnoseMe'), grid=document.getElementById('dm-live-telemetry-grid');
if(!root||!cases?.length)return;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(label,action,disabled=false)=>'<button type="button" class="dm-button dm-button-primary" data-action="'+esc(action)+'" '+(disabled?'disabled':'')+'>'+esc(label)+'</button>';
const list=items=>'<ul class="dm-list">'+items.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';
const readings=items=>'<div class="dm-telemetry-grid">'+items.map(x=>'<div class="dm-condition"><span>'+esc(x.label)+'</span><strong>'+esc(x.value)+(x.unit?' '+esc(x.unit):'')+'</strong></div>').join('')+'</div>';
const initial=()=>({id:null,scanned:false,captured:false,tests:[],diagnosis:'',evidence:[],note:'',proved:false,repairChoice:'',repaired:false,verified:false,attempts:0,message:''});
let s=initial();
const current=()=>cases.find(c=>c.id===s.id);
const correctId=c=>c.id==='p0300-misfire'?'unmetered-air':'post-maf-leak';
const details=(title,content)=>'<details class="dm-glossary"><summary>'+esc(title)+'</summary>'+content+'</details>';
const testCard=t=>'<article class="dm-test-result"><h4>'+esc(t.title)+'</h4>'+readings(t.result.readings)+'</article>';
const stage=()=>!s.id?0:!s.captured?1:!s.proved?2:3;
function render(){
 const c=current();let body='';
 if(!c){
 body='<h3>Choose a workshop case</h3><p>Investigate independently. Read codes, capture measurements, choose your own test order, record evidence, prove a diagnosis and verify the repair.</p><div class="dm-scenario-list">'+cases.map((x,i)=>btn('Case '+(i+1)+' · '+(i===0?'Rough idle / hesitation':'Engine warning / running concern'),'case:'+x.id)).join('')+'</div><p class="dm-case-note">Two authored cases are available in this review build. The separate instrument laboratory is an illustrative sandbox, not the case data source.</p>';
 }else{
 body='<p class="dm-kicker">WORKSHOP CASE · SIMULATED</p><h3>Customer complaint</h3><p>'+esc(c.customerComplaint)+'</p><p class="dm-profile">'+esc(c.vehicle.profile)+'</p>';
 body+=btn(s.scanned?'DTCs recorded':'Read and record fault codes','scan',s.scanned);
 if(s.scanned){body+='<div class="dm-dtc-list">'+c.dtcs.map(x=>'<div class="dm-dtc-row"><strong>'+esc(x.code)+'</strong><span>'+esc(x.description)+'</span><em>'+esc(x.status)+'</em></div>').join('')+'</div>'+btn(s.captured?'Measurement capture recorded':'Capture operating conditions and measurements','capture',s.captured);}
 if(s.captured){
 body+=details('Recorded operating conditions',readings(c.operatingConditions))+details('Recorded scan data',readings(c.telemetry));
 body+='<h3>Test equipment / investigation</h3><p>Choose the tests yourself. Results are only available for the authored tests in this case.</p>';
 // Neutral order: rotate by case; no revealed correct answer or next-test prescription.
 const choices=[...c.testSequence].reverse();
 for(const t of choices){body+=details(t.title,'<p>'+esc(t.equipment)+'</p>'+list(t.procedure)+btn(s.tests.includes(t.id)?'Result recorded':'Perform simulated test','test:'+t.id,s.tests.includes(t.id)||s.proved));}
 body+='<h3>Evidence log ('+s.tests.length+'/'+c.testSequence.length+')</h3>'+s.tests.map(id=>testCard(c.testSequence.find(t=>t.id===id))).join('');
 if(!s.proved){
 body+='<h3>Submit your diagnosis</h3><label for="dm-diagnosis">Your hypothesis</label><select id="dm-diagnosis" class="dm-case-input"><option value="">Choose a hypothesis</option>'+[...c.hypotheses].sort((a,b)=>a.title.localeCompare(b.title)).map(h=>'<option value="'+esc(h.id)+'" '+(s.diagnosis===h.id?'selected':'')+'>'+esc(h.title)+'</option>').join('')+'</select><p>Select the recorded tests supporting your conclusion:</p>'+s.tests.map(id=>'<label class="dm-evidence-check"><input type="checkbox" data-proof="'+esc(id)+'" '+(s.evidence.includes(id)?'checked':'')+'>'+esc(c.testSequence.find(t=>t.id===id).title)+'</label>').join('')+'<label for="dm-reason">Explain the fault in your own words (not automatically graded)</label><textarea id="dm-reason" rows="3" class="dm-case-input">'+esc(s.note)+'</textarea>'+btn('Submit evidence and diagnosis','prove');
 }else{
 body+='<div class="dm-feedback positive"><strong>Evidence and hypothesis accepted</strong><p>Now simulate the repair and verify the outcome. Your diagnosis is not yet signed off.</p></div>'+(!s.repaired?'<label for="dm-repair">Choose your repair</label><select id="dm-repair" class="dm-case-input"><option value="">Select an action</option><option value="duct">Replace the split intake duct coupling</option><option value="gasket">Renew the manifold gasket at runners 2–3</option><option value="sensor">Replace the upstream oxygen sensor</option><option value="ignition">Replace the ignition coils</option></select>':'')+btn(s.repaired?'Repair simulated':'Simulate chosen repair','repair',s.repaired);
 if(s.repaired){body+='<p>'+esc(c.repair.action)+'</p>'+btn(s.verified?'Verification recorded':'Run post-repair verification','verify',s.verified);}
 if(s.verified){body+='<div class="dm-conclusion"><strong>VERIFIED IN THIS SIMULATED CASE</strong><h4>'+esc(c.conclusion.title)+'</h4><p>'+esc(c.conclusion.explanation)+'</p>'+readings(c.repair.postRepair)+'</div>'+details('Engineering explanation and limitations','<p>'+esc(c.conclusion.limitations)+'</p>'+list(c.repair.verification)+list(c.learningObjectives))+'<p>Incorrect submissions: '+s.attempts+' · reasoning note recorded, not automatically assessed.</p>';}
 }
 }
 if(s.message)body+='<p class="dm-feedback needs-review" role="status">'+esc(s.message)+'</p>';
 body+=btn('Return to case selection','reset');
 }
 root.innerHTML='<div class="dm-panel-header"><div><span class="dm-brand-kicker">TRACE METHOD · PROFESSIONAL WORKBENCH</span><h2>Diagnose Me!</h2><p>Trace the evidence, not the answer.</p></div><span class="dm-stage-badge">Stage '+(stage()+1)+'/4</span></div><div class="dm-stage-content">'+body+'</div><p class="dm-simulation-note">SIMULATED TRAINING DATA · NOT CONNECTED TO A VEHICLE</p>';
 if(grid)grid.innerHTML=c&&s.captured?readings(c.telemetry.slice(0,6)):'<p class="dm-live-empty">Capture scan data in the workbench to view case measurements. Instrument laboratory values are independent.</p>';
 document.querySelectorAll('[data-journey-stage]').forEach(x=>{const n=+x.dataset.journeyStage;x.dataset.state=n<stage()?'complete':n===stage()?'current':'upcoming'});
}
root.addEventListener('change',e=>{if(e.target.id==='dm-repair')s.repairChoice=e.target.value;if(e.target.id==='dm-diagnosis')s.diagnosis=e.target.value;if(e.target.dataset.proof){const id=e.target.dataset.proof;s.evidence=e.target.checked?[...new Set([...s.evidence,id])]:s.evidence.filter(x=>x!==id);}});
root.addEventListener('input',e=>{if(e.target.id==='dm-reason')s.note=e.target.value;});
root.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]');if(!b||b.disabled)return;
 const a=b.dataset.action,c=current();s.message='';
 if(a.startsWith('case:')){const id=a.slice(5);if(!cases.some(x=>x.id===id))return;s=initial();s.id=id;}
 else if(a==='reset')s=initial();
 else if(c){
 if(a==='scan')s.scanned=true;
 if(a==='capture'&&s.scanned)s.captured=true;
 if(a.startsWith('test:')&&s.captured&&!s.proved){const id=a.slice(5);if(c.testSequence.some(t=>t.id===id)&&!s.tests.includes(id))s.tests.push(id);}
 if(a==='prove'&&s.captured&&!s.proved){
 if(s.tests.length!==c.testSequence.length||!c.testSequence.every(t=>s.evidence.includes(t.id))){s.message='Insufficient recorded evidence. Perform and cite both available discriminating tests before concluding.';s.attempts++;}
 else if(s.diagnosis!==correctId(c)){s.message='The selected hypothesis is not supported by the complete evidence in this case. Reconsider the measured results.';s.attempts++;}
 else s.proved=true;
 }
 if(a==='repair'&&s.proved){if(s.repairChoice===(c.id==='p0300-misfire'?'gasket':'duct'))s.repaired=true;else{s.message='That repair is not supported by the recorded leak location. Recheck your test evidence.';s.attempts++;}}
 if(a==='verify'&&s.repaired)s.verified=true;
 }
 render();
});
document.getElementById('dm-try-another')?.addEventListener('click',()=>{s=initial();render();root.scrollIntoView({block:'start'});});
window.TraceMethodDiagnoseMe=Object.freeze({reset(){s=initial();render()},getState(){return JSON.parse(JSON.stringify(s))}});
render();
})();
