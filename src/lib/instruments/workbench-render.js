import {route,candidates,readState} from './workbench-data.js';
import {compactWorkbench} from './workbench-compact.js';
const sceneLabels=new WeakMap();
export const workbenchLabels=canvas=>sceneLabels.get(canvas)??[];
const dark=()=>document.documentElement.dataset.theme==='dark';
function renderer(canvas){
 const c=canvas.getContext('2d');if(!c)return null;
 const w=900,h=390;
 const labels=[];sceneLabels.set(canvas,labels);
 // Preserve the scene's intrinsic coordinates while matching the wider reader
 // and its device pixel ratio. Never upscale a low-resolution diagram.
 const scale=Math.min(3,Math.max(1,(canvas.getBoundingClientRect().width||w)/w*(devicePixelRatio||1)));
 const width=Math.round(w*scale),height=Math.round(h*scale);
 if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height;
 // Reset drawing state without replacing an identically sized backing store.
 if(typeof c.reset==='function')c.reset();else{c.globalAlpha=1;c.globalCompositeOperation='source-over';c.filter='none';c.setLineDash([]);c.shadowBlur=0;}
 c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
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
 function screenText(x,y,content,color=pal.ink,size=16,weight=500,align='left'){if(!canvas.dataset.artworkOnly){c.fillStyle=color;c.font=weight+' '+size+'px Geist,Arial';c.textAlign=align;c.textBaseline='middle';c.fillText(content,x,y)}if(content&&!labels.includes(String(content)))labels.push(String(content))}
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
function drawHsbc(canvas,state){
 const r=renderer(canvas);if(!r)return;const {pal,board,module,chip,box,wire,callout,screenText}=r;const after=state.arch==='after',st=Number(state.stage);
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
function drawControla(canvas,state){
 const r=renderer(canvas);if(!r)return;const{c,pal,path,screenText}=r;const {chosen,states}=route(state);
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
   const xx=595+190*Number(state.vram)/16;path([[xx,y+29],[xx,y+44]],pal.ink,1.5);
   screenText(595,y+55,({selected:'Selected',eligible:'Eligible',capability:'Task mismatch',memory:'Insufficient VRAM'})[states[i]],active?pal.route:pal.muted,13,500);
 });
 node(25,142,158,97,true);screenText(41,166,types[state.task],pal.ink,17,600);screenText(41,192,'VRAM budget',pal.muted,13);screenText(41,218,state.vram+' GB',pal.route,22,600);
 node(225,95,185,193,true);
 screenText(243,118,'Modality',pal.ink,17,600);screenText(243,140,'Filter capabilities',pal.muted,13);
 path([[242,155],[393,155]],pal.line,1);screenText(243,178,'Memory',pal.ink,17,600);screenText(243,200,'Require fit in VRAM',pal.muted,13);
 path([[242,215],[393,215]],pal.line,1);screenText(243,238,'Dispatch',pal.ink,17,600);screenText(243,260,chosen?'Rank eligible profiles':'Hold in queue',pal.route,13,600);
 lamp(500,191,!!chosen);screenText(25,335,chosen?'Route selected':'No eligible route',pal.ink,18,600);screenText(25,357,chosen?'Solid orange: selected path':'No compatible candidate',pal.muted,14);
}
function drawScholar(canvas,state){
 const r=renderer(canvas);if(!r)return;const {c,pal,poly,path,screenText}=r;
 const cf=state.research==='conflict',a=cf||state.research==='a',b=cf||state.research==='b';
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
   paper(320,y+8,209,96,0,active);screenText(334,y+26,'Claim '+letter+' / chunk '+letter,pageInk,15,600);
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

/** Drawing primitives deliberately share typography/palette, not the same
 * physical metaphor. Each scene uses its own content and state. */
function diagram(canvas){
 const r=renderer(canvas);if(!r)return null;
 const {c,pal,path,poly,screenText}=r;
 const surface=dark()?'#252b27':'#f1f2ed',sheet=dark()?'#d9dcd1':'#fafaf5';
 function rect(x,y,w,h,active=false,fill=surface,radius=4){
  c.beginPath();c.roundRect(x,y,w,h,radius);c.fillStyle=fill;c.fill();c.strokeStyle=active?pal.route:pal.line;c.lineWidth=active?2.5:1;c.stroke();
 }
 function line(pts,active=false,dash=false,width=2){path(pts,active?pal.route:pal.line,width+(active?1:0),dash?[5,6]:[])}
 function dot(x,y,radius,active=false,fill=null){c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.fillStyle=fill??(active?pal.active:surface);c.fill();c.lineWidth=active?2.5:1.5;c.strokeStyle=active?pal.route:pal.line;c.stroke()}
 function label(x,y,t,active=false,size=18,align='left'){screenText(x,y,t,active?pal.route:pal.ink,size,600,align)}
 function small(x,y,t,size=16,align='left'){screenText(x,y,t,pal.muted,size,500,align)}
 function paper(x,y,w,h,active,title,lines=4){
  for(let i=2;i>=0;i--)rect(x+i*6,y+i*5,w,h,active&&i===0,i?pal.plate:sheet,1);
  poly([[x+w-15,y],[x+w,y+15],[x+w-15,y+15]],pal.plate,pal.line);
  screenText(x+15,y+24,title,'#202922',17,600);
  for(let i=0;i<lines;i++){c.fillStyle=i===1&&active?'#ed9d74':'#9aa499';c.fillRect(x+15,y+47+i*14,w-36-(i%3)*13,i===1&&active?6:2)}
 }
 function caption(a,b){label(28,346,a,false,20);small(28,370,b,15)}
 return {...r,surface,sheet,rect,line,dot,label,small,paper,caption};
}
function drawPinns(canvas,{mode}){
 const d=diagram(canvas);if(!d)return;const {c,pal,rect,line,dot,label,small,poly,path,caption}=d;
 small(30,28,'PHYSICAL DOMAIN');small(654,28,'TRAINING OBJECTIVE');
 const pt=(x,y)=>[x,y];
 if(mode==='structure'){
  rect(40,87,35,188,false);for(let y=99;y<270;y+=17)line([[41,y],[74,y-13]],false,false,1);
  line([[75,155],[574,155]],false,true);
  const beam=[];for(let i=0;i<=60;i++){let t=i/60;beam.push(pt(75+499*t,155+80*t*t))}path(beam,pal.route,6);
  for(let x=170;x<=570;x+=100){let t=(x-75)/499,y=155+80*t*t;dot(x,y,5,true)}
  line([[574,85],[574,225]],true);line([[564,215],[574,225],[584,215]],true);
  label(96,82,'Fixed support');small(96,105,'u = 0, slope = 0');label(414,66,'Applied load',true);
  label(240,270,'Predicted deflection',true);
 }else if(mode==='heat'){
  rect(54,120,531,100,false);
  for(let i=0;i<26;i++){const t=i/25;c.fillStyle='rgb('+Math.round(235-128*t)+','+Math.round(91+62*t)+','+Math.round(38+120*t)+')';c.fillRect(56+i*20.25,122,21,96)}
  for(let x=80;x<580;x+=65)dot(x,170,5,false,pal.light);
  line([[54,93],[54,244]],true);line([[585,93],[585,244]],true);
  label(30,77,'Prescribed temperature');small(54,250,'Boundary');small(435,250,'Temperature field');label(260,105,'Heat transfer',true);
 }else{
  rect(45,65,545,238,false);
  for(let j=0;j<6;j++){const pts=[];for(let i=0;i<=52;i++){let x=i/52;pts.push([58+x*515,94+j*35+Math.sin(x*8+j*.7)*(6+9*x)])}path(pts,j===2?pal.route:pal.line,j===2?3:1.5)}
  for(let j=0;j<5;j++)dot(140+j*90,160+Math.sin(j*2)*12,5,true);
  label(64,49,'Velocity field');small(60,324,'Samples + governing equation');
 }
 rect(640,56,229,99,true);label(658,78,'Data fit',true);small(658,103,'Observation error');small(658,130,'Measured samples');
 rect(640,179,229,99,true);label(658,201,'Physics residual',true);small(658,225,'Equation violation');small(658,250,'Boundary conditions');
 line([[606,168],[624,168],[624,106],[640,106]],true);line([[624,168],[624,229],[640,229]],true);
 caption('Two loss terms, one trained field','Illustrative constraints and observation points');
}
function drawProcess(canvas,{mode}){
 const d=diagram(canvas);if(!d)return;const {c,pal,rect,line,label,small,dot,caption}=d;
 if(mode==='kickoff'){
  rect(36,70,277,225,true);small(53,94,'ONBOARDING');label(53,128,'New process',true,24);rect(54,158,241,50,false);small(69,182,'One command',18);line([[314,184],[410,184]],true);dot(410,184,5,true);
  rect(425,55,438,254,true);label(444,79,'Reusable workspace',true,24);
  ['Process record','Artefacts','Case evidence','Dataset delivery'].forEach((l,i)=>{rect(446+i%2*194,118+Math.floor(i/2)*85,177,67,false);label(459+i%2*194,150+Math.floor(i/2)*85,l,false,17)});
  caption('One process, one workspace','Reuse the interface; preserve independent study data');
 }else if(mode==='phases'){
  const names=['Process definition','BPMN / contracts','Validation / replay','App / seed data','Humanized flows','Ground truth','Pilot sync','Batch recording'];
  for(let i=0;i<8;i++){const row=i<4?0:1,col=i<4?i:7-i,x=32+col*215,y=69+row*141;if(i<7){const nx=32+(i+1<4?i+1:7-(i+1))*215,ny=69+(i+1<4?0:1)*141;line([[x+185,y+43],[nx< x?x-12:nx===x?x+92:nx,ny+43]],true)} }
  for(let i=0;i<8;i++){let row=i<4?0:1,col=i<4?i:7-i,x=32+col*215,y=69+row*141;rect(x,y,191,83,true);small(x+14,y+20,'Phase '+(i+1),14);label(x+14,y+47,names[i],false,16);dot(x+171,y+20,4,true)}
  caption('Eight artefact phases','The process record connects each stage');
 }else{
  rect(27,42,414,278,true);rect(459,42,414,278,true);
  label(45,67,'Case review',true,23);label(478,67,'Captured frames',true,23);
  for(let i=0;i<3;i++){rect(45,103+i*63,377,47,i===1);small(58,126+i*63,['Case summary','Evidence reference','Process step'][i],18)}
  for(let i=0;i<3;i++){rect(478+i*125,103,111,153,i===1);for(let j=0;j<4;j++)line([[489+i*125,130+j*25],[573+i*125,130+j*25]],i===1&&j===2,false,3)}
  line([[422,189],[459,189],[459,179],[603,179]],true);caption('Citation → captured evidence','Conceptual split view; no client frames');
 }
}
function drawPhysclip(canvas,{mode}){
 const d=diagram(canvas);if(!d)return;const {c,pal,rect,line,dot,label,small,path,caption}=d;
 const heat=mode==='heat';
 rect(30,60,250,125,true);label(45,82,heat?'Temperature observation':'Velocity observation',true,19);
 if(heat){for(let i=0;i<14;i++){const t=i/13;c.fillStyle='rgb('+Math.round(230-120*t)+','+Math.round(85+85*t)+','+Math.round(30+140*t)+')';c.fillRect(46+i*15.5,107,16,58)}}else{for(let j=0;j<4;j++){const pts=[];for(let i=0;i<=20;i++)pts.push([45+10.8*i,110+16*j+Math.sin(i*.4+j)*7]);path(pts,pal.route,1.5)}}
 rect(30,211,250,102,true);label(45,235,'Symbolic equation',true);small(45,270,heat?'Heat equation':'Burgers’ equation',19);
 rect(307,77,149,75,true);label(381,115,'Field encoder',false,16,'center');
 rect(307,222,149,75,true);label(381,259,'PDE encoder',false,16,'center');
 line([[280,121],[307,121]],true);line([[280,260],[307,260]],true);line([[456,115],[490,115],[490,160],[531,160]],true);line([[456,259],[490,259],[490,222],[531,222]],true);
 rect(531,49,334,266,false);small(546,72,'SHARED LATENT SPACE',14);
 line([[552,285],[844,285]],false);line([[552,99],[552,285]],false);
 const coords=[[620,155],[655,171],[765,223],[789,205]];
 coords.forEach(([x,y],i)=>dot(x,y,i%2?8:11,heat?i>=2:i<2,i%2?pal.light:null));
 line([coords[0],coords[1]],!heat,true);line([coords[2],coords[3]],heat,true);label(577,124,'Flow pair',!heat,16);label(751,253,'Heat pair',heat,16);
 caption('Match observations to equations','Conceptual positions, not measured embeddings');
}
function drawAgent(canvas,{mode}){
 const d=diagram(canvas);if(!d)return;const {c,pal,rect,line,dot,label,small,caption}=d;
 const valid=mode==='approved',changed=mode==='changed';
 const proposals=[['Action',mode==='denied'?'delete':'write'],['Target','workspace/file'],['Payload',changed?'modified':'original']];
 rect(28,48,299,258,true);label(46,76,'Proposed action',true,23);
 proposals.forEach(([k,v],i)=>{small(46,116+i*57,k,15);label(46,137+i*57,v,changed&&i===2,18)});
 rect(354,86,222,181,true);label(465,115,'Policy gate',true,22,'center');small(465,147,'Task authority',17,'center');small(465,177,'Exact approval',17,'center');small(465,207,'Action / target / payload',13,'center');
 line([[327,177],[354,177]],true);line([[576,177],[619,177],[619,90],[650,90]],valid,!valid);line([[619,177],[619,268],[650,268]],!valid,valid);

 rect(650,47,220,88,valid);label(665,72,'Managed execution',valid,18);small(665,103,valid?'Approval matches':'No execution');
 rect(650,223,220,88,!valid);label(665,248,changed?'Request approval':'Block action',!valid,19);small(665,280,valid?'Not required':changed?'Changed payload':'Denied by policy',16);
 line([[760,135],[760,175]],valid);line([[760,223],[760,194]],!valid);
 rect(673,160,174,40,true);label(760,180,'Audit journal',false,17,'center');
 caption(valid?'Exact approval accepted':changed?'Existing approval no longer applies':'Denied operation blocked','Synthetic proposal; all effects are illustrative');
}
function drawHere(canvas,{mode}){
 const d=diagram(canvas);if(!d)return;const {rect,line,label,small,caption,pal,screenText}=d;
 const lang={en:'English',hi:'Hindi',es:'Spanish'}[mode];
 const answer={en:'Engine displacement: 1,200 cc',hi:'इंजन क्षमता: 1,200 cc',es:'Cilindrada: 1,200 cc'}[mode];
 rect(27,49,227,242,true);label(44,77,'Query',true,22);small(44,113,lang,20);rect(44,148,192,91,false);small(57,174,'Vehicle specification',16);label(57,205,'Engine size?',false,18);
 rect(327,70,237,203,true);label(345,98,'Structured source',true,20);small(345,135,'Engine displacement',16);label(345,180,'1,200 cc',true,37);small(345,234,'Invariant value',17);
 rect(634,49,240,242,true);label(650,77,'Validated answer',true,21);small(650,115,lang,18);screenText(650,163,mode==='hi'?'इंजन क्षमता':mode==='es'?'Cilindrada':'Engine displacement',pal.ink,16,600);label(650,197,'1,200 cc',true,31);small(650,239,'Matches source',16);
 line([[254,174],[327,174]],true);line([[564,174],[634,174]],true);
 caption('Language changes; specification stays constant','Invented example: '+answer);
}
function drawSkills(canvas,{mode}){
 const d=diagram(canvas);if(!d)return;const {line,dot,label,small,caption,pal}=d;
 const seed=mode==='sql'?1:0,add=mode==='new';
 const nodes=[{x:160,y:116,n:'Python'},{x:160,y:250,n:'SQL'},{x:390,y:80,n:'Pandas'},{x:390,y:196,n:'Analytics'},{x:390,y:285,n:'Databases'},{x:650,y:123,n:'ML'},{x:650,y:267,n:'Data engineering'},{x:710,y:48,n:'New skill'}];
 const edges=[[0,2],[0,3],[1,3],[1,4],[2,5],[3,5],[3,6],[4,6],...(add?[[0,7],[7,5]]:[])];
 const activeEdge=(a,b)=>a===seed||a===(seed?4:2)||a===3&&b===6||add&&a===7;
 edges.forEach(([a,b])=>{const u=nodes[a],v=nodes[b];line([[u.x,u.y],[v.x,v.y]],activeEdge(a,b),!activeEdge(a,b),activeEdge(a,b)?2.5:1)});
 nodes.forEach((n,i)=>{if(i===7&&!add)return;const selected=i===seed||edges.some(([a,b])=>b===i&&activeEdge(a,b));dot(n.x,n.y,i===seed?20:12,selected);label(n.x,n.y+33,n.n,selected,18,'center')});
 label(28,30,'PROFILE SEED',false,15);label(357,30,'RELATED SKILLS',false,15);label(603,30,'RECOMMENDATIONS',false,15);
 caption(add?'Add a node without taxonomy retraining':'Weighted paths change with the profile','Illustrative relationships; no measured edge weights');
}
function drawAzure(canvas,{mode}){
 const d=diagram(canvas);if(!d)return;const {rect,line,small,label,paper,dot,caption}=d;
 const manual=mode==='manual',doc=mode==='document';
 rect(25,60,277,242,!manual);label(44,85,'Azure subscription',!manual,21);small(44,115,'Deployed inventory');
 for(let i=0;i<2;i++){rect(43,145+i*66,241,51,!manual);label(55,160+i*66,'Resource group '+(i?'B':'A'),false,15);small(55,181+i*66,i?'Network / storage':'VM / network',14)}
 line([[302,177],[373,177]],!manual,manual);
 rect(373,92,168,173,!manual);label(457,118,manual?'Exports':'Collector',!manual,22,'center');small(457,153,manual?'Manual parsing':'Normalize resources',15,'center');small(457,184,manual?'Hand drawings':'Observed state',15,'center');small(457,216,manual?'Cross-check':'Build topology',15,'center');
 line([[541,177],[615,177]],!manual,manual);
 paper(621,55,242,243,doc||manual,manual?'Manual SDD':'Generated SDD',8);
 dot(640,265,5,!manual);small(651,264,manual?'Manual review':'Grounded resources',14);
 caption(manual?'Exports → manual reconstruction':doc?'Inventory → generated SDD and diagram':'Subscription → observed resource inventory','Illustrative subscription and resources');
}
function drawPageIndex(canvas,{mode}){
 const d=diagram(canvas);if(!d)return;const {rect,line,label,small,paper,caption}=d;
 let local=mode!=='original',provider={original:'OpenAI',ollama:'Ollama',llama:'llama.cpp',vllm:'vLLM'}[mode];
 paper(26,93,170,215,true,'Document',7);line([[196,180],[238,180]],true);
 rect(238,94,197,174,true);label(336,122,provider,true,22,'center');small(336,155,'Completion event',17,'center');small(336,182,local?'Provider adapter':'Provider-specific',16,'center');small(336,211,local?'Normalized stop':'Native format',16,'center');
 line([[435,181],[486,181]],true);rect(485,143,143,76,true);label(557,164,'Traversal',true,19,'center');small(557,193,local?'Shared contract':'Tightly coupled',15,'center');line([[628,181],[661,181],[661,80],[700,80]],true);
 rect(700,48,169,64,true);label(784,79,'Document root',true,18,'center');
 line([[784,112],[784,139],[719,139],[719,163]],true);line([[784,139],[845,139],[845,163]],true);
 rect(661,163,114,59,true);label(718,192,'Section A',false,16,'center');rect(787,163,89,59,false);label(832,192,'Section B',false,15,'center');
 line([[719,222],[719,247],[681,247],[681,269]],true);line([[719,247],[757,247],[757,269]],false);
 rect(650,269,65,44,true);small(682,290,'Leaf A',14,'center');rect(724,269,65,44,false);small(756,290,'Leaf B',14,'center');
 caption(local?'One traversal contract across runtimes':'Traversal coupled to provider signals','Synthetic document hierarchy and completion events');
}
function drawPortfolio(canvas,{mode}){
 const d=diagram(canvas);if(!d)return;const {c,pal,rect,line,small,label,poly,caption}=d;const shared=mode==='canvas';
 rect(39,43,485,271,true);label(58,69,shared?'One canvas rendering surface':'Individual animated DOM nodes',true,22);
 if(shared){
  const layers=[[116,126],[145,169],[174,212]];
  layers.forEach(([x,y],i)=>{poly([[x,y],[x+288,y-44],[x+344,y+11],[x+56,y+57]],i===1?pal.top:(dark()?'#242b26':'#d4dad2'),pal.route,1.4);label(x+65,y+13,['Environment','Effects canvas','Semantic UI'][i],i===1,17)});
  line([[66,118],[66,271]],true);small(58,296,'One animation loop');
 }else{
  for(let y=0;y<5;y++)for(let x=0;x<12;x++){const xx=64+x*35,yy=114+y*32;rect(xx,yy,25,22,(x+y)%4===0);c.fillStyle=pal.route;c.fillRect(xx+6,yy+9,13,2)}
  small(57,296,'Separate element animation');
 }
 line([[524,177],[572,177]],true);
 rect(573,43,291,271,true);label(591,69,'Frame budget',true,22);small(592,108,'Historical comparison',16);
 const ranges=[['Original: 18–25 ms',25],['Canvas: 4–6 ms',6]];
 ranges.forEach(([t,n],i)=>{const y=150+i*82;label(592,y,t,(shared&&i===1)||(!shared&&i===0),17);rect(592,y+16,247,20,false);c.fillStyle=(shared&&i===1)||(!shared&&i===0)?pal.active:pal.line;c.fillRect(593,y+17,245*n/25,18)});
 small(592,295,'Upper bounds; historical timings',13);
 caption(shared?'Shared animation loop':'DOM animation architecture','Historical portfolio case study');
}
// Measured values come from the workbench's canonical evidence, not a
// second copy of the benchmarks. Each view uses a shared zero baseline.
function drawExecution(canvas,state,entry){
 const d=diagram(canvas);if(!d)return;const {c,pal,screenText,path,label,small,caption}=d;
 const {metrics}=readState(entry,state);
 const numbers=metrics.map(m=>parseFloat(m.value.replace(/,/g,'')));
 const max=Math.max(...numbers,1),left=43,right=857,width=right-left;
 const unit={stalls:'Gaps over 15 seconds (count)',startup:'Longest wait before first action (seconds)',throughput:'Summed case duration (hours)'}[state.mode];
 label(left,30,unit,false,23);
 for(let i=0;i<=4;i++){
  const x=left+width*i/4;
  path([[x,104],[x,281]],pal.line,1,i===0?[]:[3,5]);
 }
 metrics.forEach(({value,label:source},i)=>{
  const y=70+i*127,after=i===1,w=width*numbers[i]/max;
  small(left,y,source,20);
  label(right,y,value,after,30,'right');
  c.fillStyle=after?pal.active:pal.dim;
  if(w>0)c.fillRect(left,y+34,w,34);
  else path([[left,y+34],[left,y+68]],pal.route,3);
 });
 small(left,306,'0',16);
 small(right,306,metrics[numbers.indexOf(max)]?.value??String(max),16,'right');
 caption(state.mode==='stalls'?'Long gaps removed from the walk':state.mode==='startup'?'Shorter observed startup wait':'Less total case time at the same case count',
  state.mode==='throughput'?'Summed case time is not divided by worker count.':'Compared with the final run on the same validation workload.');
}
function drawQuestion(canvas,{mode}){
 const d=diagram(canvas);if(!d)return;const {c,pal,rect,line,label,small,caption,screenText,sheet}=d;
 const a=mode==='passage',b=mode==='choices',q=mode==='question';
 rect(30,51,255,257,a,sheet);screenText(46,78,'Sample passage','#202922',20,600);
 const passage=['Plants convert light','into chemical energy.','Photosynthesis uses','light, water and','carbon dioxide.'];
 passage.forEach((s,i)=>{if(i===2&&a){c.fillStyle='#eda076';c.fillRect(42,123+i*27,219,24)}screenText(46,134+i*27,s,'#202922',17,500)});
 line([[285,178],[333,178]],a||b);rect(333,51,226,257,b);label(349,77,'Answer term',b,19);label(349,115,'Photosynthesis',true,19);small(349,151,'Related concepts',16);['Respiration','Transpiration','Germination'].forEach((t,i)=>{rect(348,172+i*40,194,34,b);small(360,189+i*40,t,16)});
 line([[559,178],[611,178]],b||q);rect(611,51,259,257,q,sheet);screenText(626,77,'Multiple-choice item','#202922',18,600);
 screenText(626,110,'What converts light','#202922',15,500);screenText(626,133,'into chemical energy?','#202922',15,500);
 ['Photosynthesis','Respiration','Transpiration','Germination'].forEach((t,i)=>{if(q&&i===0){c.fillStyle='#efa276';c.fillRect(622,150+i*31,229,26)}screenText(628,163+i*31,String.fromCharCode(65+i)+'. '+t,'#202922',15,500)});
 caption(a?'Extract a meaningful answer term':b?'Generate plausible distractors':'Assemble a question for review','Invented passage and options, separate from paper results');
}
const scenes={'hsbc-voice':drawHsbc,controla:drawControla,scholaros:drawScholar,pinns:drawPinns,'process-dashboard':drawProcess,'process-execution':drawExecution,physclip:drawPhysclip,'agent-control':drawAgent,'here-app':drawHere,'skill-recommendation-engine':drawSkills,'azure-infra-docs':drawAzure,pageindexollama:drawPageIndex,'ashwingupta-dev':drawPortfolio,'ncisct-2022':drawQuestion};
function renderWide(canvas,id,state,entry){if(!scenes[id])throw Error('Missing illustration for '+id);scenes[id](canvas,state,entry);}
export function renderWorkbench(canvas,id,state,entry){
 if(canvas.closest('.wb-figure')&&matchMedia('(max-width:680px)').matches){
  sceneLabels.set(canvas,compactWorkbench(canvas,id,state,entry,renderWide));
 }else renderWide(canvas,id,state,entry);
}


