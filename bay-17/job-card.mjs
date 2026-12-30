// Customer-facing report only. No changes to the circuit or evidence engine.
import * as E from './physics.mjs';
const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const completed={
 switch:'Pedal switch replaced and resting position set.',
 carrier:'Left lamp holder replaced and correct twin-filament bulb fitted.',
 body:'Stop and position feeds separated in the rear body loom.',
 earth:'Left earth terminal replaced and earth connection restored.',
 unit:'Detachable trailer socket contact insert (X6) replaced.',
 spur:'Accessory loom cable between X5 and X6 replaced.',
 right:'Right lamp holder replaced and correct twin-filament bulb fitted.'
};
const loadNames=['All lights off','Brake pedal only','Sidelights only','Brake pedal and sidelights'];
function point(p){
 if(!p)return '';
 if(p.kind==='A')return 'Current clamp: '+(E.clips[p.wire]??p.wire);
 const plain=x=>({S:'Stop-lamp feed',N:'Battery negative'}[x]??E.pins[x]??x);
 return plain(p.red)+' to '+plain(p.black)+' ('+p.red+' to '+p.black+')';
}
function condition(s){
 if(!s)return 'Test configuration not recorded';
 return (s.power?'Supply connected':'Supply isolated')+' · '+loadNames[E.loadKey(s)]+' · '+(s.open.length?'Disconnected: '+[...s.open].sort().map(k=>k+' '+(E.parts[k]??'')).join(', '):'All fuses and connectors fitted');
}
function evidence(a){
 if(!a.entries.length)return '<p>No evidence recorded yet.</p>';
 return '<ol class="job-evidence">'+a.entries.map((x,i)=>{
  const title=x.title==='Repair fitted'?'Completed repair':x.title??(x.p?point(x.p):'Lamp observation');
  const result=x.title==='Repair fitted'?completed[a.choice]??x.result:x.p?x.result:x.title?x.result:x.labels?'Rear lamps (left/right): '+x.labels[0]+'/'+x.labels[1]+' · High-mounted stop lamp: '+x.labels[2]+' · Front position lamps: '+x.labels[3]+'/'+x.labels[4]+' · Number plate lamp: '+x.labels[5]:x.result;
  return '<li><h3>'+esc(i+1)+'. '+esc(title)+'</h3><p class="job-result">'+esc(result)+'</p><p class="job-condition">'+(x.after?'After repair · ':'')+esc(condition(x.s))+'</p>'+(x.repeat?'<p class="job-match">Electrical retest matched the healthy reference.</p>':'')+'</li>';
 }).join('')+'</ol>';
}
export function jobCard(a){
 const tests=new Set(a.tests.filter(n=>[0,1,2,3].includes(n)));
 const verified=!!(a.fixed&&a.finished&&a.recheck&&tests.size===4);
 const proof=a.entries.find(x=>x.repeat&&x.p);
 const status=verified?'VERIFIED — REPAIR COMPLETE':a.fixed?'REPAIR FITTED — VERIFICATION PENDING':'UNDER INVESTIGATION';
 const summary=verified
  ?'<h2>Customer summary</h2><p>The brake lights were illuminating when you switched on the sidelights, even with your foot off the brake pedal. The fault has been isolated and the repair has been verified in the simulation. Independent operation of the brake and position lamps is restored.</p>'
  :'<h2>Customer summary</h2><p>'+(a.fixed?'A repair has been fitted in the simulation. The vehicle is not yet signed off; complete the remaining verification checks.':'Investigation is in progress. No repair or successful outcome is being claimed.')+'</p>';
 const diagnosed=verified?'<h2>Fault found and repair completed</h2><p>A conductive path inside the trailer socket contact insert linked the left position-lamp and brake-lamp feeds, causing unintended lighting in both directions. The insert was replaced. The physical material responsible for the conductive bridge has not been established.</p>':a.fixed?'<h2>Repair completed</h2><p>'+esc(completed[a.choice]??'Repair fitted.')+'</p>':'';
 const comparison=proof?'<section class="job-comparison"><h2>Electrical proof</h2><p>'+esc(point(proof.p))+'</p><div class="job-values"><div><span>BEFORE REPAIR</span><strong>'+esc(proof.was)+'</strong></div><div><span>AFTER REPAIR</span><strong>'+esc(proof.result)+'</strong></div></div><p>Repeated under the same recorded test conditions. The post-repair reading agrees with the healthy simulated reference.</p></section>':'';
 return '<article class="job-card"><header class="job-header"><img src="trace.webp" alt="Trace Method"><div><h1>Trace Method · Job 17</h1><p>After Dark · 2006 panel van</p><p>Simulated diagnostic record</p></div></header><p class="job-disclaimer">Training only. All values are simulated and are not manufacturer specifications.</p><p class="job-status">'+esc(status)+' · '+tests.size+'/4 lighting checks passed</p><h2>Customer report</h2><p>Brake lamps reported on with foot off pedal after dark.</p>'+summary+diagnosed+comparison+'<h2>Post-repair function checks</h2><ul class="job-checks">'+loadNames.map((label,i)=>'<li><strong>'+esc(label)+'</strong><span>'+ (tests.has(i)?'PASS':'NOT YET VERIFIED')+'</span></li>').join('')+'</ul><h2>Technician’s evidence record</h2>'+evidence(a)+'<p class="job-signoff">'+(verified?'Simulated repair verified. All recorded checks agree with the healthy reference.':'No final sign-off until all four lighting checks and the electrical retest pass.')+'</p><p class="job-motto">Stop guessing. Start diagnosing. Trace the method.</p></article>';
}
