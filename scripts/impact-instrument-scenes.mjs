// Original, editorial metaphors for the Impact ledger. No geometry encodes a
// measurement or a common score. The physical measuring heads share a chassis.
export const impactScenes=['overview','scale','cost','accuracy','reliability','reach','systems','research'];

export function impactShapes(area){
 if(!impactScenes.includes(area))throw new Error(`Unknown impact scene: ${area}`);
 const shapes=[],pi=Math.PI,half=pi/2;
 const piece=(type,color,x,y,z,w,h,d,bevel=0,rx=0,ry=0,rz=0)=>shapes.push([0,type,color,x,y,z,w,h,d,bevel,rx,ry,rz]);
 const box=(...a)=>piece('b',...a);
 const disc=(c,x,y,z,r,d,b=0,rx=0,ry=0,rz=0)=>piece('c',c,x,y,z,r*2,r*2,d,b,rx,ry,rz);
 const ball=(c,x,y,z,r)=>piece('s',c,x,y,z,r*2,r*2,r*2);
 const face=(c,x,y,z,r,d=2,b=0)=>disc(c,x,y,z,r,d,b,half);
 const line=(c,[x,y,z],[a,b,d],r)=>{
  const X=a-x,Y=b-y,Z=d-z;
  disc(c,(x+a)/2,(y+b)/2,(z+d)/2,r,Math.hypot(X,Y,Z),0,0,Math.atan2(Math.hypot(X,Y),Z),Math.atan2(Y,X));
 };
 const tube=(c,pts,r)=>pts.forEach((p,i)=>{if(i)line(c,pts[i-1],p,r);if(i&&i<pts.length-1)ball(c,...p,r)});
 const bolt=(x,y,z,r=3.4)=>{
  disc('nickel',x,y,z,r,2,.45);box('inset',x,y,z+1.2,r*1.1,.9,.55,.1,0,0,.55);
 };
 const metal='steel',bright='bright',black='coal',ink='inset',orange='orange';

 // A single machined, low-profile bench with a universal mounting rail,
 // recessed front controls, ventilation and rubber isolation feet.
 for(const x of [-144,144])for(const y of [-78,78])box('rubber',x,y,-131,35,32,12,5);
 box(black,0,0,-109,350,211,43,9);
 box('nickel',0,0,-127,342,204,7,3);
 box(metal,0,0,-83,354,215,12,7);
 box('porcelain',0,0,-76,334,195,4,3);
 box('edge',0,0,-73,284,140,2,3);
 box(ink,0,0,-71.5,277,133,1,3);
 for(const x of [-150,150])for(const y of [-81,81])bolt(x,y,-73);
 for(let i=-11;i<=11;i++)box('edge',i*11,-105,-106,5,1.8,20,1);
 box('nickel',0,104,-107,306,3,28,3);
 box(ink,-38,106,-107,192,2,20,2);
 for(let i=0;i<7;i++){
  face(i===impactScenes.indexOf(area)-1?orange:'nickel',-114+i*23,108,-107,3.8,2.5,.6);
 }
 face('edge',118,107,-106,13,6,2);face(bright,118,111,-106,10,4,1.2);
 box(orange,118,113.3,-99,2,1,7,.2);
 box(orange,-165,0,-91,3,173,4,1);

 const mount=(w=254,h=117)=>{
  box(metal,0,0,-65,w,h,10,4);box(black,0,0,-58,w-12,h-12,4,2);
  for(const x of [-w/2+12,w/2-12])for(const y of [-h/2+10,h/2-10])bolt(x,y,-55,3);
 };

 if(area==='overview'){
  // Unoccupied docking rail: the seven sockets correspond to the seven areas.
  box(metal,0,0,-63,250,115,14,4);box(black,0,0,-53,240,104,6,2);
  for(let j=0;j<7;j++){
   const x=-93+j*31;box('nickel',x,0,-47,23,76,8,2);
   box(ink,x,0,-43,17,62,3,1);for(let y=-18;y<=18;y+=9)box('gold',x,y,-40.8,10,2,1,.2);
  }
  for(const x of [-116,116])box(orange,x,0,-48,4,88,5,1);
 }else if(area==='scale'){
  // Parallel flow manifold — independent lanes, common inlet and outlet.
  mount();
  for(const x of [-105,105]){
   box('nickel',x,0,-30,37,116,49,5);box(black,x,0,-2,33,107,7,2);
   for(let j=0;j<5;j++)disc('edge',x,-40+j*20,3,5,5,1);
   face('coal',x,58,-27,12,5,1);face(orange,x,61,-27,8,3,1);
  }
  for(let j=0;j<5;j++){
   const y=-40+j*20,z=-12;
   line(bright,[-87,y,z],[87,y,z],7.5);
   line(orange,[-45,y,z],[46,y,z],6.2);
   for(const x of [-70,-44,44,70])disc(metal,x,y,z,9.8,5,1,0,half);
  }
  // Timing head mounted above the flow channels; no implied numeric reading.
  box(black,0,-51,11,77,26,33,4);face('nickel',0,-35,12,27,8,2);
  face(ink,0,-30,12,22,2);for(let j=0;j<9;j++){
   const a=pi*.23+j*pi*.19;line(bright,[17*Math.cos(a),-28,12+17*Math.sin(a)],[20*Math.cos(a),-28,12+20*Math.sin(a)],.9);
  }
  line(orange,[0,-26,12],[12,-26,24],1.9);face(metal,0,-25,12,3,2);
 }else if(area==='cost'){
  // Counterbalanced resource trays. The packs are qualitative, not a chart.
  mount();box('nickel',0,0,-39,39,43,37,4);disc(metal,0,0,11,12,82,2);
  disc(black,0,0,55,17,14,3,half);face(bright,0,8,55,7,4,1);
  box('nickel',0,0,51,222,15,11,2);
  for(const side of [-1,1]){
   const x=side*104;
   line('steel',[x,0,51],[x,0,5],2.8);
   tube('nickel',[[x,0,38],[x-39,-33,4],[x-39,33,4]],1.9);
   tube('nickel',[[x,0,38],[x+39,-33,4],[x+39,33,4]],1.9);
   box('steel',x,0,3,96,78,8,3);box('edge',x,0,8,88,70,2,2);
  }
  for(const x of [-134,-105,-76])for(let j=0;j<2;j++)box('nickel',x,0,18+j*14,23,46,13,1.5);
  box('orange',104,0,22,56,54,25,4);box(bright,104,0,36,42,40,3,2);
  face(orange,0,12,55,4,3,1);
 }else if(area==='accuracy'){
  // Calibration stand: a reference target and an adjustable measuring probe.
  mount();for(const x of [-97,97])box('nickel',x,0,-31,27,48,49,3);
  box('steel',0,-17,4,244,17,15,2);box(black,32,-8,27,123,20,125,7);
  face('steel',32,6,27,59,12,3);face(ink,32,13,27,51,4,1);
  for(const [r,c] of [[45,'porcelain'],[37,'edge'],[29,'porcelain'],[21,'edge'],[13,'porcelain'],[5,'orange']])face(c,32,16+(45-r)*.035,27,r,2.5,.25);
  line('nickel',[-13,20,27],[77,20,27],.8);line('nickel',[32,20,-18],[32,20,72],.8);
  box('edge',-94,14,-22,35,56,52,4);disc('steel',-94,14,7,19,9,2);
  line('nickel',[-94,14,8],[-94,14,55],6);
  line('nickel',[-94,14,55],[-48,14,55],5.5);
  disc('orange',-42,14,55,10,8,1,0,half);line('steel',[-39,14,55],[-19,14,45],2.8);
 }else if(area==='reliability'){
  // Two independent signal routes passing through paired relay/test modules.
  mount();
  for(const y of [-34,34]){
   box('steel',0,y,-41,219,48,31,3);box('edge',0,y,-23,207,43,7,2);
   for(const x of [-84,84]){
    box(black,x,y,-6,41,38,24,3);box('nickel',x,y,8,36,32,4,1);
    disc('orange',x,y,11,5,4,1);for(let j=-1;j<=1;j++)box('gold',x+j*8,y+19,-8,3,3,9,.5);
   }
   box('midnight',0,y,-5,64,38,24,2);for(let i=-3;i<=3;i++)box('nickel',i*8,y,9,3,31,3,.8);
   tube(y<0?'orange':'steel',[[-65,y,2],[-43,y,2],[-43,y-11,2],[-31,y-11,2]],3);
   tube(y<0?'orange':'steel',[[31,y+11,2],[43,y+11,2],[43,y,2],[65,y,2]],3);
  }
  for(const x of [-113,113])tube('bright',[[x,-34,-10],[x,-34,18],[x,34,18],[x,34,-10]],3.2);
  for(const x of [-84,84]){face(orange,x,58,-7,5,3,1);face(bright,x,58,-19,4,2,.6)}
 }else if(area==='reach'){
  // Broadcast/fan-out head: one hub, many endpoint directions.
  mount(232,117);disc(black,0,0,-43,53,29,4);disc('nickel',0,0,-25,39,11,2);
  disc(metal,0,0,-3,15,42,2);disc(orange,0,0,23,24,17,3);ball('steel',0,0,37,20);
  for(let i=0;i<6;i++){
   const a=i*pi/3+pi/6,x=Math.cos(a),y=Math.sin(a);
   const p=[x*87,y*60,37+(i%2)*27];
   tube('nickel',[[x*20,y*20,37],[x*47,y*35,37],p],3.7);
   ball(i%2?'porcelain':'steel',...p,15);ball(orange,p[0],p[1],p[2]+10,5);
   disc('edge',x*87,y*60,-50,11,10,2);
   line('steel',[x*87,y*60,-44],[p[0],p[1],p[2]-14],2.3);
  }
 }else if(area==='systems'){
  // Interchangeable heterogeneous I/O modules on one backplane.
  mount();box(black,0,-17,-23,252,75,63,5);box(metal,0,-17,10,245,69,7,2);
  for(const [x,w,h] of [[-82,68,43],[0,76,64],[83,66,50]]){
   box('nickel',x,10,-13+h/2, w,62,h,4);box('coal',x,44,-13+h/2,w-8,8,h-8,2);
   box('orange',x,9,-10+h,w-12,44,3,1.1);
   for(const u of [-1,1])bolt(x+u*(w/2-7),-13,-8+h,2.5);
  }
  // Distinct connector geometries, not seven interchangeable copies.
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){
   const x=-96+i*28,z=1+j*16;box('steel',x,49,z,20,6,12,1.4);box(ink,x,53,z,15,3,7,1);
  }
  for(let i=0;i<3;i++){face('steel',-20+i*20,49,13,8,5,1);face(ink,-20+i*20,52,13,5,3,.5)}
  for(let i=0;i<5;i++)box('gold',63+i*10,50,3,3,3,18,1);
  box('edge',83,53,26,43,4,19,2);box(ink,83,56,26,31,3,13,1);
 }else if(area==='research'){
  // Inspection microscope with specimen stage and retained evidence sheets.
  mount();box('nickel',-50,-11,-41,115,91,29,4);
  box('steel',-83,-22,15,23,28,112,5);box('nickel',-43,-22,68,99,28,23,5);
  box(black,-1,-22,48,37,48,37,5);disc('steel',-1,-22,23,17,29,3);
  disc(orange,-1,-22,4,12,12,2);disc(ink,-1,-22,-3,9,5,1);
  face('coal',-83,-4,38,14,6,2);face(bright,-83,0,38,10,5,1);
  box('coal',-4,-2,-21,76,69,10,2);box('porcelain',-4,-2,-14,59,35,3,1);
  box('blue',-4,-2,-11,23,17,3,1);disc(orange,-4,-2,-8,5,1,.3);
  for(let j=0;j<4;j++)box(j===3?'ivory':'porcelain',77,10,-42+j*4,80,98,2,1,0,0,-.12);
  for(let j=0;j<6;j++)box(j===1?'orange':'nickel',77,45-j*11,-27,59-j%3*8,1.8,.7,0,0,0,-.12);
 }
 return shapes;
}

