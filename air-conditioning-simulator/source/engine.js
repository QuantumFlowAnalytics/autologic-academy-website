
(function(root){
"use strict";
const operator=(reading,condition,measurements)=>{
 const a=reading[condition.key], b=condition.value;
 if(a===undefined||a===null||a==="") return null;
 if(condition.operator==="eq") return a===b;
 if(typeof a!=="number"||!Number.isFinite(a))return false;
 switch(condition.operator){
 case "lt":return a<b; case "gt":return a>b;
 case "between":return a>=b&&a<=condition.value2;
 case "within_tolerance":return Math.abs(a-b)<=condition.value2+1e-9;
 case "difference_within":case "difference_gt":{
 const other=reading[condition.otherKey];if(typeof other!=="number"||!Number.isFinite(other))return null;
 return condition.operator==="difference_within"?Math.abs(a-other)<=b+1e-9:a-other>b;}
 default:return false;
 }
};
function evaluate(c,arch,measurements,role){
 const f=c.review_fixture, map=Object.fromEntries(f.measurements.map(m=>[m.key,m]));
 const E_sup=[],E_con=[],H_alt=[...f.hypotheses],judged=[],elimination=new Set();
 const accessible=m=>m.access!=="technician"||role==="technician";
 const read={};for(const [k,v] of Object.entries(measurements||{})){const m=map[k];if(!m||!accessible(m))continue;if(m.mode==="choice"?m.options.includes(v):typeof v==="number"&&Number.isFinite(v)&&v>=m.min&&v<=m.max)read[k]=v;else E_con.push("Invalid measurement: "+m.label);}
 if(!c.compatible_architectures.includes(arch))E_con.push("Architecture contradicts the selected case profile.");
 let direct=false,requiredPass=true;
 const all=f.rules.concat(f.extraRules||[]);
 for (const rule of all){
  const values=rule.condition.map(cond=>operator(read,cond,map));
  const supplementary=(f.extraRules||[]).some(r=>r.id===rule.id);
  const result=values.includes(false)?"contradiction":values.includes(null)?"incomplete":"supports";
  judged.push({id:rule.id,result,supplementary});
  if(result==="supports"){E_sup.push(rule.label); if(rule.direct)direct=true; for(const h of rule.eliminates||[])elimination.add(h);}
  if(result==="contradiction")E_con.push(rule.label+": numerical/observational evidence disagrees.");
  if(!supplementary&&result!=="supports")requiredPass=false;
 }
 // Supplementary pressure readings are not universal thresholds. Case-specific comparisons only.
 for(const t of f.measurements.filter(m=>m.tp==="TP-03"||m.tp==="TP-05")){
  if(!f.supplementary.includes(t.tp)||!(t.key in read)||!(t.key.includes("bar")))continue;
  if(Math.abs(read[t.key]-t.value)>Math.max(.4,Math.abs(t.value)*.08))E_con.push("Supplementary pressure does not match the supplied case calibration: "+t.label);
 }
 const remaining=H_alt.filter(h=>!elimination.has(h));
 const pending=f.mandatory.filter(tp=>!f.measurements.filter(m=>m.tp===tp).some(m=>m.key in read));
 const allowed=(f.remaining||[]).slice().sort().join("|");
 const complete=E_sup.length>0&&!E_con.length&&!pending.length&&requiredPass&&direct&&remaining.slice().sort().join("|")===allowed;
 const outcome=complete?c.evidence_gate.stage_8_outcome:"UNRESOLVED";
 const missing=f.mandatory.filter(tp=>f.measurements.some(m=>m.tp===tp&&!(m.key in read)));
 const score={ "TP-04":0,"TP-02":1,"TP-01":2,"TP-03":3,"TP-05":4 };
 const T_disc=missing.filter(tp=>f.measurements.some(m=>m.tp===tp&&accessible(m)&&!(m.key in read))).sort((a,b)=>score[a]-score[b])[0]||null;
 return {E_sup,E_con,H_alt:remaining,T_disc,outcome,complete,pending,judged,missing,direct};
}
root.ACCD={evaluate};
})(globalThis);
