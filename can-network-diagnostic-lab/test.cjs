const assert=require('node:assert/strict'),M=require('./engine.js');let count=0;
const ck=(v,msg)=>{assert.ok(v,msg);count++};const eq=(a,b,msg)=>{assert.equal(a,b,msg);count++};
function take(s,p,t){let r=M.result(s,p,t);ck(r.ok,p+' '+r.reason);return r.value}
for(const job of ['A','B','C','D']){
 const s=M.fresh(job),c=M.cases[job];
 ck(!M.scan(s).ok);ck(!M.result(s,'resistance').ok);ck(!M.prove(s,c.cause).ok);ck(!M.repair(s,c.repair).ok);ck(!M.verify(s).ok);ck(!M.isolate(s,true).ok);
 M.setPower(s,'awake');ck(M.scan(s).ok);eq(take(s,'battery'),'12.50 V DC');ck(!M.result(s,'resistance').ok);ck(!M.isolate(s,true).ok);
 if(job==='A'){eq(s.scan.ABS,'NO RESPONSE');eq(take(s,'voltage','ABS'),'0.00 V DC');eq(take(s,'earth','ABS'),'0.08 V DC');}
 if(job==='B'){eq(s.scan.ECM,'NO RESPONSE');eq(take(s,'voltage','ECM'),'12.35 V DC');eq(take(s,'earth','ECM'),'0.08 V DC');}
 if(job==='C'){eq(s.scan.Cluster,'INTERMITTENT');eq(take(s,'voltage','Cluster'),'12.35 V DC');eq(take(s,'earth','Cluster'),'0.08 V DC');}
 if(job==='D'){eq(s.scan.Gateway,'ONLINE');eq(s.scan.BCM,'NO RESPONSE');eq(s.scan.ECM,'NO RESPONSE');eq(take(s,'voltage','BCM'),'12.35 V DC');eq(take(s,'earth','BCM'),'0.08 V DC');}
 let v=M.result(s,'scope');ck(v.ok);eq(v.scope,job==='C'?'ringing':job==='D'?'collapsed':'healthy');
 M.setPower(s,'isolated');eq(take(s,'nearTerminator'),'120.0 Ω');eq(take(s,'resistance'),job==='C'?'120.0 Ω':job==='D'?'1.18 Ω':'60.0 Ω');
 if(job==='B')eq(take(s,'continuity'),'H: OL · L: OL');
 if(job==='C')eq(take(s,'terminator'),'OL');
 if(job==='D'){
  ck(!M.result(s,'short').ok);ck(M.isolate(s,true).ok);eq(take(s,'resistance'),'60.0 Ω');eq(take(s,'short'),'1.20 Ω');M.setPower(s,'awake');ck(M.scan(s).ok);eq(s.scan.ECM,'ONLINE');eq(s.scan.BCM,'DISCONNECTED');M.setPower(s,'isolated');
 }
 eq(M.progress(s).done,M.progress(s).total);ck(!M.prove(s,'module').ok);ck(M.prove(s,c.cause).ok);ck(!M.repair(s,'battery').ok);ck(M.repair(s,c.repair).ok);ck(!M.verify(s).ok);
 if(job==='D'){eq(take(s,'short'),'OL');ck(M.isolate(s,false).ok)}
 if(job==='B')eq(take(s,'continuity'),'H: 0.20 Ω · L: 0.20 Ω');
 if(job==='C')eq(take(s,'terminator'),'120.0 Ω');
 eq(take(s,'resistance'),'60.0 Ω');M.setPower(s,'awake');ck(!M.verify(s).ok);
 if(job==='A')eq(take(s,'voltage','ABS'),'12.35 V DC');
 let after=M.result(s,'scope');ck(after.ok);eq(after.scope,'healthy');ck(M.scan(s).ok);for(let n of M.nodes)eq(s.scan[n],'ONLINE');ck(M.verify(s).ok);ck(s.verified);ck(s.log.some(r=>r.stage==='BEFORE'));ck(s.log.some(r=>r.stage==='AFTER'));
 console.log(job+' passed: '+s.log.length+' distinct before/after measurements; verified '+s.verified);
}
const known=M.waveform('healthy');eq(Math.max(...known.map(x=>x.d)),2);eq(Math.min(...known.map(x=>x.d)),0);eq(Math.max(...M.waveform('collapsed').map(x=>x.d)),0);ck(M.waveform('ringing').some(x=>x.d>2));eq(120*120/(120+120),60);eq((60*1.2/(60+1.2)).toFixed(2),'1.18');console.log(count+' assertions passed');
