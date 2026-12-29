const E=BCM,$=id=>document.getElementById(id);let s=E.fresh(0),chosen='';
const options=[['feed','Feed / fuse-holder resistance','Restore F1 supply connection'],['earth','BCM return-path resistance','Restore BCM earth connection'],['network','Open network branch','Restore network branch'],['lamp','Right lamp feed connector resistance','Restore right lamp connector'],['module','Defective BCM','Replace BCM'],['battery','Failed battery','Replace battery']];
options.forEach(x=>{$('diagnosis').add(new Option(x[1],x[0]));$('repair').add(new Option(x[2],x[0]));});
E.cases.forEach((c,i)=>{const b=document.createElement('button');b.textContent='Job '+c.id;b.onclick=()=>start(i);b.dataset.job=i;$('cases').append(b)});
E.tests.forEach(t=>{const b=document.createElement('button');b.textContent=t[1];b.id='test-'+t[0];b.onclick=()=>test(t[0]);$('tests').append(b)});
const points=[['fuseIn',137,42,'1'],['fuseOut',263,42,'2'],['bcmFeed',330,96,'3'],['earthDrop',330,232,'4'],['scopeUp',151,159,'5'],['scopeBcm',259,159,'6'],['lampOut',382,298,'7'],['lampIn',423,369,'8'],['lampEarth',352,396,'9']];
const ns='http://www.w3.org/2000/svg';
points.forEach(([id,x,y,n])=>{const g=document.createElementNS(ns,'g'),c=document.createElementNS(ns,'circle'),t=document.createElementNS(ns,'text');g.setAttribute('role','button');g.setAttribute('tabindex','0');g.setAttribute('class','point');g.dataset.probe=id;g.setAttribute('aria-label','Test point '+n+': '+E.tests.find(q=>q[0]===id)[1]);let hit=document.createElementNS(ns,'circle');hit.setAttribute('cx',x);hit.setAttribute('cy',y);hit.setAttribute('r',23);hit.setAttribute('class','point-hit');c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r',12);c.setAttribute('class','tp');t.setAttribute('x',x);t.setAttribute('y',y+4);t.setAttribute('text-anchor','middle');t.textContent=n;g.append(hit,c,t);g.addEventListener('click',()=>test(id));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();test(id);}});$('tpGroup').append(g)});
const componentNodes=[...document.querySelectorAll('.diagram .component')];
componentNodes.forEach(g=>{const id=g.dataset.probe;g.addEventListener('click',()=>test(id));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();test(id)}});});
function traceFlow(m){
 const flags={flowSupply:m.current>0,flowNetworkUp:m.gateway,flowNetworkDown:m.networkAtBcm,flowNetworkReturn:m.comm,flowCommand:m.rightOn,flowLightFeed:m.relay>0,flowLightReturn:m.lampCurrent>0||m.lhCurrent>0};
 for(const [id,on] of Object.entries(flags))$(id).classList.toggle('active',Boolean(on));
 $('traceSupply').textContent='Control load '+m.current.toFixed(2)+' A'+(s.ign?' · awake':s.lockWake?' · remote wake':' · standby');
 $('traceRelay').textContent='K1 · '+(m.rightOn?'CLOSED':'OPEN');
 $('traceNetwork').textContent='Network · '+(m.comm?'ONLINE':m.gateway?'NO BCM RESPONSE':'STANDBY');
 $('bcmStateText').textContent=m.comm?'ONLINE':m.gateway?'NO RESPONSE':'STANDBY';
 $('gatewayText').textContent=m.gateway?'TRAFFIC ACTIVE':'STANDBY';
 $('relayContact').setAttribute('y2',m.rightOn?'307':'297');$('relayContact').setAttribute('stroke',m.rightOn?'#7de6b5':'#c2dbe3');
 $('relayText').textContent=m.rightOn?'CLOSED':'OPEN';
 for(const [id,key] of [['traceIgn','ign'],['traceLights','lights'],['traceLock','lock']])$(id).setAttribute('aria-pressed',s[key]);
 document.querySelectorAll('.diagram [data-probe]').forEach(g=>{let sel=g.dataset.probe===chosen;g.classList.toggle('selected',sel);g.setAttribute('aria-pressed',sel)});
}
// Explicit SVG geometry, not CSS transform-origin: consistent across mobile Safari and Chromium.
let wiping=false,frame=0,started=0;
let actualLocked=false,lockFailure=false,lockWakeTimer=0,flashTimers=[];
function stopFlash(){flashTimers.forEach(clearTimeout);flashTimers=[];$('indicatorFlash').setAttribute('opacity','0');}
function flashIndicators(count){stopFlash();for(let n=0;n<count;n++){const delay=n*900; if(n===0)$('indicatorFlash').setAttribute('opacity','1');else flashTimers.push(setTimeout(()=>$('indicatorFlash').setAttribute('opacity','1'),delay));flashTimers.push(setTimeout(()=>$('indicatorFlash').setAttribute('opacity','0'),delay+520));}}
function lockResponse(m){if(!m.lockEnabled){if(s.lockWake||(s.ign&&s.lock))lockFailure=true;stopFlash();return;}lockFailure=false;if(s.lock!==actualLocked){actualLocked=s.lock;flashIndicators(actualLocked?1:2);}}
function remoteWake(){clearTimeout(lockWakeTimer);s.lockWake=true;lockWakeTimer=setTimeout(()=>{s.lockWake=false;render();},1900);}

