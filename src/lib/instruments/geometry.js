// Orthographic mechanism. All part coordinates and offsets use the same units.
const TAU=2*Math.PI, sin=Math.sin, cos=Math.cos, clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v));
const curve=x=>{x=clamp(x);return x*x*(3-2*x)};
const material={
 porcelain:[.84,.835,.793,.23], ivory:[.975,.967,.91,.21], steel:[.72,.712,.666,.92],
 bright:[.91,.908,.88,.91], nickel:[.54,.552,.543,1], coal:[.14,.153,.154,.35], edge:[.27,.28,.276,.72],
 inset:[.048,.056,.06,.12], rubber:[.095,.093,.082,.06], orange:[1,.291,.035,.27], vermilion:[.855,.184,.025,.5],
 trace:[1,.65,.24,.82], gold:[.949,.71,.35,.93], pale:[1,.814,.57,.41], black:[.026,.029,.029,.08],
 pink:[1,.453,.201,.1], blue:[.19,.34,.44,.75]
};
function model(index, count){
 const data=[];let layer=0, shade,base=0;
 const normal=[0,0,1];
 function pt(p,n){data.push(p[0],p[1],p[2]+base,...n,...shade,layer)}
 function tri(a,b,c,n=normal){pt(a,n);pt(b,n);pt(c,n)}
 function diskLoop(x,y,z,w,h,r,q,turn,N){
  let out=[],u=cos(turn),v=sin(turn);r=Math.min(w/2,h/2,r);
  for(let i=0;i<4;i++){
   const cx=(i===0||i===3?1:-1)*(w/2-r),cy=i<2?h/2-r:r-h/2;
   for(let j=0;j<=N;j++){
    const angle=(i+j/N)*TAU/4,nx=cos(angle),ny=sin(angle);
    const a=cx+nx*r,b=cy+ny*r;
    out.push([[x+a*u-b*v,y+a*v+b*u,z],[cos(angle+turn)*cos(q),sin(angle+turn)*cos(q),sin(q)]])
   }
  }return out
 }
 function band(A,B){
  for(let i=0;i<A.length;i++){
   const j=(i+1)%A.length;
   pt(...A[i]);pt(...A[j]);pt(...B[j]);pt(...A[i]);pt(...B[j]);pt(...B[i])
  }
 }
 function block(x,y,z,w,h,d,r,color,bevel=0,turn=0,N=r>8?7:r>2?3:1){
  shade=material[color];
  let b=Math.min(bevel,d*.45,r*.94),top=z+d;
  const loop=(height,off=0,q=0)=>diskLoop(x,y,height,w-2*off,h-2*off,r-off,q,turn,N);
  let A=loop(z+b),B=loop(top-b);
  if(d>.1)band(A,B);
  if(b>0){
   let T=loop(top-b*.21,b*.35,.83);
   band(B,T);B=loop(top,b,TAU/4);band(T,B);band(loop(z,b,-TAU/4),A);
  }
  for(let i=1;i<B.length-1;i++)tri(B[0][0],B[i][0],B[i+1][0]);
 }
 const sq=(z,w,d,r,c,b=0)=>block(0,0,z,w,w,d,r,c,b);
 const cyl=(x,y,z,r,d,c,b=0,N=5)=>block(x,y,z,2*r,2*r,d,r,c,b,0,N);
 const circle=(z,r,d,c,b=0)=>cyl(0,0,z,r,d,c,b,24);
 function ring(z,out,inn,d,c,bevel=.7,N=100){
  shade=material[c];let b=Math.min(bevel,(out-inn)*.43,d*.45);
  function loop(r,h,t){return Array.from({length:N},(_,j)=>{let a=j*TAU/N;return [[cos(a)*r,sin(a)*r,h],[cos(a)*cos(t),sin(a)*cos(t),sin(t)]]})}
  let a=loop(out,z,0);
  for(let k of [[out,z+d-b,0],[out-b,z+d,TAU/4],[inn+b,z+d,TAU/4],[inn,z+d-b,TAU/2],[inn,z,TAU/2]]){let B=loop(...k);band(a,B);a=B}
 }
 const around=(n,f,s=0)=>{for(let j=0;j<n;j++){let a=j*TAU/n+s;f(cos(a),sin(a),a,j)}};
 const four=(s,cb)=>{for(let x of [-s,s])for(let y of [-s,s])cb(x,y)};
 function bolt(x,y,z,r=6,slot=true){
  cyl(x,y,z,r+1.1,.55,'inset');cyl(x,y,z+.47,r,1.04,'bright',.45);
  cyl(x,y,z+1.5,r*.72,.2,'nickel');cyl(x,y,z+1.68,r*.62,.28,'steel');
  if(slot)block(x,y,z+2,r*.98,r*.195,.12,.22,'inset',0,.64);
  else cyl(x,y,z+2,r*.42,.23,'inset',0,2)
 }
 function mark(x,y,z,size,c){
  // Three milled bars identify the lid in both states.
  for(let i=-1;i<=1;i++)block(x+i*size*.32,y+i*size*.05,z,size*.185,size*(i===1?.52:.86),1.05,.9,c,.4,.42)
 }
 function teeth(n,r,z,len,width,h,c,offset=0){
  around(n,(x,y,a)=>block(x*r,y*r,z,len,width,h,Math.min(.7,width*.16),c,0,a),offset)
 }
 function stud(x,y,z){cyl(x,y,z,4,6.6,'steel',.7);cyl(x,y,z+6.5,2.8,2,'nickel',.4);cyl(x,y,z+8.5,1.8,.3,'inset')}
 function padGrid(nx,ny,spacing,z,size,c){
  for(let j=0;j<nx;j++)for(let k=0;k<ny;k++)block((j-(nx-1)*.5)*spacing,(k-(ny-1)*.5)*spacing,z,size,size,.52,.27,c)
 }
 function traces(z,c,accent){
  around(4,(u,v,angle)=>{
   const lead=(x,y,w,h,k=0,col=c)=>block(u*x-v*y,u*y+v*x,z,w,h,.14,.1,col,0,k+angle);
   for(let j=-14;j<=14;j++){
    const x=j*2.94,l=9+(j+14)%5*2,q=x*.62;
    lead(x,40+l/2,.87,l);
    lead(x+q/2,40+l+Math.abs(q)/2,.87,Math.abs(q)*1.414+.45,-Math.sign(q)*Math.PI*.25);
    const t=40+l+Math.abs(q);lead(x+q,(t+97)/2,.87,97-t);
    lead(x+q,97,2.65,5,0,accent)
   }
   for(let i=-17;i<=17;i++)lead(i*4.4,108,2.25,7,0,accent)
  })
 }
 function chip(z,s=75){
  sq(z,s,4,3,'inset',.7);sq(z+4,s-6,2,2,'edge',.6);
  sq(z+6,s-15,2,2,'gold',.5);sq(z+8,s-18,1,2,'coal');sq(z+9,s-23,1,1.7,'orange');
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)block(j*8,i*8,z+10,7.4,7.4,.34,.45,(i+j)%2?'vermilion':'orange')
 }
 function baseBoard(z){
  sq(z-14,223,7,16,'rubber',1.2);sq(z-8,246,8,19,'steel',2);
  sq(z,242,11,18,'coal',1.3);sq(z+10,230,3,15,'inset',.75);
  sq(z+13,211,1,12,'edge');sq(z+14,206,1,10,'coal');
  traces(z+15,'nickel','gold');sq(z+15,105,3,6,'steel',1);sq(z+18,94,1,5,'inset');
  padGrid(12,12,7,z+19,3.8,'gold');four(99,(x,y)=>stud(x,y,z+14));
  for(let i=0;i<2;i++){
   block(121,52*i-62,z+.4,2,39,7,1.6,'steel');block(122,52*i-62,z+1.4,1.8,35,5,1.4,'black')
  }
  for(let i=0;i<16;i++)block(-70+6*i,120.9,z+2,2.6,1.3,6,.2,'inset');
 }
 function pcb(z){
  sq(z-22,236,16,15,'inset',1.2);sq(z-7,244,14,18,'orange',2);
  sq(z+7,229,.55,14,'trace');sq(z+7.55,226,.45,13,'orange');traces(z+8,'trace','pale');
  sq(z+8,100,1,9,'vermilion');chip(z+9);
  four(99,(x,y)=>stud(x,y,z+8));
  for(let f=0;f<4;f++){
   const u=cos(f*TAU/4),v=sin(f*TAU/4);
   for(let k=-2;k<=2;k++){
    const x=k*23;block(u*x-v*77,u*77+v*x,z+8.3,18,12,3,1.1,'inset',.42,f*TAU/4);
    block(u*x-v*77,u*77+v*x,z+11.3,16,10,.2,.7,'coal',0,f*TAU/4)
   }
  }
 }
 function lid(z){
  sq(z-21,238,13,17,'inset',1.3);sq(z-9,241,6,17,'nickel',1);
  sq(z-4,246,21,19,'bright',2.5);sq(z+17,241,.6,17,'porcelain');sq(z+17.6,212,1.4,14,'steel');
  sq(z+19,205,.6,11,'coal');
  for(let i=-16;i<=16;i++){
   const len=Math.abs(i)===16?174:194;
   block(5.95*i,0,z+19.6,3.48,len,10.5,1.45,'bright',.95);
  }
  sq(z+30.1,97,4.2,7,'nickel',1.6);sq(z+34.3,95,2.9,7,'ivory',1);
  mark(0,0,z+37.2,54,'orange');four(106,(x,y)=>{cyl(x,y,z+17.7,8,.4,'inset');cyl(x,y,z+18.1,6,.26,'nickel');cyl(x,y,z+18.4,4,.24,'black')});
  if(index===-1){layer=4;four(106,(x,y)=>{cyl(x,y,z+2,3.8,16,'nickel',.75);for(let j=0;j<5;j++)cyl(x,y,z+3+j*2.3,4.22,.73,'bright',.25);cyl(x,y,z+18,6.8,4,'steel',1);bolt(x,y,z+22,5.3,false)});layer=0}
  else four(106,(x,y)=>bolt(x,y,z+18.7,7,false));
  for(let i=-12;i<=12;i++)block(i*6.5,122.8,z+2,3,1.3,9,.4,'edge');
  block(122.4,59,z+2,1.5,32,5,.66,'inset');block(123.3,59,z+3,1.2,28,3,.49,'orange')
 }
 function fan(z){
  sq(z-20,237,13,15,'inset',1);sq(z-8,244,14,18,'coal',2);sq(z+6,238,2,16,'edge',.8);
  circle(z+8,107,1,'black');ring(z+8,110,105,3,'bright',.7);
  around(29,(x,y,a)=>{block(x*62,y*62,z+9,83,6.1,7,2,'nickel',1,a+.29);block(x*62,y*62,z+16,80,2,1,.7,'steel',.3,a+.29)});
  circle(z+9,40,10,'coal',2);circle(z+19,34,2,'edge',.8);circle(z+21,31,.5,'coal');mark(0,0,z+21.5,26,'ivory');
  four(98,(x,y)=>bolt(x,y,z+8))
 }
 if(index===-1){
  layer=0;lid(0);layer=1;pcb(0);layer=2;fan(0);layer=3;baseBoard(0)
 }

 if(index<=-2){
  const n=count;
  for(let i=0;i<n;i++){
   layer=i;
   const paper=index===-3;
   if(paper){
    const c=['ivory','orange','coal'][i%3];
    block(0,0,-8,219,259,3,4,c,.65);
    block(2,0,-5,209,252,10,2,'porcelain');
    block(0,0,5,219,259,3,4,c,.65);
    block(-106,0,-8,8,259,16,3,c,1);
    block(-89,0,8,1,255,.3,.2,i===0?'steel':'rubber');
    const col=i===0?'inset':'ivory';
    mark(-54,-82,8,30,i===0?'orange':col);
    for(let j=0;j<8;j++)block(-9+6*cos(j),39+j*7,8,120+30*cos(j),2,.5,.8,col)
    around(16,(x,y,a)=>block(37+x*34,-36+y*34,8,35,4,.6,1,col,0,a+.38))
   }else if(index===-2){
    const c=i===0?'orange':i%2?'coal':'bright';
    block(0,0,-9,246,193,18,11,c,1.8);
    block(0,0,9,226,174,1.6,6,i%2?'edge':i===0?'vermilion':'steel');
    block(0,0,10.6,220,169,.3,6,c);
    for(let k=0;k<16;k++)block(-94+5.8*k,96,0,2.5,1.3,5,.2,'inset');
    block(122,38,-3,3,29,6,1,'inset');block(124,38,-2,1,22,4,.3,i===0?'ivory':'orange');
    mark(0,0,11,54,i%2?'bright':i===0?'ivory':'coal');
    for(let u of [-1,1])for(let v of [-1,1])bolt(104*u,78*v,11,4)
   }else{
    ring(-9,142,55,18,i===0?'orange':i%2?'coal':'bright',2);
    teeth(38,118,9,24,5,1,i%2?'steel':'nickel');
    ring(9,79,72,1.5,i%2?'bright':'edge')
   }
  }
 }
 return new Float32Array(data)
}

