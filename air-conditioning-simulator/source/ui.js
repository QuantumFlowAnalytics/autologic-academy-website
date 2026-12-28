
(() => {
"use strict";
const KB=JSON.parse(document.getElementById("kb").textContent), cases=KB.validated_scenarios, tps=KB.diagnostic_test_points, archs=KB.system_architectures;
const $=id=>document.getElementById(id), esc=v=>String(v).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
let c=cases[0],arch=c.review_fixture.defaultArch,role="owner",tp="TP-01",measurements={},stage=0,checked=new Set(),submitted=null,verified=false;
const names=["Consultation","Architecture","Inspection","Thermal baseline","Refrigeration","Electrical / control","Distribution / reheat","Conclusion"];
const notes=["Record the reported change and service intervention before attributing the cause.","Classify the drive, compressor and metering architecture. An incompatible selection blocks the verdict.","Record safe visual observations; inspect symptoms and system context.","Capture temperature and airflow data appropriate to this case.","Inspect distinct high-side and low-side observations. Owner access never enables refrigerant recovery.","Inspect simulated operating command and relevant controller signals.","Compare zone temperatures, evaporation and distribution behaviour.","Submit only after evidence gates and diagnostic stages are complete."];
const claims=cases.map(x=>x.review_fixture.claim).sort();
const fmt=v=>typeof v==="number"?String(Number(v.toFixed(2))):String(v);
const accessible=m=>role==="technician"||m.access!=="technician";
function selectedMeasurements(){return c.review_fixture.measurements.filter(m=>m.tp===tp)}
function invalidate(){submitted=null;verified=false;}
function fresh(next){c=next;arch=c.review_fixture.defaultArch;tp="TP-01";measurements={};stage=0;checked.clear();invalidate();$("architecture").value=arch;$("claim").value="";render()}
$("scenario").innerHTML=cases.map((x,i)=>'<option value="'+i+'">'+esc(x.review_fixture.brief)+'</option>').join("");
$("architecture").innerHTML=archs.map(a=>'<option value="'+a.arch_id+'">'+esc(a.arch_id.replaceAll("_"," ")+" · "+a.name.split(" — ")[0])+'</option>').join("");
$("claim").innerHTML='<option value="">Choose a hypothesis</option>'+claims.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join("");
$("scenario").onchange=()=>fresh(cases[Number($("scenario").value)]);
$("architecture").onchange=()=>{arch=$("architecture").value;invalidate();checked.delete(1);render()};
$("role").onchange=()=>{role=$("role").value;for(const m of c.review_fixture.measurements)if(!accessible(m))delete measurements[m.key];invalidate();render()};
$("reset").onclick=()=>fresh(c);
function probe(id){tp=id;render()}
function diagram(){
 const bev=arch==="BEV_HV";
 const box=(x,y,w,h,lines,id)=>'<g role="button" tabindex="0" aria-label="'+id+' measurement" data-probe="'+id+'"><rect class="node" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="12"/><circle cx="'+(x+15)+'" cy="'+(y+15)+'" r="10" fill="#55e3ed"/><text class="tpnum" x="'+(x+15)+'" y="'+(y+19)+'" text-anchor="middle">'+id.slice(-2)+'</text>'+lines.map((l,i)=>'<text x="'+(x+w/2)+'" y="'+(y+35+i*17)+'" class="'+(i?"svgs":"svgtext")+'" text-anchor="middle">'+esc(l)+'</text>').join("")+'</g>';
 return '<svg viewBox="0 0 620 350" role="img" aria-label="Refrigerant flow schematic with selectable test points"><path class="hot" d="M145 100 V72 H295 M445 72 H515 V156"/><path class="cold" d="M515 225 V273 H370 M219 273 H145 V170"/><path class="signal" d="M320 162 L145 135 M320 162 L365 95 M320 162 L515 190"/>'+box(42,97,206,79,[bev?"HV scroll compressor":arch==="ICE_CLUTCH"?"Clutch compressor":"Variable compressor",bev?"Inverter RPM / ECU":"Control & drive"],"TP-01")+box(292,30,158,80,["Condenser","Heat rejection / fan"],"TP-02")+box(454,114,120,76,["Discharge","High-side PID"],"TP-03")+box(454,190,120,66,["Metering","TXV / EXV"],"TP-04")+box(220,232,153,76,["Evaporator","Cabin thermal output"],"TP-04")+box(42,232,160,76,["Suction / mass","Technician evidence"],"TP-05")+'<rect class="node" x="274" y="129" width="120" height="49" rx="8"/><text class="svgtext" x="334" y="150" text-anchor="middle">HVAC ECU</text><text class="svgs" x="334" y="165" text-anchor="middle">Control signals</text>'+(bev?'<path class="cold" d="M515 256 V321 H394"/><rect class="node" x="318" y="302" width="168" height="37" rx="7"/><text class="svgs" x="402" y="317" text-anchor="middle">Cabin SOV / battery chiller</text><text class="svgs" x="402" y="330" text-anchor="middle">Thermal priority loop</text>':'')+'<text class="svgs" x="20" y="24">HOT / HIGH</text><text class="svgs" x="20" y="38">COOL / LOW  ·  signal dashed</text></svg>';
}
function render(){
 const f=c.review_fixture,r=ACCD.evaluate(c,arch,measurements,role), compatible=c.compatible_architectures.includes(arch);
 $("archName").textContent=archs.find(x=>x.arch_id===arch).name;
 $("history").textContent=f.history;
 $("diagram").innerHTML=diagram();
 $("diagram").querySelectorAll("[data-probe]").forEach(x=>{x.onclick=()=>probe(x.dataset.probe);x.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();probe(x.dataset.probe)}}});
 $("stages").innerHTML=names.map((x,i)=>'<button data-stage="'+i+'" class="stage '+(i===stage?'current ':'')+(checked.has(i)?'done':'')+'" aria-current="'+(i===stage?"step":"false")+'"><strong>'+String(i+1).padStart(2,"0")+'</strong>'+esc(x)+(checked.has(i)?" ✓":"")+'</button>').join("");
 $("stages").querySelectorAll("button").forEach(x=>x.onclick=()=>{stage=Number(x.dataset.stage);render()});
 $("stageNote").innerHTML='<p>'+esc(notes[stage])+'</p>'+(stage===7?'<div class="eyebrow">Stage 8 is satisfied only by a supported submission.</div>':'<label><input id="stageDone" type="checkbox" '+(checked.has(stage)?"checked":"")+(stage===1&&!compatible?" disabled":"")+'/> Record this stage reviewed</label>');
 const stageDone=$("stageDone");if(stageDone)stageDone.onchange=()=>{if(stageDone.checked)checked.add(stage);else checked.delete(stage);invalidate();render()};
 const readout=(keys,id)=>{const key=keys.find(k=>k in measurements&&accessible(f.measurements.find(m=>m.key===k)));$(id).textContent=key?fmt(measurements[key]):"—"};
 readout(["high_side_bar","high_side_idle_bar"],"high");readout(["low_side_bar","low_side_idle_bar"],"low");readout(["recovered_mass_g"],"mass");
 $("tpList").innerHTML=tps.map(t=>{
 const ms=f.measurements.filter(m=>m.tp===t.tp_id), needed=f.mandatory.includes(t.tp_id);
 const done=ms.length&&ms.every(m=>m.key in measurements);
 return '<button class="tp-btn '+(tp===t.tp_id?"active":"")+'" data-test="'+t.tp_id+'"><span>'+t.tp_id+' · '+esc(t.name)+'</span><small>'+(!ms.length?"Not in this case":needed?"Mandatory":f.supplementary.includes(t.tp_id)?"Supplementary":"Optional")+(done?" · captured":"")+(ms.length&&!ms.some(accessible)?" · locked":"")+'</small></button>';
 }).join("");
 $("tpList").querySelectorAll("button").forEach(x=>x.onclick=()=>probe(x.dataset.test));
 const meta=tps.find(x=>x.tp_id===tp), ms=selectedMeasurements();
 $("probeMeta").innerHTML='<span class="tag">'+tp+'</span><span class="tag '+(f.mandatory.includes(tp)?"mandatory":"")+'">'+(f.mandatory.includes(tp)?"Mandatory":f.supplementary.includes(tp)?"Supplementary":"Optional / unavailable")+'</span>';
 $("probeDescription").textContent=tp==="TP-03"?"Simulated high-side transducer scan record only; no manifold connection.":tp==="TP-05"?"Qualified technician simulation: separate suction, recovered charge mass and specification; no real-world intervention.":meta.name+" · simulated observations and applicable control signals.";
 $("capture").disabled=!ms.some(accessible)||!compatible;
 $("clearProbe").disabled=!ms.some(m=>m.key in measurements);
 $("restoreProbe").disabled=role!=="technician"||!ms.some(m=>m.key in measurements)||!compatible;
 $("measurements").innerHTML=ms.length?ms.map(m=>{
 const cap=m.key in measurements&&accessible(m), v=cap?measurements[m.key]:"",locked=!accessible(m);
 let field=locked?'<div class="notice">Technician access required.</div>':!cap?'<div class="value">—</div>':role==="owner"?'<div class="value">'+esc(fmt(v))+' '+esc(m.unit)+'</div>':m.mode==="choice"?'<select id="measure-'+m.key+'" data-key="'+m.key+'">'+m.options.map(o=>'<option '+(o===v?"selected":"")+'>'+esc(o)+'</option>').join("")+'</select>':'<input id="measure-'+m.key+'" data-key="'+m.key+'" type="number" step="any" min="'+m.min+'" max="'+m.max+'" value="'+esc(v)+'" aria-label="'+esc(m.label)+'"><span class="label">'+esc(m.unit)+' · editable</span>';
 return '<div class="field '+(locked?"locked":"")+'"><label for="measure-'+m.key+'">'+esc(m.label)+'</label>'+field+'</div>';
 }).join(""):'<div class="empty">No authored readings at this probe for this case.</div>';
 $("measurements").querySelectorAll("[data-key]").forEach(el=>el.onchange=()=>{const m=f.measurements.find(x=>x.key===el.dataset.key);if(role!=="technician"||!accessible(m)||!(m.key in measurements))return;if(el.value===""){delete measurements[m.key]}else if(m.mode==="choice")measurements[m.key]=el.value;else{const v=Number(el.value);if(!Number.isFinite(v)||v<m.min||v>m.max){el.setCustomValidity("Value outside simulated measurement range");el.reportValidity();return;}measurements[m.key]=v;}invalidate();render()});
 $("stats").innerHTML='<span>Supporting: '+r.E_sup.length+'</span><span>Contradictions: '+r.E_con.length+'</span><span>Alternatives: '+r.H_alt.length+'</span>';
 $("gate").className="outcome "+(r.E_con.length?"bad":r.complete?"good":"warn");
 $("gate").innerHTML='<strong>'+(!compatible?"Architecture mismatch":r.E_con.length?"Contradictory evidence":r.complete?"Evidence gate ready":"Evidence gate incomplete")+'</strong><div>'+(!compatible?"Reclassify the vehicle architecture.":r.E_con.length?"Resolve contradictions before submitting.":r.complete?"Choose the hypothesis and submit your own conclusion.":"Capture valid objective evidence. Mandatory readings incomplete or competing hypotheses remain.")+'</div>';
 $("next").textContent=r.T_disc?"Next available discriminating probe: "+r.T_disc:!r.complete&&!r.E_con.length&&role==="owner"?"Additional technician-only measurements may be required.":"";
 $("submit").disabled=!r.complete||checked.size<7||!$("claim").value;
 $("verification").disabled=!submitted||submitted!=="accepted"||verified;
 $("final").className="outcome "+(submitted==="accepted"?"good":submitted==="rejected"?"warn":"");
 $("final").innerHTML=submitted==="accepted"?'<strong>'+esc(r.outcome.replaceAll("_"," "))+'</strong><p>'+esc(f.verdict)+'</p>'+(verified?'<p>Verification record acknowledged. A real post-repair verification is not simulated by this fixture; return to measured performance under the original conditions.</p>':'<p>Next: plan the appropriate verification step before any parts decision.</p>'):submitted==="rejected"?'<strong>Hypothesis not supported</strong><p>Review the objective evidence and competing explanations; no solution disclosed.</p>':'No conclusion submitted.';
 $("reviewLog").innerHTML='<div class="log">E_sup: '+esc(JSON.stringify(submitted==="accepted"?r.E_sup:r.E_sup.map((_,i)=>"Evidence "+(i+1)),null,2))+'<br>E_con: '+esc(JSON.stringify(r.E_con,null,2))+'<br>H_alt: '+esc(JSON.stringify(submitted==="accepted"?r.H_alt:r.H_alt.map((_,i)=>"Alternative "+(i+1)),null,2))+'<br>T_disc: '+esc(r.T_disc||"[]")+'</div><p>Full support and remaining hypothesis labels appear after a correct submission.</p>';
 $("policy").innerHTML='<p>'+esc(archs.find(a=>a.arch_id===arch).compressor_drive)+'</p><ul>'+KB.schema_metadata.governing_engineering_mandates.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul>';
}
$("capture").onclick=()=>{if(!c.compatible_architectures.includes(arch))return;for(const m of selectedMeasurements())if(accessible(m)&&!(m.key in measurements))measurements[m.key]=m.value;invalidate();render()};
$("restoreProbe").onclick=()=>{if(role!=="technician"||!c.compatible_architectures.includes(arch))return;for(const m of selectedMeasurements())if(accessible(m)&&m.key in measurements)measurements[m.key]=m.value;invalidate();render()};
$("clearProbe").onclick=()=>{for(const m of selectedMeasurements())delete measurements[m.key];invalidate();render()};
$("claim").onchange=()=>{invalidate();render()};
$("submit").onclick=()=>{const r=ACCD.evaluate(c,arch,measurements,role);if(!r.complete||checked.size<7||!$("claim").value)return;submitted=$("claim").value===c.review_fixture.claim?"accepted":"rejected";render()};
$("verification").onclick=()=>{if(submitted==="accepted"){verified=true;render()}};
$("architecture").value=arch;render();
})();