let windowPos=0,windowTarget=0,windowFrame=0,windowTime=0,windowFrom=0,windowDuration=900;
function paintWindow(){
  const y=150+200*windowPos;$('windowRect').setAttribute('y',y.toFixed(2));$('windowRect').setAttribute('height',(200*(1-windowPos)).toFixed(2));
  $('glassEdge').setAttribute('d','M425 '+y.toFixed(2)+' L560 '+(y+3).toFixed(2));
  $('glassEdge').setAttribute('opacity',(0.8*Math.min(1,windowPos/.12,(1-windowPos)/.12)).toFixed(2));$('rearGlassEdge').setAttribute('d','M325 '+y.toFixed(2)+' L465 '+(y+3).toFixed(2));$('rearGlassEdge').setAttribute('opacity',(0.8*Math.min(1,windowPos/.12,(1-windowPos)/.12)).toFixed(2));
  const label=$('windowState');if(label){const m=E.model(s);label.lastChild.textContent=!m.enabled&&s.windows?'NO RESPONSE':windowPos>=.995?'OPEN':windowPos<=.005?'CLOSED':windowTarget>windowPos?'LOWERING':windowTarget<windowPos?'RAISING':'PART OPEN';label.className='stat '+(!m.enabled&&s.windows?'fail':m.enabled?'ok':'');}
}
function windowStep(t){
  if(!windowTime)windowTime=t;
  const p=Math.min(1,(t-windowTime)/windowDuration);
  const eased=p*p*(3-2*p);
  windowPos=windowFrom+(windowTarget-windowFrom)*eased;
  paintWindow();
  if(p<1)windowFrame=requestAnimationFrame(windowStep);
  else{windowPos=windowTarget;paintWindow();windowFrame=0;windowTime=0;}
}
function setWindowTarget(target){
  if(Math.abs(target-windowTarget)<.001)return;
  windowTarget=target;cancelAnimationFrame(windowFrame);windowFrame=0;windowTime=0;windowFrom=windowPos;
  windowDuration=Math.max(200,1100*Math.abs(target-windowPos));
  if(Math.abs(target-windowPos)>.001)windowFrame=requestAnimationFrame(windowStep);else paintWindow();
}
function resetWindow(){
  cancelAnimationFrame(windowFrame);windowFrame=windowTime=windowTarget=windowPos=0;paintWindow();
}
function positionWipers(angle){
  $('bladeNear').setAttribute('transform','rotate('+angle.toFixed(2)+' 875 348)');
  $('bladeFar').setAttribute('transform','rotate('+(angle*.80).toFixed(2)+' 1089 343)');
}
function sweep(t){
  if(!wiping)return;
  if(!started)started=t;
  const phase=((t-started)%1350)/1350;
  const angle=67*(1-Math.cos(phase*2*Math.PI))/2;
  positionWipers(angle);
  frame=requestAnimationFrame(sweep);
}
function setWipers(on){
  if(on===wiping)return;
  wiping=on;$('wipe').classList.toggle('running',on);
  if(on){started=0;positionWipers(0);frame=requestAnimationFrame(sweep);}
  else{cancelAnimationFrame(frame);started=0;positionWipers(0);}
}
const controls=[...document.querySelectorAll('[data-control]')];controls.forEach(b=>b.onclick=()=>{const k=b.dataset.control;if(k==='lock'){s.lock=!actualLocked;remoteWake();}else s[k]=!s[k];render();});
for(const [id,key] of [['traceIgn','ign'],['traceLights','lights'],['traceLock','lock']])$(id).onclick=()=>document.querySelector('[data-control="'+key+'"]').click();
$('reproduce').onclick=()=>{s.ign=true;s.lights=true;s.wipers=true;s.windows=true;s.lock=true;render()};
function start(i){s=E.fresh(i);resetWindow();clearTimeout(lockWakeTimer);actualLocked=false;lockFailure=false;stopFlash();chosen='';$('traceSelection').textContent='TOUCH A COMPONENT OR TEST POINT';$('traceReading').textContent='—';$('traceProbe').textContent="The selected probe's live reading appears here and on the test bench.";$('feedback').classList.remove('verified');$('story').textContent=E.cases[i].story;$('caseBadge').textContent='Job '+E.cases[i].id+' / 4';$('diagnosis').value='';$('repair').value='';$('meterTitle').textContent='Select a test below';$('reading').textContent='—';$('meterContext').textContent='No reading taken';$('scope').style.display='none';$('red').textContent=$('black').textContent='—';$('leads').style.display='grid';$('equipment').textContent='DC VOLTS';$('feedback').textContent='Reproduce the reported symptom. Trace the circuit before choosing a cause.';render();}
function render(){const m=E.model(s);document.querySelectorAll('[data-job]').forEach(b=>b.classList.toggle('active',+b.dataset.job===s.i));controls.forEach(b=>b.setAttribute('aria-pressed',s[b.dataset.control]));$('rightLamp').style.opacity=Math.sqrt(m.lum);$('leftLamp').style.opacity=m.leftOn?1:0;setWipers(m.wipers);lockResponse(m);traceFlow(m);
const states=[['Ignition',s.ign?'ON':'OFF',s.ign],['RH / LH lamps',!s.lights||!s.ign?'OFF / OFF':(m.lum>.85?'BRIGHT':m.lum>.04?'DIM':'OFF')+' / '+(m.leftOn?'BRIGHT':'OFF'),m.lum>.85&&m.leftOn],['Wipers',!s.wipers?'OFF':m.wipers?'SWEEP':'NO MOVEMENT',m.wipers],['Window',!s.windows?'CLOSED':m.windows?'LOWERING':'NO RESPONSE',m.windows],['Lock',lockFailure?'NO RESPONSE':actualLocked?'LOCKED':'UNLOCKED',!lockFailure]];
$('statusrow').innerHTML=states.map(([label,val,ok])=>'<div '+(label==='Window'?'id="windowState" ':'')+'class="stat '+(ok?'ok':val==='OFF'||val==='IDLE'?'':'fail')+'"><span>'+label+'</span>'+val+'</div>').join('');setWindowTarget(m.enabled?(s.windows?1:0):windowPos);paintWindow();
let required=E.cases[s.i].required,done=(s.repaired?s.after:s.before).filter(k=>required.includes(k)).length;$('bar').style.width=(done/required.length*100)+'%';$('counts').textContent=done+' / '+required.length+' evidence checks';$('progressText').textContent=s.verified?'Repair verified. All required measurements and functions passed.':s.repaired?'Repeat the same evidence checks with loads requested.':E.ready(s)?'Evidence set complete. Choose the cause that matches your measurements.':'Build evidence. Not every available test is relevant to every job.';
E.tests.forEach(t=>$('test-'+t[0]).classList.toggle('active',(s.repaired?s.after:s.before).includes(t[0])));$('log').innerHTML=s.log.length?s.log.map(r=>'<tr><td>'+r.phase+'</td><td>'+r.test+'</td><td>'+r.reading+'</td><td>'+r.load+'</td></tr>').join(''):'<tr><td colspan="4">No measurements recorded.</td></tr>';if(chosen){const r=E.measure(s,chosen);display(chosen,r,true);} }
function display(id,r,live=false){const t=E.tests.find(q=>q[0]===id);$('traceSelection').textContent=t[1]+' · LIVE';$('traceReading').textContent=r.valid?r.text:'CHECK CONDITIONS';$('traceProbe').textContent=r.valid?(t[4]==='V'?'Red: '+t[2]+' · Black: '+t[3]:t[4]==='state'?'Simulated contact observation':t[4]==='scope'?'Differential signal activity (illustrative)':'Scan tool observation'):r.text;$('meterTitle').textContent=t[1]+(live?' · LIVE':'');$('reading').textContent=r.valid?r.text:'CHECK CONDITIONS';$('meterContext').textContent=r.valid?(s.ign?'Ignition ON':'Ignition OFF')+(s.lights?' · headlamps requested':''):r.text;$('equipment').textContent=t[4]==='scope'?'SCOPE':t[4]==='scan'?'SCAN TOOL':t[4]==='state'?'RELAY':'DC VOLTS';$('leads').style.display=t[4]==='V'?'grid':'none';$('red').textContent=t[2];$('black').textContent=t[3];$('scope').style.display=r.scope?'block':'none';if(r.scope){let c=$('scope'),ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.strokeStyle='#214150';ctx.lineWidth=1;for(let x=0;x<450;x+=25){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,100);ctx.stroke()}for(let y=0;y<100;y+=20){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(450,y);ctx.stroke()}['#75eeec','#ffd17c'].forEach((colour,j)=>{ctx.strokeStyle=colour;ctx.lineWidth=2;ctx.beginPath();for(let x=0;x<=450;x+=3){let step=r.value&&((Math.floor(x/24)%3)!==0)?(j?-15:15):0;let y=50+(j?5:-5)-step;ctx.lineTo(x,y)}ctx.stroke()});}}
function test(id){chosen=id;const r=E.evidence(s,id);display(id,r);const message=r.valid?'Recorded '+E.tests.find(x=>x[0]===id)[1]+' under the current conditions.':r.text;$('feedback').textContent=message;render();}
$('confirm').onclick=()=>{$('feedback').textContent=E.diagnose(s,$('diagnosis').value);render()};
$('apply').onclick=()=>{$('feedback').textContent=E.repair(s,$('repair').value);render()};
$('verify').onclick=()=>{let ok=E.verify(s);$('feedback').textContent=ok?'VERIFIED. '+E.cases[s.i].explain:'Not yet verified. Apply the proven repair; request all functions and repeat the required measurements under load.';$('feedback').classList.toggle('verified',ok);render()};
$('reset').onclick=()=>{start(s.i);$('feedback').classList.remove('verified')};
$('download').onclick=()=>{let c=E.cases[s.i];let lines=['TRACE METHOD | BCM-01 TRAINING REPORT','Job '+c.id+' | '+new Date().toISOString(),'Reported symptom: '+c.story,'Status: '+(s.verified?'VERIFIED':s.repaired?'REPAIRED, NOT VERIFIED':'INVESTIGATION'),s.diagnosed?'Proven finding: '+c.cause:'Finding not yet proven',...s.log.slice().reverse().map(r=>[r.phase,r.test,r.reading,r.load].join(' | ')),'Training-only values. Refer to OEM technical information for real vehicles.'];let a=document.createElement('a'),url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain'}));a.href=url;a.download='Trace-Method-BCM-Job-'+c.id+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
start(0);