function renderer(loadGeometry=(i,count)=>i<0?model(i,count):geometry(i)){
 const surface=document.createElement('canvas');
 const gl=surface.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:false});
 if(!gl)return null;
 function shader(type,src){
  const h=gl.createShader(type);gl.shaderSource(h,'#version 300 es\n'+src);gl.compileShader(h);
  if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));
  return h
 }
 const program=gl.createProgram();
 gl.attachShader(program,shader(gl.VERTEX_SHADER,`
 precision highp float;
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 norm;
 layout(location=2) in vec4 albedo;
 layout(location=3) in float part;
 uniform vec4 places[32];
 uniform vec4 view;uniform bool isProject;
 uniform vec2 angle;
 out vec3 N;out vec4 tint;out vec3 loc;out float dim;flat out float rawPart;
 void main(){
  vec4 d=places[int(part)];float a=angle.x+(isProject?0.:d.y);float b=angle.y;
  mat3 r=mat3(cos(a),sin(a),0.,-sin(a),cos(a),0.,0.,0.,1.);
  vec3 p=r*pos;
  if(isProject){p+=r*vec3(d.z,d.y,d.x);p.x+=view.w;}else{p.x+=d.z;p.z+=d.x;}
  gl_Position=vec4(p.x*view.x, (p.z*cos(b)-p.y*sin(b)+view.z)*view.y, -(p.y*cos(b)+p.z*sin(b))*.0015,1.);
  N=r*norm;tint=albedo;loc=pos;dim=d.w;rawPart=part;
 }
 `));
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`
 precision highp float;
 in vec3 N;in vec4 tint;in vec3 loc;in float dim;
 uniform vec2 angle;uniform bool picking;flat in float rawPart;
 uniform vec4 view;uniform bool isProject;out vec4 frag;
 float box(vec3 v,vec3 l,float n){return pow(max(0.,dot(v,normalize(l))),n);}
 void main(){
  vec3 n=normalize(N);
  vec3 eye=vec3(0.,cos(angle.y),sin(angle.y));
  vec3 reflected=reflect(-eye,n);
  float metal=tint.w;
  float up=max(0.,n.z);
  float lit=.65+.178*up+.26*dot(n,normalize(vec3(-.85,.31,.91)));
  float rim=pow(1.-clamp(dot(eye,n),0.,1.),4.);
  float stripe=box(reflected,vec3(-.61,.7,.16),17.)*.79+box(reflected,vec3(1.,.22,.28),40.)*.76+box(reflected,vec3(.5,-.76,.32),8.)*.31;
  float satin=.5+.5*cos(4.1*reflected.x+.016*loc.x+.022*loc.y);
  float finish=(.78+.2*satin+.12*up+stripe*.57);
  vec3 c=tint.rgb*lit*mix(1.,finish,metal)+vec3(metal*(.032*rim+.23*stripe)); if(isProject){c+=.043*rim+stripe*vec3(.12,.104,.09)*metal;c*=.86+.15*clamp(.55+n.z*.48+n.y*.22,0.,1.);}
  c*=1.-max(dim,0.)*(.34+.45*up*(1.-smoothstep(46.,158.,length(loc.xy))));
  c*=.89+.11*smoothstep(-15.,9.,loc.z);
  if(isProject&&dim<0.)c+=(-dim)*(.09+rim*.37)*vec3(1.,.55,.27);
  // Use independent channels so a partially covered edge of part 3
  // cannot be mistaken for part 1 or part 2 by multisample antialiasing.
  vec3 id=isProject?vec3(float(rawPart==0.),float(rawPart==1.),float(rawPart==2.)):vec3((1.+rawPart)/40.,0.,0.);
  frag=picking?vec4(id,1.):vec4(c,1.);
 }
 `));gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 const vars=['view','angle','places','picking','isProject'].map(n=>gl.getUniformLocation(program,n));
 const memory=new Map();
 function get(i, count){
  if(memory.has(i))return memory.get(i);
  if(memory.size>=6){let [key,old]=memory.entries().next().value;gl.deleteBuffer(old.b);gl.deleteVertexArray(old.va);memory.delete(key)}
  const arr=loadGeometry(i,count),b=gl.createBuffer(),va=gl.createVertexArray();
  gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);
  [3,3,4,1].forEach((size,j)=>{gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,size,gl.FLOAT,false,44,[0,12,24,40][j])});
  const r={b,va,size:arr.length/11};memory.set(i,r);return r
 }
 return function(target,i,yaw,pitch,scale,parts,shift,pick,offset=0){
  const A=get(i,parts.length),w=target.width,h=target.height;
  if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h}
  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.bindVertexArray(A.va);gl.uniform4f(vars[0],2*scale/w,2*scale/h,shift,offset);gl.uniform1i(vars[4],i>=0?1:0);
  gl.uniform2f(vars[1],yaw,pitch);gl.uniform4fv(vars[2],parts.flat());
  gl.uniform1i(vars[3],pick?1:0);gl.drawArrays(gl.TRIANGLES,0,A.size);
  if(pick){
   const result=new Uint8Array(4);
   gl.readPixels(Math.floor(pick[0]*w),Math.floor((1-pick[1])*h),1,1,gl.RGBA,gl.UNSIGNED_BYTE,result);
   if(i<0)return Math.round(result[0]*40/255)-1;
   const coverage=Math.max(result[0],result[1],result[2]);
   return coverage?result.indexOf(coverage):-1
  }
  const ctx=target.getContext('2d');ctx.clearRect(0,0,w,h);ctx.drawImage(surface,0,0);
 }
}


