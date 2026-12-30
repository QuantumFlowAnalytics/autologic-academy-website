import {pins,parts,ids,clips} from './physics.mjs';
const icons={
 bay:'M3 20V8l9-5 9 5v12M7 20V10h10v10M7 14h10M7 18h10',
 meter:'M3 17a9 9 0 1 1 18 0M4 18h16M12 15l5-6M6 11l1 1M12 7v1M17 15h1',
 isolate:'M4 4l4 4m8 8 4 4M7 13l-2-2 6-6 2 2m-3 9 3 3 6-6-3-3m-4 4-3-3m5 1-3-3',
 repair:'M14 5a5 5 0 0 0-2 6L3 19l2 2 9-9a5 5 0 0 0 6-7l-3 3-3-1-1-3 3-2Z',
 log:'M6 4h12q2 0 2 2v14H4V6q0-2 2-2M9 2h6v4H9zM8 11h8M8 15h6',
 power:'M12 2v10M7 5a9 9 0 1 0 10 0',
 side:'M10 6C3 6 3 18 10 18ZM14 6c7 0 7 12 0 12ZM3 7 1 5m2 7H.8m2.2 5-2 2M21 7l2-2m-2 7h2m-2 5 2 2',
 brake:'M5 4a11.5 11.5 0 0 0 0 16M19 4a11.5 11.5 0 0 1 0 16M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M12 8v5m0 3v.1',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9c0-4 7-4 6 .5-.5 2-3 2-3 4M12 17v.1',
 reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8',
 close:'M5 5l14 14M19 5 5 19',
 check:'m4 12 5 5L20 6',
 plus:'M12 4v16M4 12h16',
 camera:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 scan:'M3 8V4h5m8 0h5v4M3 16v4h5m8 0h5v-4M3 12h5l2-4 4 8 2-4h5',
 doc:'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6M9 16h6',
 swap:'M5 4h5v16H5ZM14 4h5v16h-5Z',
};
export const icon=key=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[key]}"/></svg>`;
const clamp=x=>Math.max(0,Math.min(1,x));
export function camera(c){
 const [l,r,high,,,plate]=c.levels;
 const rear=(v,mirror)=>`<g transform="${mirror?'translate(1312 0) scale(-1 1)':'translate(0 0)'}">
  <g class="light" opacity="${clamp(v**.72*.99)}">
   <ellipse cx="190" cy="488" rx="179" ry="229" fill="url(#litbloom)"/>
   <path d="M168 414Q171 399 185 401L219 403Q230 403 227 419L222 569H159Z" fill="url(#ruby)"/>
   <ellipse cx="193" cy="481" rx="40" ry="72" fill="url(#ember)"/>
   <path d="M162 568L221 568M165 555L222 555M170 418L225 420" stroke="#ff7650" stroke-width="4"/>
  </g>
  <ellipse class="light" cx="192" cy="485" rx="29" ry="47" fill="url(#hot)" opacity="${clamp((v-.20)*1.2)}"/>
  <ellipse class="light" cx="110" cy="1126" rx="173" ry="70" fill="url(#litbloom)" opacity="${clamp(v)*.32}"/>
 </g>`;
 return `<section class="camera" aria-label="Simulated rear view">
 <svg class="scene" viewBox="0 0 1312 1199" role="img" aria-label="Left rear ${c.labels[0]}, right rear ${c.labels[1]}, high stop ${c.labels[2]}, plate ${c.labels[5]}">
 <defs>
  <radialGradient id="ruby"><stop stop-color="#ff7247"/><stop offset=".54" stop-color="#fa2305"/><stop offset="1" stop-color="#c50801"/></radialGradient>
  <radialGradient id="litbloom"><stop stop-color="#ff391c" stop-opacity=".92"/><stop offset=".26" stop-color="#ff1e05" stop-opacity=".44"/><stop offset=".69" stop-color="#ff1700" stop-opacity=".08"/><stop offset="1" stop-color="#f00" stop-opacity="0"/></radialGradient>
  <radialGradient id="ember"><stop stop-color="#ffce94"/><stop offset=".68" stop-color="#ff551f" stop-opacity=".7"/><stop offset="1" stop-color="#ff5610" stop-opacity="0"/></radialGradient>
  <radialGradient id="hot"><stop stop-color="#fff6d5"/><stop offset=".62" stop-color="#ffd398" stop-opacity=".73"/><stop offset="1" stop-color="#ffb267" stop-opacity="0"/></radialGradient>
  <radialGradient id="plateglow"><stop stop-color="#ffed99" stop-opacity=".91"/><stop offset="1" stop-color="#ffbd4c" stop-opacity="0"/></radialGradient>
 </defs>
 <image width="1312" height="1199" href="workshop.png" preserveAspectRatio="xMidYMid meet"/>
 ${rear(l,false)}${rear(r,true)}
 <g class="light" opacity="${clamp(high**.65)}">
 <ellipse cx="656" cy="86" rx="188" ry="87" fill="url(#litbloom)"/>
 <rect x="585" y="78" width="142" height="16" rx="8" fill="#ff2d11"/>
 ${Array.from({length:12},(_,i)=>`<ellipse cx="${596+i*11}" cy="85" rx="8" ry="8" fill="url(#hot)"/>`).join('')}
 </g>
 <g class="light" opacity="${clamp(plate)}"><ellipse cx="439" cy="697" rx="220" ry="108" fill="url(#plateglow)"/><path d="M293 685H588V749H293Z" fill="#ffd464" opacity=".35"/></g>
 <text x="440" y="741" fill="#14171b" font-family="Arial,sans-serif" font-size="64" font-weight="bold" text-anchor="middle" letter-spacing="4">BAY 17</text>
 </svg>
 <span class="stamp">${icon('camera')} Rear view</span>
 <div class="camstats">${['Left cluster','High stop','Right cluster'].map((v,i)=>{let x=c.labels[[0,2,1][i]];return `<div><span>${v}</span><strong class="${x==='Off'?'':'lit'}">${x}</strong></div>`}).join('')}</div></section>`;
}
export function component(key,removed){
 const fuse=key[0]==='F';
 const svg=fuse?`<rect x="15" y="13" width="60" height="44" rx="7" fill="#060e16" stroke="#496274"/>
 <path d="M28 24v22m34-22v22" stroke="#916344" stroke-width="6"/>
 ${removed?'':`<path d="M24 28h9v30h-9zm33 0h9v30h-9z" fill="#bcc7ce"/><rect x="14" y="8" width="62" height="36" rx="4" fill="#9f3434" stroke="#f4846e"/><path d="M15 13h60M16 39h58" stroke="#e7735d" stroke-width="2"/><text x="45" y="34" text-anchor="middle" font-size="22" font-weight="700" fill="#fff4e4">10</text>`}`:
 `<g stroke-width="4"><path d="M3 28H88" stroke="#ac6033"/><path d="M3 35H88" stroke="#466d87"/><path d="M3 42H88" stroke="#9ca9a8"/></g>
 <rect x="10" y="17" width="29" height="36" rx="5" fill="#354f62" stroke="#738897"/>
 <path d="M20 19v31m6-31v31" stroke="#142638" stroke-width="3"/>
 <g transform="translate(${removed?15:0} 0)"><rect x="39" y="13" width="30" height="43" rx="5" fill="#486376" stroke="#a4bac6"/>
 <path d="M45 18v34m6-34v34m6-34v34" stroke="#253647" stroke-width="3"/><rect x="36" y="20" width="28" height="10" rx="2" fill="${removed?'#fcba5f':'#a6bfcd'}"/></g>
 ${removed?'<path d="M40 17h13v37H40Z" fill="#0b1420"/><path d="M39 28h8m-8 7h8m-8 7h8" stroke="#d9b47a" stroke-width="3"/>':''}`;
 return `<button class="${removed?'removed':''}" data-action="component" data-id="${key}" aria-pressed="${removed}" aria-label="${removed?'Refit':'Disconnect'} ${key} ${parts[key]}"><b>${key}${fuse?' · 10 A':''}</b><svg viewBox="0 0 90 66" aria-hidden="true">${svg}</svg><span>${parts[key]}</span><small>${removed?(fuse?'Removed':'Unplugged'):'Fitted'}</small></button>`;
}
export const sheets=['Feeds','Rear','Other','Socket'];
export function diagram(s,p,sheet,lead){
 let ink='',nodes=[];
 const off=k=>s.open.includes(k);
 const line=(d,colour='#7ea3b9',t=2.3)=>{ink+=`<path d="${d}" fill="none" stroke="${colour}" stroke-width="${t}" stroke-linecap="round" stroke-linejoin="round"/>`};
 const legend=(x,y,str,anchor='middle',colour='#c1d6e6')=>{ink+=`<text x="${x}" y="${y}" fill="${colour}" font-size="16" text-anchor="${anchor}" font-family="Arial,sans-serif">${str}</text>`};
 const node=(k,x,y)=>nodes.push({k,x,y});
 const dot=(x,y,r=3.5)=>{ink+=`<circle cx="${x}" cy="${y}" r="${r}" fill="#92c6dd"/>`};
 const bulb=(x,y)=>{ink+=`<circle cx="${x}" cy="${y}" r="15" fill="#0a1929" stroke="#b2ccdc" stroke-width="2"/>`;line(`M${x-10} ${y-10}l20 20m-20 0 20-20`,'#b2ccdc',1.8)};
 const plug=(x,y,id,dx=16)=>{
  const open=off(id);
  line(`M${x} ${y-12}v6m-6 0h12M${x-6} ${y+6}h12m-6 0v6`,open?'#ffbf72':'#89bacc');
  if(!open)line(`M${x} ${y-6}v12`,'#c3e6f5');
  if(dx)legend(x+dx,y+6,id,dx<0?'end':'start',open?'#ffc187':'#c6d9e7');
 };
 const switchSym=(x,y,on,name)=>{
  line(`M${x} ${y+17}L${x+(on?0:-22)} ${y-17}`,on?'#79e3ec':'#9bb9ce');
  dot(x,y+17);dot(x,y-17);legend(x+13,y+6,name,'start');
 };
 const fuse=(x,y,key)=>{
  if(!off(key)){ink+=`<rect x="${x-9}" y="${y-19}" width="18" height="38" rx="2" fill="#152637" stroke="#9cbbd1" stroke-width="2"/>`;line(`M${x} ${y-19}v38`)}
  else {dot(x,y-19);dot(x,y+19)}
  legend(x+17,y+6,key,'start',off(key)?'#ffbf72':'#c6d9e7');
 };
 const end=(x,y)=>{line(`M${x-13} ${y}h26m-21 5h16m-11 5h6`)};
 const heading=(x,y,t)=>legend(x,y,t,'middle','#83dfed');
 let height=393,desc='';
 if(sheet===0){
  node('P',200,36);line('M59 36H341M59 36V76M200 36V78M341 36V78');heading(86,18,'Supply rail');
  fuse(59,95,'F4');line('M59 114V176');node('F',59,148);plug(59,188,'X1');line('M59 200V219');switchSym(59,236,s.brake,'S1');line('M59 253V313');node('S',59,308);
  [200,341].forEach((x,i)=>{
   switchSym(x,95,s.side,i?'S2b':'S2a');line(`M${x} 112V202M${x} 240V312`);node(i?'V':'U',x,155);fuse(x,221,i?'F9':'F8');node(i?'R':'L',x,308);
  });
  ['Stop','Left side','Right side'].forEach((t,i)=>heading([59,200,341][i],348,t));
  node('N',200,386);legend(169,392,'Battery negative','end');height=420;
  desc='S1 is the brake switch. S2a and S2b are separate contacts operated by the same light switch. Each fuse is rated at 10 A in this case.';
 }else if(sheet===1){
  node('S',200,32);node('L',46,32);node('R',354,32);
  line('M138 95V32H262V95M46 32V95M354 32V95');
  [[46,'LT','X2','5 W'],[138,'LS','X2','21 W'],[262,'RS','X3','21 W'],[354,'RT','X3','5 W']].forEach(([x,k,id,t])=>{
   plug(x,107,id);line(`M${x} 119V266`);node(k,x,156);bulb(x,219);legend(x,194,t);
  });
  line('M46 266H138M262 266H354M92 266V296M308 266V296M92 320V348H308V320');
  node('LE',92,266);node('RE',308,266);plug(92,308,'X2');plug(308,308,'X3');node('N',200,348);
  heading(92,75,'Left');heading(308,75,'Right');height=383;
  desc='Each rear unit has two filaments and one common return. The six local points are on the bulb-holder side of X2 and X3.';
 }else if(sheet===2){
  line('M43 36H145M43 36V280M145 36V280M249 36V93M249 117V280M354 36V280M43 280H354');node('L',94,36);node('S',249,36);node('R',354,36);
  plug(249,105,'X4');
  for(const [x,k,t,w] of [[43,'FL','L front',5],[145,'Q','Plate',5],[249,'H','High stop',16],[354,'FR','R front',5]]){
   heading(x,76,t);node(k,x,156);bulb(x,221);legend(x,200,w+' W');
  }
  node('N',200,280);height=318;desc='Position lamps at the front, rear number plate and high-mounted brake lamp. Their returns are idealised to N.';
 }else{
  [['S','6','Stop'],['L','7','Left tail'],['R','5','Right tail']].forEach(([k,n,t],i)=>{
   const x=[59,200,341][i];node(k,x,35);line(`M${x} 35V103M${x} 127V236M${x} 260V319`);plug(x,115,'X5');plug(x,248,'X6');
   node('A'+n,x,181);node('T'+n,x,319);heading(x,75,t);legend(x,360,'Pin '+n);
  });
  desc='X5 separates the accessory loom from the body. X6 separates the insert from the loom. A points are on the loom, T points on the detachable insert. Only the three relevant circuits are shown.';
 }
 const html=nodes.map(({k,x,y})=>{
  let state=p.kind==='A'?'':p.red===k&&p.black===k?'both':p.red===k?'red':p.black===k?'com':'';
  return `<button class="node ${state}" data-action="probe" data-id="${k}" aria-label="${k}, ${pins[k]}" aria-pressed="${!!state}" style="top:${100*y/height}%;left:${100*x/400}%"><span>${k}</span></button>`;
 }).join('');
 return `<div class="map"><svg viewBox="0 0 400 ${height}" role="img" aria-label="${sheets[sheet]} reference circuit. ${desc}">${ink}</svg>${html}</div><p class="small">${desc}</p>`;
}


