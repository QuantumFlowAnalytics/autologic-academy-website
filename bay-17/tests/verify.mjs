import * as T from '../physics.mjs';
import assert from 'node:assert/strict';
import {diagram,camera,component,sheets} from '../views.mjs';
const near=(a,b,tol=1e-7)=>assert(Math.abs(a-b)<tol, a+' vs '+b);
const state=(id,open=[],power=true)=>({power,brake:!!(id&1),side:!!(id&2),open});
const probe=(red='S',black='N',kind='V')=>({red,black,kind,wire:'rail'});
const clamp=wire=>({kind:'A',red:'P',black:'N',wire});
const models=['ok',...T.actions];
const expected=[
 ['Off Off Off Off Off Off','Bright Bright On Off Off Off','Low Low Off On On On','Bright Bright On On On On'],
 ['Off Off Off Off Off Off','Bright Bright On On Off On','Bright Bright On On On On','Bright Bright On On On On']
];
for(const [ix,d] of ['ok',T.actual].entries())for(let load=0;load<4;load++){
 const s=state(load),c=T.circuit(s,d);
 assert.equal(c.labels.join(' '),expected[ix][load]);
 assert.equal(T.verify(s,d).ok,d==='ok'||load===0);
 assert(camera(c).includes('workshop.png'));
 assert(!/undefined|NaN/.test(camera(c)));
 for(const sheet of [0,1,2,3])assert(!/NaN|undefined/.test(diagram(s,probe(),sheet,'red')));
}
const sets=new Set();
for(let i=0;i<4;i++)for(const [,key] of diagram(state(0),probe(),i,'red').matchAll(/data-action="probe" data-id="([A-Z0-9]+)"/g))sets.add(key);
assert.deepEqual([...sets].sort(),Object.keys(T.pins).sort());
for(const k of T.ids)for(const o of [true,false])assert(component(k,o).includes('aria-pressed="'+o+'"'));
let total=0,peakBalance=0,peakPower=0,peakFuse=0,dcPairs=0,clamps=0;
for(let mask=0;mask<512;mask++){
 const removed=T.ids.filter((_,i)=>mask&(1<<i));
 for(let pos=0;pos<8;pos++){
  const s=state(pos%4,removed,!!(pos&4));
  for(const d of models){
   const c=T.circuit(s,d),kcl=Object.fromEntries(Object.keys(T.pins).map(k=>[k,0]));
   const amps=c.amps,source=amps.rail;
   kcl.P-=source;kcl.N+=source;
   let dissipation=.033*source*source;
   for(const edge of c.edges){
    const i=amps[edge.key];
    kcl[edge.a]+=i;kcl[edge.b]-=i;
    if(edge.w)dissipation+=c.watts[edge.key];
    else dissipation+=i*i*edge.r;
    if(edge.key[0]==='F'&&edge.key.length===2)peakFuse=Math.max(peakFuse,Math.abs(i));
    assert(Number.isFinite(i));
   }
   peakBalance=Math.max(peakBalance,...Object.values(kcl).map(Math.abs));
   peakPower=Math.max(peakPower,Math.abs(12.65*source-dissipation));
   if(!s.power)near(source,0);
   for(const k of s.open){
    const wiremap={F4:['F4'],F8:['F8'],F9:['F9'],X1:['pedal'],X2:['SL','LL','EL'],X3:['SR','RR','ER'],X4:['CH'],X5:['J5','J6','J7'],X6:['K5','K6','K7']};
    for(const line of wiremap[k])assert.equal(amps[line],undefined);
   }
   if(!s.power||d==='ok'&&!(s.side||s.brake))assert(c.labels.every(x=>x==='Off'));
   if(!s.open.length&&s.power&&d==='ok')assert(T.verify(s,d).ok);
   if(d!=='ok'&&d!==T.actual){total++;continue}
   if(s.open.length||!s.power)assert(!T.verify(s,d).ok);
   for(const wire of Object.keys(T.clips)){
    const result=T.reading(s,clamp(wire),d,c);assert(Number.isFinite(result.n));clamps++;
   }
   const points=Object.keys(T.pins);
   for(let i=0;i<points.length;i++)for(let j=i;j<points.length;j++){
    const a=T.reading(s,probe(points[i],points[j]),d,c);
    const b=T.reading(s,probe(points[j],points[i]),d,c);
    if(a.block)assert(b.block);
    else {near(a.n,-b.n);assert(Math.abs(a.n)<12.651)}
    dcPairs++;
   }
   total++;
  }
 }
}
assert(peakFuse<10);assert(peakPower<1e-7);assert(peakBalance<1e-8);
let ohms=0;
for(const removed of [[],...T.ids.map(x=>[x]),['X5','X6'],[...T.ids]]){
 const s=state(0,removed,false);
 for(const d of ['ok',T.actual]){
  const points=Object.keys(T.pins),c=T.circuit(s,d);
  for(let i=0;i<points.length;i++)for(let j=i;j<points.length;j++){
   let a=T.reading(s,probe(points[i],points[j],'Ω'),d,c);
   let b=T.reading(s,probe(points[j],points[i],'Ω'),d,c);
   if(a.n===Infinity)assert.equal(b.n,Infinity);
   else {near(a.n,b.n);assert(a.n>=0)}
   ohms++;
  }
 }
}
let remedies=0,paths=0;
for(const load of [1,2]){
 const s=state(load),o=state(load,['X6']),e=state(load,['X5']);
 const orig=T.evidenceItem(s);
 const v=load===1?'L':'S';
 const meter=T.evidenceItem(s,probe(v));
 const nearEnd=T.evidenceItem(e);
 assert(!T.review([orig,meter,nearEnd]).ready);
 assert(T.review([orig,meter,nearEnd]).remaining.includes('spur'));
 assert(!T.review([orig,meter,T.evidenceItem(state(3-load,['X6']))]).ready);
 for(const p of [probe(v),probe('N',v),clamp('K6'),clamp('K7'),clamp('J6'),clamp('J7'),probe('H','FL')]){
  const base=T.evidenceItem(s,p);
  for(const test of [T.evidenceItem(o),T.evidenceItem(o,p),T.evidenceItem(state(0,['X6'],false),probe('T7','T6','Ω')),T.evidenceItem(state(0,['X6'],false),probe('T6','T7','Ω'))]){
   const record=[orig,base,test];
   assert(T.review(record).ready,JSON.stringify({load,p,record}));
   for(const candidate of T.actions){
    assert.equal(T.service(record,candidate),candidate===T.actual?'accepted':'unsupported');
    assert.equal(T.service([orig,base],candidate),'blocked');remedies++;
   }
   assert(!T.evidenceItem(s,p,'ok').abnormal);paths++;
  }
 }
}
const cold=state(0,['X6'],false);
near(T.reading(cold,probe('T6','T7','Ω')).n,.08);
assert.equal(T.reading(cold,probe('T6','T7','Ω'),'ok').n,Infinity);
assert(T.reading(state(1),probe('T6','T7','Ω')).block);
assert(T.reading(state(2,['X6']),probe('T6','N')).block);
assert(T.circuit(state(2)).amps.K6<0&&T.circuit(state(1)).amps.K6>0);
assert(!T.evidenceItem(state(0,['X6']),probe('T6','T7')).repeatable);
console.log({total,peakBalance,peakPower,peakFuse,dcPairs,ohms,clamps,paths,remedies,diagramPins:sets.size});

import {traceReplay} from '../views.mjs';
for (let k=0;k<4;k++){
 const c=T.circuit(state(k));
 const replay=traceReplay(k,c);
 assert(!/NaN|undefined/.test(replay));
 assert(replay.includes(['No transfer','6 to 7','7 to 6','7 to 6'][k]));
 near(c.amps.K7+c.amps.K6,0);
 near((c.volts.T7-c.volts.T6)/.08,c.amps.K7);
}
console.log('All replay directions agree with the contact voltage difference.');