Object.assign(material,{midnight:[.054,.095,.135,.43],mint:[.25,.88,.68,.25],forest:[.034,.24,.203,.27]});


// Camera fits from the Higgsfield scene, in catalogue order. Each row holds
// the name, yaw, pitch, extent and three displacement vectors in millimetres.
const blueprints=[
 ['Studio microphone', .34,.29,470, [[-64,0,48],[59,0,0],[0,0,-50]]],
 ['Network switch',-.21,.47,480, [[0,-40,36],[-8,0,0],[14,88,-25]]],
 ['Cantilever test rig',.35,.31,487, [[-39,0,0],[22,0,38],[48,0,-38]]],
 ['Research desk',-.24,.65,462, [[-46,0,-13],[37,0,0],[31,0,85]]],
 ['Process line',.28,.36,490, [[-34,0,-32],[0,0,5],[36,0,64]]],
 ['Optical bench',-.28,.31,494, [[-35,0,25],[0,0,-47],[35,0,25]]],
 ['Safety lock',.35,.32,468, [[0,0,65],[0,0,-20],[85,25,-36]]],
 ['Vehicle',-.46,.32,510, [[4,0,78],[0,0,-3],[0,0,-54]]],
 ['Skill graph',.27,.33,492, [[-38,0,22],[0,0,0],[42,0,-16]]],
 ['Cloud infrastructure',-.31,.32,478, [[-53,0,0],[0,0,56],[53,0,0]]],
 ['Document index',-.42,.43,449, [[0,-45,-10],[0,65,-26],[0,47,66]]],
 ['Development workstation',.35,.29,481, [[0,0,56],[0,0,-15],[0,44,-31]]],
 ['Question sheet',-.25,.86,442, [[-31,0,-14],[1,-9,23],[57,4,47]]]
];
function instrument(index){
 const S=[],pi=Math.PI,half=pi/2;
 let part=0;
 const piece=(shape,c,x,y,z,w,h,d,b=0,rx=0,ry=0,rz=0)=>S.push([part,shape,c,x,y,z,w,h,d,b,rx,ry,rz]);
 const box=(...a)=>piece('b',...a),disc=(c,x,y,z,r,d,b=0,rx=0,ry=0)=>piece('c',c,x,y,z,r*2,r*2,d,b,rx,ry);
 const ball=(c,x,y,z,r,h=r,d=r)=>piece('s',c,x,y,z,r*2,h*2,d*2);
 const line=(c,p,q,r)=>{let [x,y,z]=p,[a,b,d]=q,A=a-x,B=b-y,C=d-z;
 piece('c',c,(x+a)/2,(y+b)/2,(z+d)/2,r*2,r*2,Math.hypot(A,B,C),0,0,Math.atan2(Math.hypot(A,B),C),Math.atan2(B,A))};
 const tube=(c,v,r)=>{v.forEach((p,j)=>{if(j)line(c,v[j-1],p,r);if(j&&j<v.length-1)ball(c,...p,r)})};
 const samples=(n,f)=>Array.from({length:n},(_,i)=>f(i/(n-1),i));
 const circle=(n,f)=>samples(n,(_,i)=>f(2*pi*i/n,i));
 const face=(c,x,y,z,r,d=2,b=0)=>disc(c,x,y,z,r,d,b,half);
 const screws=(xs,ys,z)=>{for(const x of xs)for(const y of ys){disc('nickel',x,y,z,3.6,1.8,.6);box('coal',x,y,z+1,4,.94,.3,.1,0,0,.6)}};
 const accent='orange',metal='bright',black='coal',ink='inset',dark='edge',white='ivory';
 if(index===0){
  // Slotted broadcast capsule, pivot yoke, weighted plinth.
  disc(ink,0,0,68,49,133,14);
  for(let i=0;i<12;i++)disc(i===1?accent:metal,0,0,8+i*11,53.8,6,2);
  for(let i of [-1,1])box(metal,0,51*i,68,15,7,133,3);
  for(let z of [-1,143]){disc('steel',0,0,z,53,14,5);disc(black,0,0,z+Math.sign(z)*8,43,4,1)}
  for(let j=-4;j<=4;j++)box('nickel',j*7,0,154,3,2*Math.sqrt(38*38-j*j*49),2,.8);
  face(black,0,56,69,17,5,2);face(accent,0,59,69,13,3,1);
  for(let i=-2;i<=2;i++)box(white,i*3,61,69,1.6,1,15-4*Math.abs(i),.4);
  part=1;
  for(const a of [-1,1]){
   box(black,a*70,0,9,12,31,128,5);
   for(let [x,r,k] of [[60,13,'steel'],[77,20,'nickel'],[84,14,black],[88,8,accent]])disc(k,a*x,0,60,r,x===60?18:6,1.4,0,half)
  }
  box(black,0,0,-53,151,31,15,6);disc('nickel',0,0,-66,20,14,3);
  part=2;disc(metal,0,0,-110,13,76,2);disc(black,0,0,-143,19,19,2);disc(accent,0,0,-131,18,5);
  disc(black,0,0,-159,80,19,6);disc(ink,0,0,-171,75,6,2);disc('nickel',0,0,-150,61,2);
 }else if(index===1){
  // Lid, switching fabric and three pull-out patch leads.
  box('steel',0,-25,47,335,179,9,4);
  for(let x=-12;x<=12;x++)box(black,9*x,-33,51.7,4,76,1,0.48);
  screws([-153,153],[-100,49],52);
  part=1;box(dark,0,-25,-32,332,176,11,4);box('forest',0,-25,-23,318,166,6,2);
  box(black,0,63,-5,337,16,65,4);
  for(let x of [-161,161])box('nickel',x,-26,5,11,175,72,2);
  for(let x of [-99,0,99]){box(ink,x,-36,-10,76,80,16,3);for(let j=-5;j<=5;j++)box('nickel',x+j*6,-36,10,3.5,74,24,1)}
  for(let j=0;j<10;j++){let x=j*31-139;
   box('nickel',x,72,-6,28,6,24,1);box(ink,x,75,-6,23,4,17,1);
   for(let i=-3;i<=3;i++)box('gold',x+i*2.6,77,-11,1.1,1,3);
   face([1,4,8].includes(j)?'mint':'steel',x-7,72,17,2.4);
  }
  part=2;
  [1,4,8].forEach((i,k)=>{let x=i*31-139,c=k===1?'ivory':accent;
   box('steel',x,85,-6,22,26,16,1.7);box(c,x,103,-6,24,22,19,3);
   for(let n=0;n<4;n++)box(c,x,115+5*n,-6,19-2*n,4,15-n*1.5,1);
   tube(c,samples(12,t=>[x+Math.sin(t*pi/2)*34,132+66*t,-6-66*t*t]),5.1)
  });
 }else if(index===2){
  box(black,-19,0,-110,303,127,19,5);box('nickel',-122,0,-22,68,95,165,4);
  box(black,-122,0,81,70,94,19,3);screws([-143,-101],[-32,32],91);
  for(let x of [-141,-103]){face(black,x,49,5,7,4);face('steel',x,52,5,4)}
  box('steel',-116,0,-93,104,121,16,3);screws([-158,-73],[-41,41],-84);
  part=1;box('steel',22,0,66,298,58,10,2);
  for(let j=0;j<=23;j++)box(black,-80+j*10,24,71.3,1,j%5?8:17,.7);
  for(let j=0;j<4;j++)box('orange',-68+j*6,29.6,66,4,1,9);
  part=2;box(black,138,0,53,25,69,16,2);
  tube('nickel',[[138,-32,54],[138,-32,17],[138,0,4],[138,32,17],[138,32,54]],3);
  disc('nickel',138,0,-20,4,52);for(let i=0;i<3;i++)disc(i===2?'vermilion':accent,138,0,-64+i*16,33,15,2);
  disc(black,138,0,-73,22,6,1);
 }else if(index===3){
  for(let a of [-1,1]){
   part=a===-1?0:1;
   box(black,79*a,0,-42,159,210,8,3,0,-.076*a);
   box('porcelain',77*a,0,-25,152,203,28,5,0,-.076*a);
   for(let j=0;j<5;j++)box('nickel',78*a,101,-35+j*4,148,1,1,0,0,-.076*a);
   box(white,77*a,0,-8,152,205,5,2,0,-.076*a);
   for(let j=0;j<17;j++)box(j===0?accent:dark,77*a,-80+j*10,-5,110-(j%5===4?36:0),j?1.6:5,1,0,0,-.076*a)
  }
  box(accent,14,79,-8,11,94,2,1);
  part=2;
  const loop=(r,z,w,c)=>tube(c,samples(37,t=>[41+cos(t*2*pi)*r,-6+sin(t*2*pi)*r,z]),w);
  loop(65,19,6,'coal');loop(65,24,2,'steel');loop(59,22,1.7,'orange');
  line('nickel',[88,41,19],[123,76,19],8);line('coal',[109,62,19],[177,130,19],14);line('orange',[170,123,19],[178,131,19],14);
 }else if(index===4){
  for(let x of [-122,122])for(let y of [-52,52]){box('nickel',x,y,-76,17,19,88,2);box(black,x,y,-117,31,29,7,2)}
  for(let y of [-64,64])box(black,0,y,-38,336,14,37,4);
  part=1;
  for(let j=0;j<=14;j++){let x=-151+21.6*j;disc('steel',x,0,-29,10,121,1,half);face('bright',x,72,-29,6,4,1);face(ink,x,74,-29,3)}
  part=2;
  for(let j=-1;j<=1;j++){let x=j*102,c=j?'porcelain':'orange';box(c,x,0,20,80,81,78,3);box(j?'orange':'ivory',x,0,59,14,82,1);box(j?'orange':'ivory',x,41,45,14,1,30);for(let i=-4;i<=4;i++)box(black,x+11+i*2.5,41,4,i%3?1:2,1,11)}
 }else if(index===5){
  // Collimated light, prism and detector.
  box(black,-119,0,4,83,90,94,8);disc('steel',-73,0,4,39,14,2,0,half);disc(ink,-63,0,4,32,9,2,0,half);
  for(let x=-149;x<-100;x+=7)box('nickel',x,45,5,3,2,63);
  line('orange',[-61,0,4],[0,0,4],2.5);
  part=1;
  for(let y of [-26,26])line('steel',[-168,y,-69],[168,y,-69],7);
  for(let x of [-117,0,129]){box(dark,x,0,-74,44,91,32,4);box('nickel',x,0,-49,17,21,28)}
  piece('t','blue',0,0,4,114,110,89,4,0,0,.2);
  for(let j=-2;j<=2;j++)line(['blue','mint','gold','orange','vermilion'][j+2],[18,0,3],[122,0,j*17],2.4);
  part=2;box(black,132,0,4,22,119,127,6);box('ivory',117,0,4,9,106,111,2);
  for(let i=-4;i<=4;i++)box('nickel',111,0,i*11,1,97,1);
 }else if(index===6){
  tube('steel',[[-59,0,22],...samples(29,t=>[-59*cos(t*pi),0,73+59*sin(t*pi)]),[59,0,22]],15);
  part=1;box('orange',0,0,-40,185,96,148,16);
  for(let z of [-100,22])box('vermilion',0,0,z,184,96,4,2);
  face('nickel',0,50,-39,33,10,3);face('coal',0,56,-39,27,5,1);face('black',0,60,-35,10,3);box('black',0,60,-46,9,3,22,1);
  part=2;box('gold',42,83,-36,89,13,15,2);for(let x of [21,35,47,66])box('gold',x,83,-45,8,12,14-(x%5),2);
  face('gold',94,83,-37,29,14,2);face('coal',94,83,-37,13,15,2);
 }
 else if(index===7){
  // Scale vehicle with separate glazing, coachwork and wheel assemblies.
  ball('midnight',-14,0,18,105,64,54);box('steel',-17,0,64,93,91,14,6);
  for(let a of [-1,1]){line('nickel',[-65,44*a,61],[-109,51*a,30],4);line('steel',[32,44*a,62],[84,57*a,25],4);line('nickel',[-24,51*a,62],[-22,65*a,14],4);box('steel',63,a*72,31,21,13,10,4)}
  part=1;
  box('steel',0,0,-8,340,146,75,29);box('steel',111,0,18,110,138,22,10);box('coal',0,0,-42,329,145,13,6);
  for(const a of [-1,1]){
   box(ink,166,0,-14,14,94,26,4);box('ivory',163,a*49,9,15,29,11,5);
   box('orange',-168,a*42,6,9,44,16,4);box(dark,4,a*73,3,18,2,3,1);box('orange',0,73*a,-31,148,2,3);
  }
  part=2;
  for(let x of [-106,106])for(let a of [-1,1]){
   face('rubber',x,76*a,-39,42,29,7);face('nickel',x,91*a,-39,30,3,1);face(ink,x,93*a,-39,26,2);
   circle(9,t=>line('steel',[x,95*a,-39],[x+25*cos(t),95*a,-39+25*sin(t)],2.7));
   face(accent,x,96*a,-39,8,4,1);
  }
 }else if(index===8){
  const nodes=[[-140,-22,15],[-97,39,91],[-106,52,-57],[-79,-48,-88],[0,0,0],[22,-59,105],[10,66,-109],[121,6,83],[113,48,-50],[145,-66,-29]];
  for(let [a,b] of [[0,1],[0,2],[2,3],[1,4],[3,4],[2,4],[1,5],[3,6],[4,5],[4,6],[4,7],[4,8],[5,7],[6,8],[7,9],[7,8],[8,9],[4,9]]){
   part=b<4?0:a>=7?2:1;line(a===4?accent:'nickel',nodes[a],nodes[b],a===4?4:3)
  }
  nodes.forEach((p,i)=>{part=i<4?0:i<7?1:2;ball(i===4?accent:(i%3?black:'steel'),...p,i===4?38:i%2?24:19)})
 }else if(index===9){
  for(let j=-1;j<=1;j++){
   part=1+j;let x=j*99,y=j?22:-55,z=j?-10:12;box('coal',x,y,z,91,110,211,5);
   box(dark,x,y,z+105,83,102,2,1);
   for(let k=-4;k<=4;k++){
    box(j?'steel':'nickel',x,y+56,z+21*k,83,8,19,2);
    box(ink,x-6,y+61,z+21*k,60,4,12,1);
    for(let m=-4;m<=5;m++)box(dark,x-10+m*5,y+64,z+21*k,2,2,10);
    face(k%3?'orange':'mint',x+32,y+60,z+21*k,3,3)
   }
   for(let k=-5;k<=5;k++)box(ink,x+6*k,y,z+107,3,70,2)
  }
 }else if(index===10){
  box('steel',0,-58,0,220,145,202,8);
  box('nickel',0,15,0,204,5,182,2);box(ink,0,19,-29,189,5,119,1);
  box('coal',0,21,62,81,8,13,3);
  part=1;box('steel',0,96,-89,192,161,10,2);box('steel',0,171,-37,212,15,126,5);
  for(let x of [-92,92])box('nickel',x,96,-51,8,150,73,2);
  box('coal',0,184,-31,78,15,14,5);box('ivory',0,180,3,56,3,18);
  part=2;
  for(let i=0;i<9;i++){
   const y=32+i*15,z=6-i*5,c=i%3===2?'orange':i%2?'pale':'ivory';
   box(c,0,y,z,171,7,138,2);box(c,51*(i%3-1),y,z+74,51,7,18,3);
   for(let k=0;k<4;k++)box('edge',-28,y+4,z+49-k*5,80-k*8,1,1)
  }
 }else if(index===11){
  box('nickel',0,0,40,318,18,201,8);box(ink,0,9,40,313,8,194,4);box('midnight',0,14,40,296,2,175,1);
  const towers=[.9,.67,.5];
  for(let j=0;j<3;j++)box('orange',-19+j*19,16,41,12,2,80*towers[j],.8,0,.42,0);
  for(let j=-6;j<=6;j++)box(j%4?'blue':'mint',-93,16,40+j*9,27+15*cos(j),1,2);
  part=1;box('nickel',0,-12,-85,51,20,72,4);box('steel',0,0,-119,109,74,9,4);
  part=2;box('steel',0,93,-118,247,75,9,4);
  for(let j=0;j<4;j++)for(let k=-7;k<=7;k++)box(k===7&&!j?accent:black,k*15.8,68+16*j,-110,14,14,7,2);
  ball('ivory',149,96,-115,18,33,13)
 }else if(index===12){
  box('coal',0,0,-39,219,307,14,6);box('porcelain',0,0,-28,196,282,8,3);
  for(let y=-105;y<-37;y+=10)box('edge',-2,y,-23,144+(y%3)*8,2,1);
  part=1;box('steel',0,-133,-12,103,22,10,3);box(ink,0,-126,-8,86,10,5,2);
  for(let j=0;j<4;j++){
   let y=-9+j*37;
   disc('nickel',-64,y,-22,11,1);disc(j===1?'orange':'ivory',-64,y,-21,8,1);
   box(j===1?'orange':'edge',9,y,-22,100-12*cos(j),j===1?9:3,1)
  }
  part=2;line('orange',[84,-113,-13],[84,76,-13],8.8);
  for(let n=0;n<9;n++)line('pale',[84,76+n*3,-13],[84,79+n*3,-13],9-n);
  line(black,[84,102,-13],[84,109,-13],1.8);
  line('nickel',[84,-107,-13],[84,-87,-13],9);line('pink',[84,-122,-13],[84,-107,-13],8.5)
 }
 return S
}