export function traceReplay(code,model){
 const backwards=model.amps.K7<-.005,active=Math.abs(model.amps.K7)>.005;
 const wire=backwards?'M271 66H49':'M49 66H271';
 const amp=(n)=>Math.abs(n).toFixed(2);
 const flow=!active?'No transfer':backwards?'6 to 7':'7 to 6';
 const word=!active?'There is no transfer of current between the feeds in this state.':backwards?'The brake feed also supplies left position lamps and plate illumination.':code===2?'The left position feed powers the stop lamps through the insert.':'Both feeds are powered. Their voltage difference still drives a smaller current through the bridge.';
 return `<div class="stack traceback">
 <div class="labelrow"><h3>Current replay</h3><span class="eyebrow">Before repair</span></div>
 <p class="small">Use the sidelights and brake above to replay the original circuit with all components fitted.</p>
 <svg viewBox="0 0 320 152" role="img" aria-label="Before repair. ${flow}. ${amp(model.amps.K7)} amps.">
  <g font-family="sans-serif" font-size="14" text-anchor="middle" fill="#b5cedf">
  <text x="50" y="23">Left side</text><text x="270" y="23">Stop</text>
  <text x="160" y="25" fill="#ffcf89">${flow}</text></g>
  <path d="M50 66H270" stroke="#544b44" stroke-width="7"/>
  ${active?`<path d="${wire}" class="stream" stroke="#ffc77f" fill="none" stroke-width="3" stroke-linecap="round"/>
  <path d="M${backwards?165:155} 59l${backwards?-9:9} 7 ${backwards?9:-9} 7" stroke="#fff2dc" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="3"/>`:''}
  <g fill="#143244" stroke="#86ddef" stroke-width="1.7"><circle cx="50" cy="66" r="22"/><circle cx="270" cy="66" r="22"/></g>
  <g font-family="monospace" text-anchor="middle" fill="#dcf7ff" font-size="16">
   <text x="50" y="72">T7</text><text x="270" y="72">T6</text>
   <text x="50" y="116">${model.volts.T7.toFixed(2)} V</text><text x="270" y="116">${model.volts.T6.toFixed(2)} V</text>
   <text x="160" y="105" fill="#ffd394" font-size="19">${amp(model.amps.K7)} A</text>
  </g>
  <text x="160" y="138" fill="#9debf0" font-family="sans-serif" text-anchor="middle" font-size="14">After repair · 0.00 A between feeds</text>
 </svg>
 <p class="small">${word}</p>
 </div>`;
}

