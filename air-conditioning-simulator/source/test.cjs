const fs=require("fs"),path=require("path"),assert=require("assert/strict");
const dir=__dirname;const data=JSON.parse(fs.readFileSync(path.join(dir,"layer-c.json")));
const run=new Function(fs.readFileSync(path.join(dir,"engine.js"),"utf8")+";return ACCD")();
let tests=0;const check=(cond,label)=>{tests++;assert.ok(cond,label)};
for(const c of data.validated_scenarios){
 const f=c.review_fixture,full=Object.fromEntries(f.measurements.map(m=>[m.key,m.value])),r=run.evaluate(c,f.defaultArch,full,"technician");
 check(r.outcome===c.evidence_gate.stage_8_outcome,c.scenario_id+" baseline");
 check(Array.isArray(r.E_con)&&r.E_con.length===0,c.scenario_id+" array");
 for(const arch of c.compatible_architectures)check(run.evaluate(c,arch,full,"technician").outcome===r.outcome,c.scenario_id+" compatible "+arch);
 for(const arch of data.system_architectures.map(x=>x.arch_id).filter(a=>!c.compatible_architectures.includes(a)))check(run.evaluate(c,arch,full,"technician").outcome==="UNRESOLVED",c.scenario_id+" incompatible "+arch);
 for(const tp of f.mandatory){const stripped=Object.fromEntries(f.measurements.filter(x=>x.tp!==tp).map(x=>[x.key,x.value]));check(run.evaluate(c,f.defaultArch,stripped,"technician").outcome==="UNRESOLVED",c.scenario_id+" missing "+tp);}
 const mandatory=Object.fromEntries(f.measurements.filter(x=>f.mandatory.includes(x.tp)).map(x=>[x.key,x.value]));check(run.evaluate(c,f.defaultArch,mandatory,"technician").outcome===r.outcome,c.scenario_id+" supplementary");
 if(f.mandatory.includes("TP-05"))check(run.evaluate(c,f.defaultArch,full,"owner").outcome==="UNRESOLVED",c.scenario_id+" owner lock");
}
const mutation=[["ecv_current_a",0],["recovered_mass_g",210],["fan_rpm",2500],["actual_core_temp_c",7.5],["recovery","cabin still warm"],["driver_blend_feedback_pct",5]];
data.validated_scenarios.forEach((c,i)=>{const f=c.review_fixture,full=Object.fromEntries(f.measurements.map(m=>[m.key,m.value]));full[mutation[i][0]]=mutation[i][1];const r=run.evaluate(c,f.defaultArch,full,"technician");check(r.outcome==="UNRESOLVED"&&r.E_con.length>0,c.scenario_id+" mutation");});
console.log(tests+" reasoning/schema-bound regression assertions passed.");