function geometry(index){return packGeometry(instrument(index))}

// Shared mesh packer for the live mechanisms and offline instrument renders.
function packGeometry(arr){
 let packed=[],layer=0,color,m,centre;
 function put([p,n]){
  const [a,b,c,d,e,f,g,h,i]=m,[x,y,z]=p,[X,Y,Z]=n;
  let U=centre[0]+x*a+y*b+z*c,V=centre[1]+x*d+y*e+z*f,W=centre[2]+x*g+y*h+z*i;
  packed.push(U,V,W,a*X+b*Y+c*Z,d*X+e*Y+f*Z,g*X+h*Y+i*Z,...color,layer);
 }
 function strip(p,q){
  for(let i=0;i<p.length;i++){const j=(i+1)%p.length;put(p[i]);put(p[j]);put(q[i]);put(q[i]);put(p[j]);put(q[j])}
 }
 for(let [k,type,shade,x,y,z,w,h,d,B,ax,ay,az] of arr){
  center(k,shade,x,y,z,ax,ay,az);
  function center(k,shade,x,y,z,ax,ay,az){
   layer=k;color=material[shade];centre=[x,y,z];
   const a=cos(ax),b=sin(ax),c=cos(ay),s=sin(ay),e=cos(az),f=sin(az);
   m=[c*e,b*s*e-a*f,a*s*e+b*f,c*f,b*s*f+a*e,a*s*f-b*e,-s,b*c,a*c];
  }
  const small=Math.min(w,h)<8,steps=small?12:w>=58?56:26;
  if(type==='s'){
   let last,count=small?6:16;
   for(let row=0;row<=count;row++){
    let v=(row/count-.5)*Math.PI,loop=Array.from({length:steps},(_,j)=>{
     let u=j*TAU/steps,a=cos(v)*cos(u),b=cos(v)*sin(u),c=sin(v),l=Math.hypot(a/w,b/h,c/d);
     return [[a*w/2,b*h/2,c*d/2],[a/w/l,b/h/l,c/d/l]]
    });if(last)strip(last,loop);last=loop
   }continue
  }
  let bevel=Math.min(B,w*.41,h*.41,d*.41);
  function ring(z,inset,angle){
   let out=[],p=cos(angle),q=sin(angle);
   if(type==='b'){
    const r=Math.max(.001,Math.min(w*.499,h*.499,B*1.15)),n=B>.2?4:1;
    for(let l=0;l<4;l++)for(let j=0;j<=n;j++){
     let u=(l+j/n)*TAU/4,A=cos(u),D=sin(u);
     out.push([[(l===0||l===3?1:-1)*(w/2-r)+A*(r-inset),(l<2?1:-1)*(h/2-r)+D*(r-inset),z],[A*p,D*p,q]])
    }
   }else{
    const n=type==='t'?3:steps;
    for(let j=0;j<n;j++){
     let u=TAU*j/n,A=cos(u),D=sin(u);
     out.push([[A*(w/2-inset),D*(h/2-inset),z],[A*p,D*p,q]])
    }
   }return out
  }
  const lo=ring(-d/2+bevel,0,0),hi=ring(d/2-bevel,0,0);
  strip(lo,hi);
  for(let s of [-1,1]){
   let last=s<0?lo:hi;
   if(bevel>.1)for(let i=1;i<=3;i++){
    let a=s*i*TAU/12,L=ring(s*(d/2-bevel)+bevel*sin(a),bevel*(1-cos(a)),a);
    strip(last,L);last=L
   }
   let lid=ring(s*d/2,bevel,s*TAU/4);
   for(let i=1;i<lid.length-1;i++){put(lid[0]);put(lid[i]);put(lid[i+1])}
  }
 }
 return new Float32Array(packed)
}
// Project transforms share one progress value. The WebGL shader rotates each
// local displacement with the assembly, including offsets toward the viewer.
function easingLayout(index,f,yaw,tilt,k,selected){
 let vec=blueprints[index][4];
 return vec.map(([x,y,z],j)=>{
  let n=clamp(f+(1-j)*sin(f*Math.PI)*.084),u=n*(1+(selected===j?.21*k:0));
  return [z*u,y*u,x*u,selected<0?0:selected===j?-k:k*.60]
 })
}
function boundsAt(index,parts,yaw,tilt){
 let l=1e5,t=-1e5,r=-1e5,b=1e5;
 const C=cos(yaw),S=sin(yaw),U=cos(tilt),V=sin(tilt);
 const list=boxCache[index]??=instrument(index).map(([j,type,col,x,y,z,w,h,d,B,a,p,c])=>{
  const e=cos(a),f=sin(a),g=cos(p),s=sin(p),m=cos(c),n=sin(c);
  return [j,type,x,y,z,[m*g*w,n*g*w,-s*w],[(m*s*f-n*e)*h,(n*s*f+m*e)*h,g*f*h],[(m*s*e+n*f)*d,(n*s*e-m*f)*d,g*e*d]]
 });
 for(let [j,type,x,y,z,A,B,D] of list){
  let [dz,dy,dx]=parts[j];x+=dx;y+=dy;z+=dz;
  const sx=C*x-S*y,sy=U*z-V*(S*x+C*y);
  const ext=(a,b,c)=>(type==='s'?Math.hypot(a,b,c):type==='c'?Math.hypot(a,b)+Math.abs(c):Math.abs(a)+Math.abs(b)+Math.abs(c))/2;
  const P=v=>C*v[0]-S*v[1],Q=v=>U*v[2]-V*(S*v[0]+C*v[1]);
  const ex=ext(P(A),P(B),P(D)),ey=ext(Q(A),Q(B),Q(D));
  l=Math.min(l,sx-ex);r=Math.max(r,sx+ex);t=Math.max(t,sy+ey);b=Math.min(b,sy-ey)
 }
 return [l,r,b,t]
}
const boxCache={};
// Local x, y, z on the three physical pieces of each instrument. A model's
// bounding-box centre can lie in empty space or behind a different piece.
const handles=[
 [[0,51,103],[70,0,60],[4,42,-150]],          // Microphone
 [[45,-35,52],[-74,76,0],[109,105,-6]],      // Switch
 [[-122,47,-12],[24,0,71],[138,21,-59]],    // Cantilever
 [[-87,4,-5],[75,76,-5],[110,63,19]],       // Research desk
 [[-109,70,-42],[151,0,-19],[0,3,59]],      // Process line
 [[-119,45,4],[0,0,7],[132,-9,52]],         // Optical bench
 [[0,0,132],[-42,48,-20],[61,83,-36]],      // Lock
 [[-18,29,56],[-14,73,-15],[106,96,-39]],   // Vehicle
 [[-97,39,91],[0,0,0],[113,48,-50]],        // Skill graph
 [[-99,81,-31],[0,2,75],[99,81,11]],        // Racks
 [[-44,-68,101],[0,184,-31],[30,136,27]],   // Document index
 [[69,15,58],[0,-2,-81],[-66,93,-107]],     // Workstation
 [[-27,-74,-23],[-64,28,-20],[84,-5,-13]]   // Question sheet
];
// When parts line up along the camera axis, keep the rings individually
// tappable. The selected point stays fixed at the start of its leader.
function separateHandles(points,selected){
 for(let pass=0;pass<5;pass++){
  let clear=true;
  for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
   const a=points[i],b=points[j];
   const dx=b[0]-a[0],dy=b[1]-a[1],distance=Math.hypot(dx,dy);
   if(distance>=24)continue;
   clear=false;
   const x=distance?dx/distance:1,y=distance?dy/distance:0;
   const move=24-distance;
   const left=i===selected?0:j===selected?move:move/2;
   a[0]-=x*left;a[1]-=y*left;
   b[0]+=x*(move-left);b[1]+=y*(move-left);
  }
  if(clear)break;
 }
}
// Project just the displacement of a part. Remember the pointer relative to
// that origin so the same surface point follows the piece as it separates.
function displacement([z,y,x],yaw,tilt){
 return [x*cos(yaw)-y*sin(yaw),z*cos(tilt)-(x*sin(yaw)+y*cos(yaw))*sin(tilt)]
}
function locateHit([canvas,,yaw,tilt,s,parts,cz,,cx],[u,v],id){
 const [dx,dy]=displacement(parts[id],yaw,tilt);
 return {id,yaw,tilt,x:(u-.5)*canvas.width/s-cx-dx,y:(.5-v)*canvas.height/s-cz-dy}
}
function prop(render3D,vp,canvas,index,x,selected,k,yaw,tilt,scaleFactor,floor,line,reveal,hit){
 const w=vp.clientWidth,h=vp.clientHeight;
 const parts=easingLayout(index,x,yaw,tilt,k,selected);
 const [l,r,b,t]=boundsAt(index,parts,yaw,tilt);
 const width=w*(1-.42*reveal),top=26*(1-reveal);
 // The label and the leader follow the same motion as the model, including
 // a reversal or a switch to reduced motion midway through the selection.
 vp.style.setProperty('--metrics-opacity',String(clamp(reveal*2-.7)));
 const scale=Math.min(width*.90/(r-l),(h-top)*.84/(t-b),Math.min(w*1.08,h*1.23)/blueprints[index][3]*(1.16-.13*x));
 const centreX=-(l+r)/2+(width-w)/(2*scale),centreZ=-(t+b)/2+4-top/(2*scale);
 floor.style.left=width/2+'px';
 const points=handles[index].map(([x,y,z],id)=>{
  const [dx,dy]=displacement(parts[id],yaw,tilt);
  const exact=hit?.id===id&&hit.yaw===yaw&&hit.tilt===tilt;
  const [ax,ay]=exact?[hit.x,hit.y]:displacement([z,y,x],yaw,tilt);
  return [w/2+(ax+dx+centreX)*scale,h/2-(ay+dy+centreZ)*scale];
 });
 separateHandles(points,selected);
 points.forEach(([px,py],id)=>{
  const spot=line.children[id+1];
  spot.setAttribute('transform','translate('+px+' '+py+')');
  spot.classList.toggle('active',selected===id);
  if(id===selected)line.firstElementChild.setAttribute('d','M'+px+' '+py+' H'+w*.553+' L'+w*.594+' '+h*.5);
 });
 let args=[canvas,index,yaw,tilt,scale*scaleFactor,parts,centreZ,null,centreX];
 floor.style.top=(h/2-((b+centreZ)*scale))+'px';floor.style.width=((r-l)*scale*1.12)+'px';floor.style.opacity=1-.47*x;
 if(render3D)render3D(...args);else sketch(canvas,index,scale*scaleFactor,yaw,tilt,parts,centreX,centreZ);
 return {args,points}
}
// Use the fallback's own projected triangles and painter order. A rectangular
// hit area cannot distinguish holes in the model or overlapping surfaces.
function pickSketch([canvas,index,yaw,tilt,s,parts,cz,,cx],point){
 return sketch(canvas,index,s,yaw,tilt,parts,cx,cz,point)
}
function sketch(canvas,index,s,yaw,tilt,parts,cx,cz,point){
 const c=canvas.getContext('2d');
 if(!point)c.clearRect(0,0,canvas.width,canvas.height);
 c.save();c.translate(canvas.width/2+s*cx,canvas.height/2-s*cz);c.scale(s,-s);
 const data=geometry(index),polys=[];
 let id=-1,depth=-Infinity;
 const xHit=point?(point[0]-.5)*canvas.width/s-cx:0,yHit=point?(.5-point[1])*canvas.height/s-cz:0;
 for(let j=0;j<data.length;j+=33){
  let points=[],q=0,[z,y,x]=parts[data[j+10]];
  for(let n=j;n<j+33;n+=11){
   let X=data[n]+x,Y=data[n+1]+y,Z=data[n+2]+z,K=Y*cos(yaw)+X*sin(yaw);
   points.push([X*cos(yaw)-Y*sin(yaw),Z*cos(tilt)-K*sin(tilt)]);
   q+=K*cos(tilt)+Z*sin(tilt);
  }
  if(point){
   if(q<depth)continue;
   const side=([a,b],[x,y])=>(x-a)*(yHit-b)-(y-b)*(xHit-a);
   const a=side(points[0],points[1]),b=side(points[1],points[2]),d=side(points[2],points[0]);
   if((a||b||d)&&((a>=0&&b>=0&&d>=0)||(a<=0&&b<=0&&d<=0))){depth=q;id=data[j+10]}
   continue
  }
  const f=(.76+.18*data[j+5]+.14*data[j+4])*(1-.45*parts[data[j+10]][3]);
  polys.push([q,points,'rgb('+[6,7,8].map(d=>Math.round(255*data[j+d]*f)).join(',')+')'])
 }
 c.lineWidth=.65;
 for(let [,p,color] of polys.sort((a,b)=>a[0]-b[0])){c.beginPath();c.moveTo(...p[0]);c.lineTo(...p[1]);c.lineTo(...p[2]);c.closePath();c.fillStyle=c.strokeStyle=color;c.fill();c.stroke()}
 c.restore();
 return id
}


export { renderer, packGeometry, blueprints, curve, clamp, sin, cos, prop, pickSketch, locateHit };
