// Trace Method • Bay 17. All values are parameters of this fictional vehicle.
export const actual='unit';
export const ids=['F4','F8','F9','X1','X2','X3','X4','X5','X6'];
export const parts={
 F4:'Stop lamps', F8:'Left position', F9:'Right position', X1:'Pedal switch',X2:'Left rear cluster',X3:'Right rear cluster',X4:'High stop lamp',X5:'Rear accessory loom',X6:'Socket insert'
};
export const jobs={
 switch:['Pedal switch','Renew switch and set its rest position.'],
 carrier:['Left lamp holder','Renew the holder and fit the correct twin-filament bulb.'],
 body:['Rear body loom','Restore separation of the stop and position feeds in the body loom.'],
 earth:['Left earth point','Renew the return terminal and restore the earth connection.'],
 unit:['Socket insert','Renew the detachable contact insert at X6.'],
 spur:['Accessory loom','Renew the cable between X5 and X6.'],
 right:['Right lamp holder','Renew the holder and fit the correct twin-filament bulb.']
};
export const baseline=()=>({power:true,brake:false,side:false,open:[]});
export const pins={
 N:'Battery negative',P:'Supply rail',F:'F4 output',S:'Stop bus',U:'F8 input',L:'Left position bus',V:'F9 input',R:'Right position bus',
 LS:'Left stop terminal',LT:'Left tail terminal',LE:'Left holder earth',RS:'Right stop terminal',RT:'Right tail terminal',RE:'Right holder earth',
 H:'High stop feed',FL:'Left front position',FR:'Right front position',Q:'Plate lamp',
 A6:'Loom · stop',A7:'Loom · left tail',A5:'Loom · right tail',T6:'Insert · pin 6',T7:'Insert · pin 7',T5:'Insert · pin 5'
};
export const clips={
 rail:'Supply into fusebox',F4:'F4 · toward pedal',F8:'F8 · toward left lamps',F9:'F9 · toward right lamps',
 SL:'Stop bus to left bulb',SR:'Stop bus to right bulb',CH:'Stop bus to high stop',LL:'Left position to rear bulb',RR:'Right position to rear bulb',
 EL:'Left holder to earth',ER:'Right holder to earth',
 J6:'Stop bus to loom',J7:'Left position to loom',J5:'Right position to loom',
 K6:'Loom to pin 6',K7:'Loom to pin 7',K5:'Loom to pin 5'
};
const keys=Object.keys(pins);
const at=Object.fromEntries(keys.map((n,i)=>[n,i]));
const N=keys.length, EMF=12.65;
const rated={ls:21,lt:5,rs:21,rt:5,high:16,fl:5,fr:5,plate:5};
export function topology(s,defect=actual){
 const edges=[];
 const add=(key,a,b,r,w=0)=>edges.push({key,a,b,i:at[a],j:at[b],r,w});
 const closed=k=>!s.open.includes(k);
 if(closed('F4'))add('F4','P','F',.022);
 if(closed('X1')&&(s.brake||defect==='switch'))add('pedal','F','S',.057);
 if(s.side){add('SWL','P','U',.054);add('SWR','P','V',.054)}
 if(closed('F8'))add('F8','U','L',.023);
 if(closed('F9'))add('F9','V','R',.023);
 if(closed('X2')){add('SL','S','LS',.063);add('LL','L','LT',.06);add('EL','LE','N',defect==='earth'?8.5:.039)}
 if(closed('X3')){add('SR','S','RS',.061);add('RR','R','RT',.06);add('ER','RE','N',.04)}
 if(closed('X4'))add('CH','S','H',.091);
 add('FLfeed','L','FL',.067);add('FRfeed','R','FR',.065);add('platefeed','L','Q',.082);
 for(const [name,a,b] of [['ls','LS','LE'],['lt','LT','LE'],['rs','RS','RE'],['rt','RT','RE'],['high','H','N'],['fl','FL','N'],['fr','FR','N'],['plate','Q','N']]){
  add(name,a,b,0,rated[name]);
 }
 for(const [num,bus] of [['6','S'],['7','L'],['5','R']]){
  if(closed('X5'))add('J'+num,bus,'A'+num,.045);
  if(closed('X6'))add('K'+num,'A'+num,'T'+num,.035);
 }
 const damage={carrier:['LS','LT'],right:['RS','RT'],body:['L','S'],unit:['T6','T7'],spur:['A6','A7']};
 if(damage[defect])add('internal',...damage[defect],defect==='spur'?.15:.08);
 return edges;
}
// Resistive graph. An open segment has no fictitious leakage path to earth.
function connected(edges,start){
 const reached=new Set([start]);
 let old=0;
 while(reached.size!==old){
  old=reached.size;
  for(const e of edges){
   if(reached.has(e.i))reached.add(e.j);
   if(reached.has(e.j))reached.add(e.i);
  }
 }
 return reached;
}
const matrix=()=>Array.from({length:N},()=>new Float64Array(N+1));
function stamp(M,i,j,g,q=0){
 M[i][i]+=g;M[j][j]+=g;M[i][j]-=g;M[j][i]-=g;M[i][N]-=q;M[j][N]+=q;
}
function solve(M,ground,reached){
 for(let k=0;k<N;k++)if(k===ground||!reached.has(k)){M[k].fill(0);M[k][k]=1}
 for(let k=0;k<N;k++){
  const pivot=M[k][k];
  if(Math.abs(pivot)<1e-12)throw new Error('Unreferenced measurement');
  for(let i=k+1;i<N;i++){
   const t=M[i][k]/pivot;if(!t)continue;
   for(let j=k+1;j<=N;j++)M[i][j]-=t*M[k][j];
  }
 }
 const v=new Float64Array(N);
 for(let i=N-1;i>=0;i--){
  let y=M[i][N];
  for(let j=i+1;j<N;j++)y-=M[i][j]*v[j];
  v[i]=y/M[i][i];
 }
 return v;
}
// A regularised tungsten-filament approximation, finite cold resistance, steady state only.
function lamp(w,d){
 const z=(d/12)**2,c=.004**2;
 const g=w/144*((1+c)/(z+c))**.225;
 return [d*g,g*(1-.45*z/(z+c))];
}
export function resistance(edges,a,b){
 const i=at[a],j=at[b];
 if(i===j)return 0;
 const reach=connected(edges,j);
 if(!reach.has(i))return Infinity;
 const M=matrix();
 for(const e of edges)stamp(M,e.i,e.j,e.w?lamp(e.w,0)[1]:1/e.r);
 M[i][N]=1;
 return solve(M,j,reach)[i];
}
export function circuit(s,defect=actual){
 const edges=topology(s,defect), reach=connected(edges,at.N);
 if(s.power)for(const n of connected(edges,at.P))reach.add(n);
 const rin=.033;
 let v=new Float64Array(N),error=0;
 for(let pass=0;pass<24;pass++){
  const M=matrix();
  if(s.power){M[at.P][at.P]+=1/rin;M[at.P][N]+=EMF/rin}
  for(const e of edges){
   if(e.w){
    const d=v[e.i]-v[e.j], [i,g]=lamp(e.w,d);
    stamp(M,e.i,e.j,g,i-g*d);
   }else stamp(M,e.i,e.j,1/e.r);
  }
  const next=solve(M,at.N,reach);
  error=Math.max(...next.map((t,i)=>Math.abs(t-v[i])));
  v=next;
  if(error<1e-10)break;
 }
 if(error>1e-7)throw Error('Operating point did not settle');
 const volts=Object.fromEntries(keys.map((k,i)=>[k,reach.has(i)?v[i]:null]));
 const amps={rail:s.power?(EMF-v[at.P])/rin:0};
 const glow={},watts={};
 for(const e of edges){
  const d=v[e.i]-v[e.j];
  amps[e.key]=e.w?lamp(e.w,d)[0]:d/e.r;
  if(e.w){glow[e.key]=(Math.abs(d)/12)**3.5;watts[e.key]=d*amps[e.key]}
 }
 const left=glow.ls+.19*glow.lt,right=glow.rs+.19*glow.rt;
 const levels=[left,right,glow.high,glow.fl,glow.fr,glow.plate];
 const labels=levels.map((n,i)=>n<.012?'Off':i>=2?n>=.48?'On':'Dim':n>=.56?'Bright':n>.3?'Mid':'Low');
 return {volts,amps,glow,levels,labels,watts,edges,reach};
}
export function reading(s,probe,d=actual,c=circuit(s,d)){
 const {kind,red,black,wire}=probe;
 if(kind==='A')return {n:c.amps[wire]||0,u:'A'};
 if(kind==='Ω'){
  if(s.power)return {block:'Isolate the supply to use Ω mode.',u:'Ω'};
  return {n:resistance(c.edges,red,black),u:'Ω'};
 }
 if(red===black)return {n:0,u:'V'};
 if(c.volts[red]===null||c.volts[black]===null){
  if(!connected(c.edges,at[red]).has(at[black]))return {block:'Floating point. No defined reference.',u:'V'};
 }
 return {n:(c.volts[red]||0)-(c.volts[black]||0),u:'V'};
}
export const numberOf=r=>r.block?'—':!Number.isFinite(r.n)?'OL':(Math.abs(r.n)<.005?0:r.n).toFixed(2).replace('-','−');
export const val=r=>numberOf(r)+(r.block||!Number.isFinite(r.n)?'':' '+r.u);
export const equivalent=(a,b)=>{
 if(a.block||b.block)return a.block===b.block;
 if(!Number.isFinite(a.n)||!Number.isFinite(b.n))return a.n===b.n;
 return Math.abs(a.n-b.n)<({V:.10,A:.09,'Ω':.05})[a.u];
};
export const loadKey=s=>Number(s.side)*2+Number(s.brake);
export const loads=['All off','Brake only','Sidelights only','Both on'];
export const identical=(x,y)=>x.labels.join()===y.labels.join();
export const actions=Object.keys(jobs);
export const fmtState=s=>(s.power?'':'Isolated · ')+loads[loadKey(s)]+(s.open.length?' · '+[...s.open].sort().join(', ')+' open':' · All fitted');
export const pointName=p=>p.kind==='A'?clips[p.wire]:p.red+' to '+p.black;
export const clean=(state)=>state.power&&!state.open.length;
export function evidenceItem(state,probe=null,model=actual){
 const s=structuredClone(state),p=probe?structuredClone(probe):null;
 const c=circuit(s,model),r=p?reading(s,p,model,c):null;
 if(r?.block)return null;
 const id=[s.power,loadKey(s),[...s.open].sort().join('.'),p?p.kind+pointName(p):'view',model==='ok'].join('|');
 const sameAs=d=>p?equivalent(r,reading(s,p,d)):identical(c,circuit(s,d));
 const possible=[...actions,'ok'].filter(sameAs);
 const repeatable=!!(p&&s.power&&!reading(s,p,'ok').block);
 return {id,s,p,repeatable,result:r?val(r):c.labels.join(' · '),labels:c.labels,possible,abnormal:!possible.includes('ok')};
}
export function review(entries){
 const data=entries.filter(x=>x.possible?.length);
 const remaining=[...actions,'ok'].filter(d=>data.every(e=>e.possible.includes(d)));
 const seen=data.filter(x=>!x.p&&clean(x.s)&&x.abnormal);
 const metered=data.filter(x=>x.repeatable&&x.abnormal);
 const isolated=data.some(x=>x.s.open.length&&(
    (x.p?.kind==='Ω'&&!x.s.power&&x.abnormal)||
    (x.s.power&&seen.some(a=>loadKey(a.s)===loadKey(x.s))&&
     ((!x.p&&!x.abnormal)||(x.p&&!x.abnormal&&metered.some(b=>b.p.kind===x.p.kind&&pointName(b.p)===pointName(x.p)&&loadKey(b.s)===loadKey(x.s)))))
 ));
 const one=remaining.length===1&&remaining[0]!=='ok';
 return {seen:!!seen.length,metered:!!metered.length,isolated,one,remaining,ready:!!(seen.length&&metered.length&&isolated&&one)};
}
export function service(entries,choice){
 const status=review(entries);
 if(!status.ready||!actions.includes(choice))return 'blocked';
 if(!status.remaining.includes(choice))return 'unsupported';
 return 'accepted';
}
export function verify(s,defect){
 if(!clean(s))return {ok:false,why:'Reconnect the supply and refit all fuses and plugs first.'};
 const measured=circuit(s,defect),normal=circuit(s,'ok');
 const agrees=identical(measured,normal)&&Object.keys(normal.glow).every(k=>Math.abs(normal.glow[k]-measured.glow[k])<.005);
 return {ok:agrees,why:agrees?'Lamp outputs match the control requests.':'Lamp outputs still disagree with the control requests.'};
}

