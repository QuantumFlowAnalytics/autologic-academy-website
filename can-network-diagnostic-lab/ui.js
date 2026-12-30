'use strict';
const M=CANLab,$=id=>document.getElementById(id);let s=M.fresh('A'),lastScope=null;const testOrder=['battery','voltage','earth','resistance','continuity','nearTerminator','terminator','short'];
function el(tag,txt,cls){let e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e}
function btn(txt,fn,aria){let e=el('button',txt);e.addEventListener('click',fn);if(aria)e.setAttribute('aria-label',aria);return e}
function feedback(m,kind=''){let el=$('feedback');el.textContent=m;el.className='feedback '+kind;$('noticeText').textContent=m;$('notice').className='notice '+kind}
function notify(r){feedback(r.reason||r.condition||(r.ok?'Test recorded.':'Check test conditions.'),r.ok?'ok':'bad')}
function start(job){s=M.fresh(job);s.selected='Gateway';lastScope=null;$('cause').value='';$('repair').value='';feedback('Select WAKE / IGNITION to reproduce the symptom. Begin by observing the vehicle and running a full-system scan.');render();drawScope(null);$('scopeText').textContent='Capture a live sample after waking the network. This is a simulated physical-layer signal, not a decoded CAN frame.'}
function choose(n){s.selected=n;render()}
function test(probe){let r=M.result(s,probe,s.selected);if(!r.ok){notify(r);return}if(r.kind==='scope'){lastScope=r;drawScope(r.scope);$('scopeText').textContent=r.condition+' · '+r.value}notify(r);render()}
function doScan(){let r=M.scan(s);notify(r);render()}
function doPower(power){M.setPower(s,power);lastScope=null;drawScope(null);$('scopeText').textContent='Capture a fresh measurement in the selected power state.';feedback(power==='isolated'?'Zero-energy state established in this training model. Isolated resistance and continuity tests now enabled.':power==='awake'?'Vehicle awake. Observe the symptoms, then interrogate the network.':'Key off. Do not use resistance mode until the isolated training state is selected.','ok');render()}
function branch(isolated){let r=M.isolate(s,isolated);notify(r);if(r.ok){lastScope=null;drawScope(null);$('scopeText').textContent='The network configuration changed. Take a fresh capture.'}render()}
function action(fn,key){let r=fn(s,$(key).value);notify(r);if(fn===M.repair&&r.ok){lastScope=null;drawScope(null);$('scopeText').textContent='Repair applied. Reconnect and capture fresh readings.'}render()}
function render(){
 const c=M.cases[s.job];$('jobTitle').textContent=c.title;$('story').textContent=c.story;
 [...$('jobs').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(Object.keys(M.cases)[i]===s.job)));
 const pw=s.power==='awake'?'IGNITION ON':s.power==='isolated'?'ZERO ENERGY':'KEY OFF';$('powerBadge').textContent=pw;$('clusterStatus').textContent=s.power==='awake'?(s.repaired?'VEHICLE AWAKE':'SYSTEM CHECK') : pw;
 document.querySelectorAll('[data-power]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.power===s.power)));
 ['abs','esc','mi','net'].forEach((x,i)=>{let active=s.power==='awake'&&!s.repaired&&((s.job==='A'&&i<2)||(s.job==='B'&&i===2)||(s.job==='C'&&i>=2)||(s.job==='D'&&!s.isolated));if(s.power==='awake'&&s.isolated&&i===3)active=true;$([ 'abslamp','esclamp','mil','netlamp'][i]).classList.toggle('lit',active)});
 $('symptom').textContent=s.power!=='awake'?'Wake the vehicle to reproduce the symptom.':s.repaired&&!s.isolated?'Original simulated symptoms no longer present.':s.isolated?'BCM path disconnected for isolation. Re-scan to compare.':c.symptom;
 $('selectedPill').textContent='Selected: '+s.selected;
 document.querySelectorAll('[data-node]').forEach(x=>{let n=x.dataset.node;x.classList.toggle('selected',n===s.selected);x.classList.toggle('good',s.scan?.[n]==='ONLINE');x.classList.toggle('offline',!!s.scan&&s.scan[n]!=='ONLINE');x.setAttribute('aria-pressed',String(n===s.selected))});
 [...$('nodeChoices').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(M.nodes[i]===s.selected)));
 $('bcmDisconnect').setAttribute('opacity',s.isolated?'1':'0');$('branchState').textContent=s.isolated?'C3 branch is disconnected. Reconnect before final verification.':'C3 connected. Isolation requires zero energy.';
 $('isolateBranch').disabled=s.isolated;$('reconnectBranch').disabled=!s.isolated;
 const flow=s.power==='awake'&&!!lastScope&&lastScope.scope!=='collapsed';['trafficH','trafficL'].forEach(id=>$(id).classList.toggle('on',flow));
 $('scanResults').replaceChildren();if(s.scan){for(let [n,v] of Object.entries(s.scan)){let row=el('div',null,'scanrow');row.append(el('span',n),el('span',v,v==='ONLINE'?'ok':'warn'));$('scanResults').append(row)}}else $('scanResults').append(el('div','No current scan. Run a full-system scan with the network awake.','blank'));
 $('meterTitle').textContent=s.last?M.probes[s.last.probe].name:'Select a test below';$('measurement').textContent=s.last?.value||'—';$('condition').textContent=s.last?.condition||'No current reading.';$('modeTag').textContent=s.last?(s.last.kind==='scope'?'SCOPE':s.last.probe==='resistance'||s.last.probe==='terminator'||s.last.probe==='nearTerminator'||s.last.probe==='short'||s.last.probe==='continuity'?'Ω MODE':'DC VOLTS'):'READY';
 let p=M.progress(s);$('progressBar').style.width=(p.done/p.total*100)+'%';$('progressText').textContent=s.verified?'REPAIR VERIFIED · evidence complete':p.done+' of '+p.total+' investigation records · '+(s.repaired?'repair applied':s.diagnosed?'cause proven':'collect evidence before diagnosing');
 $('evidenceRows').replaceChildren();if(!s.log.length){let row=el('tr'),v=el('td','No measurements recorded.');v.colSpan=4;row.append(v);$('evidenceRows').append(row)}else for(let r of s.log){let row=el('tr');for(let t of [r.stage,r.name,r.value,r.condition])row.append(el('td',t));$('evidenceRows').append(row)}
}
function drawScope(type){let svg=$('scope'),ns='http://www.w3.org/2000/svg';svg.replaceChildren();function item(tag,attrs,text){let n=document.createElementNS(ns,tag);for(let [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(text)n.textContent=text;svg.append(n);return n}
item('rect',{x:0,y:0,width:650,height:320,rx:8,fill:'#091824'});
let x=t=>58+t/32*575,y=v=>213-v*42;
for(let t=0;t<=32;t+=4){item('line',{x1:x(t),y1:18,x2:x(t),y2:286,stroke:'#254353','stroke-width':1});item('text',{x:x(t),y:310,'text-anchor':'middle',fill:'#9eb5c1','font-size':12},t+' µs')}
for(let v=0;v<=4;v++){item('line',{x1:58,y1:y(v),x2:633,y2:y(v),stroke:'#244653','stroke-width':1});item('text',{x:48,y:y(v)+4,'text-anchor':'end',fill:'#aac0c9','font-size':12},v+' V')}
item('line',{x1:58,y1:285,x2:633,y2:285,stroke:'#3b5a68','stroke-dasharray':'4 5'});item('text',{x:48,y:286,'text-anchor':'end',fill:'#aac0c9','font-size':12},'Δ0');
if(!type){item('text',{x:345,y:145,fill:'#aec2cd','font-size':19,'text-anchor':'middle'},'No active capture');return}
let v=M.waveform(type);function path(k,fy,color){item('path',{d:v.map((p,i)=>(i?'L':'M')+x(p.t).toFixed(1)+' '+fy(p[k]).toFixed(1)).join(' '),stroke:color,'stroke-width':2.8,'stroke-linejoin':'round',fill:'none'})}
path('h',y,'#65e4f7');path('l',y,'#ffc184');item('text',{x:59,y:242,fill:'#acdaa0','font-size':12},'DIFFERENTIAL · 0–3 V');path('d',v=>285-v*14,'#b3e596')
}
function download(){let rows=['TRACE METHOD · CAN-01 v1.1','Investigation: '+M.cases[s.job].title,'Verified: '+(s.verified?'YES':'NO'),'',...s.log.map(r=>[r.stage,r.name,r.value,r.condition].join(' | ')),'','Training simulation only; not an OEM diagnostic report.'];let blob=new Blob([rows.join('\n')],{type:'text/plain'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='TraceMethod-CAN01-'+s.job+'-evidence.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
for(let [k,c] of Object.entries(M.cases))$('jobs').append(btn(c.title,()=>start(k)));
for(let n of M.nodes)$('nodeChoices').append(btn(n,()=>choose(n),'Select '+n+' test points'));
document.querySelectorAll('[data-node]').forEach(e=>{e.addEventListener('click',()=>choose(e.dataset.node));e.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();choose(e.dataset.node)}})})
function touch(id,fn){let e=$(id);e.onclick=fn;e.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();fn()}}}
touch('probeT1',()=>test(s.power==='isolated'?'resistance':'scope'));touch('probeR1',()=>test('nearTerminator'));touch('probeR2',()=>test('terminator'));touch('probeC2',()=>test('continuity'));touch('probeC3',()=>branch(!s.isolated));
document.querySelectorAll('[data-power]').forEach(b=>b.onclick=()=>doPower(b.dataset.power));
for(let p of testOrder)$('tests').append(btn(M.probes[p].name,()=>test(p)));
for(let [k,v] of Object.entries(M.causes)){let x=el('option',v);x.value=k;$('cause').append(x)}for(let [k,v] of Object.entries(M.repairs)){let x=el('option',v);x.value=k;$('repair').append(x)}
$('scan').onclick=doScan;$('isolateBranch').onclick=()=>branch(true);$('reconnectBranch').onclick=()=>branch(false);$('scopeButton').onclick=()=>test('scope');$('reference').onclick=()=>{drawScope('healthy');$('scopeText').textContent='Known-good training reference: nominal 2.5 V recessive, 3.5 / 1.5 V dominant. Reference is not an evidence measurement.'};$('capture').onclick=()=>{drawScope(lastScope?.scope);$('scopeText').textContent=lastScope?lastScope.condition+' · '+lastScope.value:'No active capture yet.'};$('prove').onclick=()=>action(M.prove,'cause');$('apply').onclick=()=>action(M.repair,'repair');$('verify').onclick=()=>{notify(M.verify(s));render()};$('reset').onclick=()=>start(s.job);$('download').onclick=download;start('A');
