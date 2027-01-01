import {readState, route, workbenches} from './workbench-data.js';

// Phone-sized interpretation of the same workbench state. The wide drawings
// remain the source for the enlargement dialog. These scenes reflow the
// relevant mechanism instead of scaling 900px of annotation into 300px.
const W=360,H=300;
export function compactWorkbench(canvas,id,state,entry,drawWide){
 const c=canvas.getContext('2d');
 const bounds=canvas.getBoundingClientRect();
 const ratio=Math.min(3,Math.max(1,(bounds.width||W)/W*(devicePixelRatio||1)));
 canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio);
 c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
 c.clearRect(0,0,W,H);c.lineCap='round';c.lineJoin='round';
 const dark=document.documentElement.dataset.theme==='dark';
 const p=dark?{ink:'#f4f4ec',muted:'#c0c6bc',line:'#7c8580',surface:'#252b27',accent:'#ff995f',active:'#f25413',sheet:'#dddcd3',sheetInk:'#202922'}:{ink:'#212622',muted:'#454e45',line:'#6f796f',surface:'#eeefea',accent:'#873108',active:'#e84808',sheet:'#f8f8f2',sheetInk:'#202922'};
 const labels=[];
 function text(x,y,content,{size=17,weight=500,color=p.ink,align='left',maxWidth}={}){
  c.font=weight+' '+size+'px Geist,Arial,sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;
  const str=String(content);if(maxWidth&&c.measureText(str).width>maxWidth)throw Error('Compact label exceeds its slot: '+str);
  c.fillText(str,x,y);if(str&&!labels.includes(str))labels.push(str);
 }
 const label=(x,y,t,active=false,align='left',size=17)=>text(x,y,t,{size,weight:600,color:active?p.accent:p.ink,align});
 const small=(x,y,t,align='left')=>text(x,y,t,{size:15,color:p.muted,align});
 function line(pts,selected=false,dash=false){
  c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=selected?p.accent:p.line;c.lineWidth=selected?2.7:1.5;c.setLineDash(dash?[4,5]:[]);c.stroke();c.setLineDash([]);
 }
 function rect(x,y,w,h,selected=false,fill=p.surface){
  c.beginPath();c.roundRect(x,y,w,h,4);c.fillStyle=fill;c.fill();c.strokeStyle=selected?p.accent:p.line;c.lineWidth=selected?1.8:1;c.stroke();
 }
 function dot(x,y,r=5,selected=false){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=selected?p.active:p.surface;c.fill();c.strokeStyle=selected?p.accent:p.line;c.lineWidth=1.5;c.stroke();}
 function arrow(x,y1,y2,on=true){line([[x,y1],[x,y2]],on);line([[x-5,y2-6],[x,y2],[x+5,y2-6]],on);}
 function node(x,y,w,h,title,sub,selected=true){
  rect(x,y,w,h,selected);label(x+w/2,y+(sub?21:h/2),title,selected,'center',17);
  if(sub)small(x+w/2,y+43,sub,'center');
 }
 function row(y,title,sub,selected=true){node(34,y,292,58,title,sub,selected)}
 const mode=state.mode;
 if(id==='hsbc-voice'){
  // Preserve the actual isometric compute board, but remove its tiny wide-
  // scene callouts and replace them with a phone-readable stage annotation.
  const artwork=document.createElement('canvas');
  artwork.dataset.artworkOnly='true';drawWide(artwork,id,state,entry);
  label(180,22,state.arch==='after'?'Refactored VM':'Original VM',true,'center',19);
  // The wide artwork maintains the original perspective, with no distortion.
  c.drawImage(artwork,0,0,artwork.width,artwork.height,0,40,360,156);
  const stages=['SIP ingress','CPU workers','Speech / LLM','Trace logs'];
  const active=Number(state.stage);
  for(let i=0;i<4;i++){
   const x=45+i*90;if(i<3)line([[x+8,222],[x+82,222]],i===active||i+1===active);
   dot(x,222,6,i===active);
  }
  label(180,249,stages[active],true,'center',18);
  small(180,275,state.arch==='after'?'Eight independent CPU workers':'One Python process','center');
 }else if(id==='controla'){
  const chosen=route(state).chosen,task=workbenches[id].controls[0].options.find(o=>o.value===state.task).label;
  row(12,task+' request',state.vram+' GB available');
  arrow(180,70,92);row(92,'Capability + memory','Filter compatible profiles');
  arrow(180,150,177);
  rect(34,177,292,77,!!chosen);
  label(180,199,chosen?'Dispatch':'Queue',!!chosen,'center',18);
  label(180,228,chosen?chosen.name+' / '+chosen.mem+' GB':'No eligible profile',!!chosen,'center',16);
  small(180,282,'Illustrative candidate selection','center');
 }else if(id==='scholaros'){
  const a=state.research!=='b',b=state.research!=='a';
  for(const [i,on] of [a,b].entries()){
   const y=20+i*87,letter=i?'B':'A';
   node(14,y,138,61,'Source '+letter,'Document',on);
   line([[152,y+30],[208,y+30]],on,!on);dot(180,y+30,4,on);
   node(208,y,138,61,'Claim '+letter,'Chunk '+letter,on);
   line([[277,y+61],[277,196],[180,196]],on,!on);
  }
  arrow(180,196,216);
  node(34,216,292,67,state.research==='conflict'?'Contradiction report':'Provenance report',state.research==='conflict'?'Opposing evidence':'Source binding retained');
 }else if(id==='pinns'){
  const domain={flow:'Velocity field',structure:'Beam deflection',heat:'Temperature field'}[mode];
  rect(16,13,328,158,false);label(32,33,domain,true);
  if(mode==='heat'){
   for(let i=0;i<24;i++){const t=i/23;c.fillStyle='rgb('+Math.round(234-128*t)+','+Math.round(87+63*t)+','+Math.round(37+120*t)+')';c.fillRect(31+i*12.45,65,13,73);}
   for(let x=42;x<329;x+=44)dot(x,101,4,true);
  }else if(mode==='structure'){
   line([[35,58],[35,152]]);line([[35,92],[326,92]],false,true);
   const beam=[];for(let i=0;i<=32;i++){const t=i/32;beam.push([35+287*t,92+54*t*t]);}line(beam,true);
   for(let i=1;i<=5;i++){const t=i/5;dot(35+287*t,92+54*t*t,4,true);}
  }else{
   for(let j=0;j<5;j++){const curve=[];for(let i=0;i<=40;i++){const t=i/40;curve.push([29+t*302,63+j*20+Math.sin(t*7+j)*5]);}line(curve,j===2);}
  }
  arrow(180,171,193);line([[88,193],[272,193]],true);
  node(16,207,153,70,'Data fit','Observations');
  node(191,207,153,70,'Physics loss','Equation residual');
 }else if(id==='process-dashboard'){
  if(mode==='phases'){
   const names=[['Process','definition'],['BPMN /','contracts'],['Validation','and replay'],['App /','seed data'],['Humanized','flows'],['Ground','truth'],['Pilot','sync'],['Batch','recording']];
   for(let i=0;i<8;i++){
    const col=i%2,row=Math.floor(i/2),x=col?189:16,y=7+row*73;
    if(i<7)line(i%2?[[x+78,y+58],[x+78,y+65],[94,y+65],[94,y+73]]:[[x+155,y+29],[189,y+29]],true);
    node(x,y,155,58,names[i][0],names[i][1]);
   }
  }else if(mode==='evidence'){
   node(34,15,292,55,'Case review','Citation and process step');
   arrow(180,70,100);
   rect(34,100,292,171,true);label(50,122,'Captured frames',true);
   for(let i=0;i<3;i++){rect(50+i*86,148,74,98,i===1);for(let j=0;j<4;j++)line([[58+i*86,168+j*18],[114+i*86,168+j*18]],i===1&&j===1);}
  }else{
   row(14,'One command','Create a process record');arrow(180,72,98);
   rect(16,98,328,184,true);label(180,120,'Reusable workspace',true,'center',18);
   ['Process record','Artefacts','Case evidence','Dataset delivery'].forEach((t,i)=>node(29+i%2*156,144+Math.floor(i/2)*63,146,52,t,null,false));
  }
 }else if(id==='physclip'){
  const heat=mode==='heat';
  node(16,13,154,59,heat?'Temperature':'Velocity field','Observation');
  node(190,13,154,59,'Symbolic PDE',heat?'Heat equation':'Burgers equation');
  arrow(93,72,93);arrow(267,72,93);
  node(16,93,154,43,'Field encoder',null);node(190,93,154,43,'PDE encoder',null);
  line([[93,136],[93,153],[180,153],[267,153],[267,136]],true);arrow(180,153,174);
  rect(16,174,328,111,false);label(180,194,'Shared latent space',true,'center');
  const points=[[68,233],[106,248],[250,248],[285,229]];
  line(points.slice(0,2),!heat,true);line(points.slice(2),heat,true);
  points.forEach(([x,y],i)=>dot(x,y,6,heat?i>1:i<2));small(86,266,'Flow pair','center');small(269,266,'Heat pair','center');
 }else if(id==='agent-control'){
  const valid=mode==='approved',changed=mode==='changed';
  row(12,mode==='denied'?'Delete proposal':'Write proposal',changed?'Modified payload':'Original payload');
  arrow(180,70,92);row(92,'Policy gate','Authority and exact approval');
  line([[180,150],[180,171],[92,171],[268,171]],true);
  node(16,187,154,65,'Execution',valid?'Approved':'Not executed',valid);
  node(190,187,154,65,valid?'Approval':changed?'New approval':'Blocked',valid?'Matches':changed?'Required':'Denied',!valid);
  line([[92,171],[92,187]],valid,!valid);line([[268,171],[268,187]],!valid,valid);
  small(180,280,'Audit journal records the decision','center');
 }else if(id==='here-app'){
  const lang={en:'English',hi:'Hindi',es:'Spanish'}[mode];
  row(12,'Query',lang+' / engine size');arrow(180,70,90);
  rect(34,90,292,91,true);small(180,111,'Structured specification','center');
  label(180,148,'1,200 cc',true,'center',28);arrow(180,181,206);
  row(206,'Validated answer',lang+' / 1,200 cc');
  small(180,283,'The numerical value stays invariant','center');
 }else if(id==='skill-recommendation-engine'){
  const seed=mode==='sql'?'SQL':'Python',extra=mode==='new';
  label(180,17,'Profile seed',false,'center');
  const related=seed==='SQL'?['Analytics','Databases']:extra?['Pandas','New skill']:['Pandas','Analytics'];
  // Draw the paths between named nodes, never through their labels.
  line([[180,80],[94,112]],true);line([[180,80],[266,112]],true);
  line([[94,154],[94,196]],true);line([[266,154],[266,196]],true);line([[94,154],[266,196]],false,true);
  node(110,38,140,42,seed,null);
  node(16,112,156,42,related[0],null);node(188,112,156,42,related[1],null);
  node(16,196,156,46,'ML',null);node(188,196,156,46,'Data engineering',null);
  small(180,278,'Weighted recommendation paths','center');
 }else if(id==='azure-infra-docs'){
  const manual=mode==='manual',document=mode==='document';
  row(12,manual?'Subscription exports':'Azure subscription',manual?'Manual inventory':'Observed resources',!document);arrow(180,70,94,!document);
  row(94,manual?'Manual parsing':'Resource collector',manual?'Reconstruct topology':'Normalize deployed state',!document);arrow(180,152,176,document);
  rect(34,176,292,101,manual||document,p.sheet);text(51,195,manual?'Manual SDD':document?'Generated SDD':'Inventory to SDD',{color:p.sheetInk,weight:600,size:18});
  for(let i=0;i<4;i++){c.fillStyle=i===1?p.active:'#939c93';c.fillRect(51,216+i*13,242-i%3*22,i===1?4:2);}
 }else if(id==='pageindexollama'){
  const provider={original:'OpenAI',ollama:'Ollama',llama:'llama.cpp',vllm:'vLLM'}[mode];
  row(7,'Document',provider+' completion event');arrow(180,65,85);
  row(85,mode==='original'?'Provider-specific':'Provider adapter',mode==='original'?'Native stop format':'Normalized stop signal');arrow(180,143,165);
  node(99,165,162,47,'Document root',null);
  line([[180,212],[180,227],[94,227],[266,227]],true);
  node(16,241,156,48,'Section A',null);node(188,241,156,48,'Section B',null);
  line([[94,227],[94,241]],true);line([[266,227],[266,241]],true);
 }else if(id==='ashwingupta-dev'){
  const shared=mode==='canvas';
  label(180,21,shared?'Shared render loop':'Animated DOM nodes',true,'center',19);
  if(shared){
   for(let i=0;i<3;i++){const y=45+i*30;line([[46,y+20],[91,y],[314,y],[269,y+20],[46,y+20]],i===1);label(179,y+10,['Environment','Effects canvas','Semantic UI'][i],i===1,'center',16);}
  }else{
   for(let i=0;i<5;i++)for(let j=0;j<12;j++)rect(48+j*23,40+i*17,17,12,(j+i)%4===0);
  }
  label(16,158,'Historical frame times',false);
  for(const [i,[t,n]] of [['Original 18–25 ms',25],['Canvas 4–6 ms',6]].entries()){
   const y=187+i*52;small(16,y,t);rect(16,y+14,328,15,false);
   c.fillStyle=(shared&&i===1)||(!shared&&i===0)?p.active:p.line;c.fillRect(17,y+15,326*n/25,13);
  }
 }else if(id==='process-execution'){
  const {metrics}=readState(entry,state),numbers=metrics.map(m=>parseFloat(m.value.replace(/,/g,''))),max=Math.max(...numbers,1);
  label(16,21,{stalls:'Gaps over 15 seconds',startup:'Longest startup wait',throughput:'Summed case duration'}[mode],true,'left',19);
  for(let i=0;i<2;i++){
   const y=61+i*105,m=metrics[i];
   // Keep the source values and units on the same common zero baseline.
   small(16,y,i===0?'Before':'After');label(344,y,m.value,i===1,'right',21);
   line([[16,y+20],[16,y+55]],false);
   c.fillStyle=i?p.active:p.line;
   if(numbers[i]>0)c.fillRect(16,y+25,328*numbers[i]/max,26);else line([[16,y+25],[16,y+51]],true);
  }
  small(16,274,'0');small(344,274,metrics[numbers.indexOf(max)].value,'right');
 }else if(id==='ncisct-2022'){
  const phases=['Passage','Distractors','Question'],stage=mode==='passage'?0:mode==='choices'?1:2;
  phases.forEach((name,i)=>{const x=60+i*120;label(x,20,name,i===stage,'center',15);if(i<2)line([[x+43,20],[x+77,20]],i===stage);});
  const pageColor=mode==='choices'?p.surface:p.sheet,ink=mode==='choices'?p.ink:p.sheetInk;
  rect(20,44,320,240,true,pageColor);
  const print=(y,t,bold=false)=>text(36,y,t,{color:ink,weight:bold?600:500,size:bold?18:17});
  if(mode==='passage'){
   print(65,'Sample passage',true);
   const sentences=['Plants convert light into','chemical energy.','Photosynthesis uses light,','water and carbon dioxide.'];
   sentences.forEach((s,i)=>{if(i===2){c.fillStyle='#efa276';c.fillRect(30,125,296,28);}print(95+i*25,s,i===2)});
   print(235,'Selected noun: Photosynthesis',true);
  }else if(mode==='choices'){
   print(69,'Answer term',true);label(36,99,'Photosynthesis',true);
   small(36,138,'Related concepts');
   ['Respiration','Transpiration','Germination'].forEach((s,i)=>{rect(36,156+i*36,288,30,false);print(171+i*36,s)});
  }else{
   print(65,'Multiple-choice item',true);print(98,'What converts light into');print(121,'chemical energy?');
   ['Photosynthesis','Respiration','Transpiration','Germination'].forEach((s,i)=>{if(i===0){c.fillStyle='#efa276';c.fillRect(30,143,300,28);}print(156+i*29,String.fromCharCode(65+i)+'. '+s,i===0)});
  }
 }else throw Error('Missing compact workbench: '+id);
 return labels;
}
