(()=>{
const q=(s,root=document)=>root.querySelector(s), qa=(s,root=document)=>[...root.querySelectorAll(s)];
const state={project:'hsbc',arch:'after',stage:1,task:'text',vram:8,research:'claim',claim:0};
const styles=()=>getComputedStyle(document.documentElement), dark=()=>document.documentElement.dataset.theme==='dark';
const paintParticles=createParticlePainter();
function setTheme(theme){document.documentElement.dataset.theme=theme;q('#theme').textContent=theme==='dark'?'Light theme':'Dark theme';q('#theme').setAttribute('aria-label','Switch to '+(theme==='dark'?'light':'dark')+' theme');drawBackground();drawScene();}
function drawBackground(){
  const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio,1.5);
  const palette={paper:styles().getPropertyValue('--paper').trim(),ink:styles().getPropertyValue('--ink').trim(),dark:dark()};
  const s={w,h,s:scrollY,t:0,mobile:w<=680,p:{dx:0,dy:0,x:0,y:0,active:0}};
  for(const id of ['field','dust']){
    const canvas=q('#'+id);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    const ctx=canvas.getContext('2d');if(!ctx)continue;ctx.setTransform(dpr,0,0,dpr,0,0);
    if(id==='field'){ctx.fillStyle=palette.paper;ctx.fillRect(0,0,w,h);ctx.globalAlpha=.80;renderCorridorGrid(ctx,s,palette);}
    else paintParticles(ctx,corridorParticles(corridorCamera(s),s),palette,(x,y)=>x>w*.07&&x<w*.94&&y>60?.47:1);
  }
}
function setPressed(selector, key, value){qa(selector).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[key]===String(value))))}
function selectProject(project){state.project=project;setPressed('[data-project]','project',project);qa('.panel').forEach(p=>p.hidden=p.id!==project);drawScene();}
qa('[data-project]').forEach(b=>b.addEventListener('click',()=>selectProject(b.dataset.project)));
q('#theme').addEventListener('click',()=>setTheme(dark()?'light':'dark'));
qa('[data-arch]').forEach(b=>b.addEventListener('click',()=>{state.arch=b.dataset.arch;updateHSBC();}));
qa('[data-stage]').forEach(b=>b.addEventListener('click',()=>{state.stage=Number(b.dataset.stage);updateHSBC();}));
q('#trace-next').addEventListener('click',()=>{state.stage=(state.stage+1)%4;updateHSBC();});
q('#task').addEventListener('change',e=>{state.task=e.target.value;updateControla()});
qa('[data-vram]').forEach(b=>b.addEventListener('click',()=>{state.vram=Number(b.dataset.vram);updateControla()}));
qa('[data-research]').forEach(b=>b.addEventListener('click',()=>{state.research=b.dataset.research;updateScholar()}));
qa('[data-claim]').forEach(b=>b.addEventListener('click',()=>{state.claim=Number(b.dataset.claim);state.research='claim';updateScholar()}));
const text=(id,value)=>q('#'+id).textContent=value;
function updateHSBC(){
 const after=state.arch==='after';
 setPressed('[data-arch]','arch',state.arch);setPressed('[data-stage]','stage',state.stage);
 text('hsbc-scene-label',after?'8 independent processes, 8 vCPU VM':'1 active core, 32 vCPU VM');
 text('hsbc-capacity',after?'140–160':'20');text('hsbc-vms',after?'~15':'80+');text('hsbc-cost',after?'$8K':'$118K');text('hsbc-cost-label',after?'Projected monthly compute cost':'Original monthly compute cost');
 const details=[
  ['Distribute incoming SIP sessions','The SIP proxy routes session traffic into the media processing VM. The highlighted path shows ingress and worker distribution.','SIP / RTP'],
  after?['One independent process per core','Eight CPU-pinned instances run asyncio and uvloop; session coroutines stay in their owning process.','8 of 8 cores active']:['One interpreter becomes the limit','A single Python process and GIL-bound threading kept the original VM limited to 20 calls, even though total CPU utilisation was low.','1 of 32 cores active'],
  ['Processing follows the media stream','Audio reaches the STT service and the LLM summarisation stage. The orange path shows the selected call stage, not a measured packet replay.',after?'<2 s speech-to-screen latency':'Original pipeline'],
  after?['Correlate evidence across services','A correlator links service logs to the same call so a failure can be traced across the pipeline.','250K+ log lines']:['Manual incident reconstruction','Before the correlator, failure analysis required engineers to reconstruct logs across separate services.','1–2 hours original MTTR']
 ][state.stage];
 text('hsbc-detail-title',details[0]);text('hsbc-detail',details[1]);text('hsbc-result',details[2]);if(state.project==='hsbc')drawScene();
}
const candidates=[
 {name:'Compact text',mem:4,types:['text','reason'],priority:1},
 {name:'Large text',mem:12,types:['text','reason'],priority:2},
 {name:'Speech model',mem:6,types:['speech'],priority:1},
 {name:'Vision model',mem:8,types:['vision'],priority:1}
];
function route(){
 const fit=candidates.filter(c=>c.types.includes(state.task)&&c.mem<=state.vram);
 const chosen=[...fit].sort((a,b)=>state.task==='reason'?b.priority-a.priority:a.mem-b.mem)[0]??null;
 return {fit,chosen,states:candidates.map(c=>c===chosen?'selected':!c.types.includes(state.task)?'capability':c.mem>state.vram?'memory':'eligible')};
}
function updateControla(){
 const {fit,chosen,states}=route();setPressed('[data-vram]','vram',state.vram);
 text('routing-decision',chosen?'Dispatch to '+chosen.name:'No compatible profile fits — queue the request');
 const list=q('#candidate-list');list.replaceChildren();
 candidates.forEach((c,i)=>{
  const d=document.createElement('div');d.className='candidate';d.dataset.state=states[i];
  const title=document.createElement('strong');title.textContent=c.name+' / '+c.mem+' GB';
  const status=document.createElement('span');status.textContent=({selected:'Selected',capability:'Task mismatch',memory:'Insufficient VRAM',eligible:'Eligible, not selected'})[states[i]];
  d.append(title,status);list.append(d);
 });
 text('route-title',chosen?'Capability and VRAM filtering':'Do not dispatch an incompatible request');
 text('route-detail',chosen?'The fixture first filters by modality and available VRAM. It selects a compact fit for ordinary text, or prefers the larger eligible profile for reasoning. The production scorer uses additional contextual signals.':'No candidate in this illustrative set satisfies both constraints. The preview queues instead of routing to an incompatible model; increase the budget or select another task.');
 text('route-result',fit.length+' eligible '+(fit.length===1?'candidate':'candidates'));if(state.project==='controla')drawScene();
}
function updateScholar(){
 const conflict=state.research==='conflict',letter=state.claim?'B':'A';
 setPressed('[data-research]','research',state.research);qa('[data-claim]').forEach(b=>b.setAttribute('aria-pressed',String(conflict||Number(b.dataset.claim)===state.claim)));
 text('scholar-scene-label',conflict?'Two source-bound claims → Contradiction report':'Source '+letter+' → Claim '+letter+' → Evidence trail');
 text('scholar-detail-title',conflict?'Expose conflicting evidence':'Follow the evidence binding');
 text('scholar-detail',conflict?'Both synthetic statements refer to equivalent conditions but point in opposite directions. The contradiction stage preserves both source references; it flags a disagreement rather than silently merging it.':'Claim '+letter+' remains linked to its source chunk and the deterministic extraction stage. Follow the highlighted route to see where its provenance is preserved.');
 text('scholar-result',conflict?'Polarity disagreement':'Claim '+letter+' → source '+letter);
 if(state.project==='scholaros')drawScene();
}
// Original orthographic illustrations. Orange paths use the same state as text.
function renderer(canvas){
 const c=canvas.getContext('2d');if(!c)return null;
 const dpr=Math.min(devicePixelRatio,2),w=900,h=390;canvas.width=w*dpr;canvas.height=h*dpr;c.setTransform(dpr,0,0,dpr,0,0);
 c.clearRect(0,0,w,h);c.lineJoin='round';c.lineCap='round';
 const pal=dark()?{ink:'#f4f4ec',muted:'#aab1a8',line:'#626b63',top:'#444d47',front:'#202724',side:'#2d3530',pad:'#161c19',plate:'#59625c',light:'#c0c4bb',black:'#111613',active:'#f25413',route:'#ffa279',dim:'#758079',shadow:'#040605'}:{ink:'#212622',muted:'#545d54',line:'#6f796f',top:'#5a645e',front:'#303b34',side:'#414d45',pad:'#26332b',plate:'#a9b0a7',light:'#e3e6dc',black:'#28322b',active:'#e84808',route:'#a33b0b',dim:'#6b756d',shadow:'#576158'};
 const project=(x,y,z=0)=>[306+x*.86-y*.72,59+x*.31+y*.36-z];
 function path(points,color,width=1,dash=[]){c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([])}
 function poly(points,fill,stroke,width=.7){c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
 function lighten(hex,k=0){const n=hex.replace('#','').match(/../g).map(v=>parseInt(v,16));return '#'+n.map(v=>Math.max(0,Math.min(255,Math.round(v+k))).toString(16).padStart(2,'0')).join('')}
 function box(x,y,z,W,D,H,fill=pal.top,edge=pal.line){
  const a=project(x,y,z+H),b=project(x+W,y,z+H),d=project(x,y+D,z+H),e=project(x+W,y+D,z+H);
  poly([d,e,project(x+W,y+D,z),project(x,y+D,z)],lighten(fill,-45),edge,.7);
  poly([b,e,project(x+W,y+D,z),project(x+W,y,z)],lighten(fill,-27),edge,.7);
  const g=c.createLinearGradient(a[0],a[1],e[0],e[1]);g.addColorStop(0,lighten(fill,16));g.addColorStop(1,lighten(fill,-8));
  poly([a,b,e,d],g,edge,.75);path([d,a,b],lighten(fill,33),.9);
 }
 function via(x,y,z,r=3){const p=project(x,y,z);c.beginPath();c.ellipse(p[0],p[1],r,r*.58,0,0,Math.PI*2);c.fillStyle=pal.light;c.fill();c.strokeStyle=pal.black;c.lineWidth=.9;c.stroke()}
 function wire(points,selected=false,width=2){const projected=points.map(p=>project(...p));path(projected,selected?pal.route:pal.line,selected?width+1:width);if(selected){const last=projected[projected.length-1];c.beginPath();c.arc(...last,3.5,0,Math.PI*2);c.fillStyle=pal.active;c.fill()}}
 function screenText(x,y,content,color=pal.ink,size=16,weight=500,align='left'){c.fillStyle=color;c.font=weight+' '+size+'px Geist,Arial';c.textAlign=align;c.textBaseline='middle';c.fillText(content,x,y)}
 function callout(x,y,anchor,label,selected=false,align='left'){
  const p=project(...anchor),endX=align==='right'?x-4:x+4;
  path([p,[p[0],y+16],[endX,y+16]],selected?pal.route:pal.line,selected?2:1);
  c.beginPath();c.arc(...p,selected?4:3,0,Math.PI*2);c.fillStyle=selected?pal.active:pal.light;c.fill();
  screenText(x,y,label,selected?pal.route:pal.ink,15,600,align)
 }
 function board(){
  c.save();c.globalAlpha=.2;const s=project(315,142,-19);c.beginPath();c.ellipse(s[0],s[1]+15,303,83,.08,0,Math.PI*2);c.fillStyle=pal.shadow;c.filter='blur(12px)';c.fill();c.restore();
  box(0,0,-7,660,280,13,pal.top,pal.line);box(9,9,6,642,262,2,pal.pad,pal.line);
  for(let i=0;i<4;i++)via(i%2?645:15,i<2?16:264,8,4);
  for(let x=30;x<640;x+=20){wire([[x,18,8],[x,24,8]],false,.65);wire([[x,254,8],[x,261,8]],false,.65)}
 }
 function module(x,y,W,D,H,active=false){
   box(x-5,y-5,8,W+10,D+10,5,pal.plate,pal.line);
   box(x,y,13,W,D,H,active?pal.active:pal.top,active?pal.route:pal.line);
   const top=13+H;
   for(let i=8;i<W-5;i+=11){wire([[x+i,y-6,11],[x+i,y,13]],false,1);wire([[x+i,y+D,13],[x+i,y+D+6,11]],false,1)}
   via(x+7,y+7,top,2.4);via(x+W-7,y+D-7,top,2.4);
 }
 function chip(x,y,W,D,H,active){box(x,y,13,W,D,H,active?pal.active:pal.top,active?pal.route:pal.line);box(x+3,y+3,13+H,W-6,D-6,2,active?lighten(pal.active,28):pal.plate);for(let i=5;i<W-2;i+=8)wire([[x+i,y-2,13],[x+i,y,13]],active,1)}
 return {c,pal,project,box,via,wire,screenText,callout,board,module,chip,path,poly};
}
function drawHsbc(canvas){
 const r=renderer(canvas);if(!r)return;const {pal,board,module,chip,box,wire,callout,screenText}=r;const after=state.arch==='after',st=state.stage;
 board();
 wire([[18,137,8],[90,137,8],[155,137,8],[176,137,8]],st===0,2);
 wire([[155,137,8],[155,35,8],[186,35,8]],st===0,1.6);
 const xs=after?4:8,ys=after?2:4,cw=after?52:26,cd=after?58:26,dx=after?62:35,dy=after?71:36,ox=after?190:176,oy=after?65:51;
 for(let j=0;j<ys;j++)for(let i=0;i<xs;i++){
  const x=ox+i*dx,y=oy+j*dy;
  const act=after||i===0&&j===0;
  wire([[155,137,8],[155,y+cd/2,8],[x-5,y+cd/2,8]],act&&(st===0||st===1),1);
  wire([[x+cw,y+cd/2,8],[465,y+cd/2,8],[465,110,8]],act&&st===2,1);
 }
 wire([[465,110,8],[514,110,8],[514,69,8]],st===2,2.1);
 wire([[465,110,8],[465,218,8],[547,218,8]],st===3,2);
 module(38,95,90,76,26,st===0);
 for(let i=0;i<4;i++)box(43+i*20,160,10,14,10,9,pal.black);
 box(165,41,8,291,156,5,pal.plate,pal.line);
 for(let j=0;j<ys;j++)for(let i=0;i<xs;i++)chip(ox+i*dx,oy+j*dy,cw,cd,after?13:9,after||i===0&&j===0);
 module(500,32,125,78,35,st===2);
 for(let i=0;i<8;i++)box(510+i*13,41,48,7,55,5,st===2?pal.active:pal.plate);
 module(510,164,111,61,23,st===3);
 for(let i=0;i<5;i++)box(519+i*17,176,36,10,33,4,st===3?pal.active:pal.light);
 callout(44,56,[85,110,39],'SIP proxy',st===0);
 callout(410,24,[321,100,32],after?'8 pinned workers':'32 cores / 1 active',st===1,'center');
 callout(838,83,[560,68,54],'STT + LLM',st===2,'right');
 callout(848,315,[565,205,39],'Log correlation',st===3,'right');
 screenText(35,347,after?'Refactored VM':'Original VM',pal.ink,18,600);
 screenText(35,368,after?'One isolated event loop per core':'Single process / shared interpreter',pal.muted,13);
}
function drawControla(canvas){
 const r=renderer(canvas);if(!r)return;const{c,pal,path,screenText}=r;const {chosen,states}=route();
 const surface=dark()?'#252b27':'#f1f2ed';
 const node=(x,y,w,h,selected=false)=>{c.fillStyle=surface;c.strokeStyle=selected?pal.route:pal.line;c.lineWidth=selected?2:1;c.beginPath();c.roundRect(x,y,w,h,5);c.fill();c.stroke()};
 const lamp=(x,y,selected)=>{c.beginPath();c.arc(x,y,4,0,Math.PI*2);c.fillStyle=selected?pal.active:pal.line;c.fill()};
 const types={text:'Text generation',reason:'Reasoning',speech:'Speech to text',vision:'Vision'};
 screenText(25,28,'REQUEST',pal.muted,13,600);screenText(226,28,'FILTER AND SCORE',pal.muted,13,600);screenText(579,28,'AVAILABLE PROFILES',pal.muted,13,600);
 path([[183,191],[225,191]],pal.route,2.5);
 path([[410,191],[500,191]],pal.route,2.5);
 candidates.forEach((v,i)=>{const active=states[i]==='selected',eligible=states[i]==='eligible'||active,y=53+i*82;
   path([[500,191],[500,y+34],[578,y+34]],active?pal.route:pal.line,active?3:1.2,eligible?[]:[4,5]);
   node(579,y,296,68,active);lamp(594,y+17,active);
   screenText(608,y+17,v.name,pal.ink,16,600);screenText(858,y+17,v.mem+' GB',pal.muted,14,500,'right');
   c.fillStyle=pal.line;c.fillRect(595,y+34,190,5);c.fillStyle=eligible?pal.route:pal.dim;c.fillRect(595,y+34,190*Math.min(v.mem/16,1),5);
   const xx=595+190*state.vram/16;path([[xx,y+29],[xx,y+44]],pal.ink,1.5);
   screenText(595,y+55,({selected:'Selected',eligible:'Eligible',capability:'Task mismatch',memory:'Insufficient VRAM'})[states[i]],active?pal.route:pal.muted,13,500);
 });
 node(25,142,158,97,true);screenText(41,166,types[state.task],pal.ink,17,600);screenText(41,192,'VRAM budget',pal.muted,13);screenText(41,218,state.vram+' GB',pal.route,22,600);
 node(225,95,185,193,true);
 screenText(243,118,'Modality',pal.ink,17,600);screenText(243,140,'Filter capabilities',pal.muted,13);
 path([[242,155],[393,155]],pal.line,1);screenText(243,178,'Memory',pal.ink,17,600);screenText(243,200,'Require fit in VRAM',pal.muted,13);
 path([[242,215],[393,215]],pal.line,1);screenText(243,238,'Dispatch',pal.ink,17,600);screenText(243,260,chosen?'Rank eligible profiles':'Hold in queue',pal.route,13,600);
 lamp(500,191,!!chosen);screenText(25,335,chosen?'Route selected':'No eligible route',pal.ink,18,600);screenText(25,357,chosen?'Solid orange: selected path':'No compatible candidate',pal.muted,14);
}
function drawScholar(canvas){
 const r=renderer(canvas);if(!r)return;const {c,pal,poly,path,screenText}=r;
 const cf=state.research==='conflict',a=cf||state.claim===0,b=cf||state.claim===1;
 const page=dark()?'#dddcd3':'#f9f9f3', pageInk='#222922', pageMuted='#687168';
 const paper=(x,y,w,h,depth,active)=>{for(let i=depth;i>=0;i--)poly([[x+7*i,y+5*i],[x+w+7*i,y+5*i],[x+w+7*i,y+h+5*i],[x+7*i,y+h+5*i]],i?pageMuted:page,active&&i===0?pal.route:pal.line,active&&i===0?2:1);poly([[x+w-16,y],[x+w,y+16],[x+w-16,y+16]],'#b3b6ac',pageMuted,.5)};
 const line=(x,y,w,marked=false)=>{c.fillStyle=marked?'#efa276':'#9a9f95';c.fillRect(x,y,w,marked?7:2.2)};
 const link=(pts,active)=>path(pts,active?pal.route:pal.line,active?2.6:1.1,active?[]:[5,5]);
 screenText(26,24,'SOURCE DOCUMENTS',pal.muted,13,600);screenText(321,24,'EXTRACTED CLAIMS',pal.muted,13,600);screenText(646,24,'EVIDENCE REPORT',pal.muted,13,600);
 [[57,a,'A'],[213,b,'B']].forEach(([y,active,letter])=>{
   link([[192,y+59],[258,y+59],[258,y+48],[320,y+48]],active);
   link([[529,y+48],[580,y+48],[580,188],[646,188]],active);
   paper(26,y,166,114,2,active);screenText(40,y+19,'Source '+letter,pageInk,15,600);
   for(let i=0;i<5;i++)line(40,y+39+i*12,126-i%3*17,active&&i===2);
   paper(320,y+8,209,96,0,active);screenText(334,y+26,'Claim '+letter+'  ·  chunk '+letter,pageInk,15,600);
   screenText(334,y+50,letter==='A'?'Reduces queue delay':'Does not reduce delay',pageInk,14,600);
   line(334,y+68,158,active);screenText(334,y+88,'Source '+letter+'  /  bound evidence',pageMuted,12,500);
 });
 paper(646,101,226,175,3,true);
 screenText(660,125,cf?'Contradiction report':'Provenance report',pageInk,17,600);
 line(660,144,185);screenText(660,165,cf?'Claim A  ↔  Claim B':('Claim '+(a?'A':'B')+'  →  Source '+(a?'A':'B')),pageInk,15,600);
 screenText(660,190,cf?'Opposing statements':'Evidence preserved',pageInk,14);line(660,208,177,cf);line(660,221,162);line(660,233,171);
 screenText(660,255,cf?'Flag for inspection':'Trace to source chunk',pageMuted,13,600);
 screenText(26,357,cf?'Two independent evidence trails converge':'Trace the selected claim back to its source',pal.ink,17,600);
 screenText(26,378,'Illustrative research example',pal.muted,13);
}
function drawScene(){const canvas=q('#'+state.project+'-canvas');if(!canvas)return;({hsbc:drawHsbc,controla:drawControla,scholaros:drawScholar})[state.project](canvas)}
let pending=false;function backgroundOnScroll(){if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;drawBackground()})}}
window.addEventListener('resize',()=>{drawBackground();drawScene()});window.addEventListener('scroll',backgroundOnScroll,{passive:true});
document.fonts.ready.then(()=>{updateHSBC();updateControla();updateScholar();setTheme(dark()?'dark':'light');});
})();
