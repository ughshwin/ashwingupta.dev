// Second design round. The contours are computed isolines; the spatial
// studies use an isometric projection rather than a flat decorative tile.
export const depthStudies = [
  {id:'terrain',name:'Contour terrain',detail:'Cartographic ridges, nested elevation lines and a field that reshapes around your movement.'},
  {id:'ribbons',name:'Folded field',detail:'Compressed and expanded contour bands flow diagonally across the site, with lines curling around your pointer.'},
  {id:'vortex',name:'Vortex field',detail:'Paired swirls wrap around open spaces and deform locally as you explore.'},
  {id:'resonance',name:'Resonance contours',detail:'Two intersecting wave sources form changing interference contours; your pointer becomes a third source.'},
  {id:'mesh-relief',name:'Elastic spatial mesh',detail:'A projected surface rises and settles, with the pointer bending the geometry in depth.'},
  {id:'voxel-relief',name:'Terraced grid',detail:'A graphite drafting lattice with solid, stepped relief that lifts and settles as you move across it.'},
  {id:'planes',name:'Suspended coordinate planes',detail:'Multiple drafted planes float at different depths, connected by fine vertical guides.'},
  {id:'routing-space',name:'Spatial signal routing',detail:'Raised monochrome channels carry moving packets, while your cursor selects a new destination across the lattice.'},
];
const ids=new Set(depthStudies.map(s=>s.id));
export const isDepthStudy=id=>ids.has(id);

const PI=Math.PI, TAU=2*PI;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const sq=x=>x*x;
const exp=x=>Math.exp(-x);
const fract=x=>x-Math.floor(x);
const hash=n=>fract(Math.sin(n*127.1+311.7)*43758.5453);
const lerp=(a,b,f)=>a+(b-a)*f;
const near=(x,y,p,r)=>p.active*exp((sq(x-p.x)+sq(y-p.y))/sq(r));
const smooth=(v)=>{v=clamp(v,0,1);return v*v*(3-2*v);};
function line(c,points,color,opacity,width=.85,close=false){
  if(points.length<2)return;
  c.globalAlpha=clamp(opacity,0,1);c.strokeStyle=color;c.lineWidth=width;
  c.beginPath();c.moveTo(points[0][0],points[0][1]);
  for(let i=1;i<points.length;i++)c.lineTo(points[i][0],points[i][1]);
  if(close)c.closePath();c.stroke();
}
function fill(c,points,color,opacity){
  c.globalAlpha=clamp(opacity,0,1);c.fillStyle=color;c.beginPath();
  c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  c.closePath();c.fill();
}
function mark(c,x,y,r,color,opacity){
  c.fillStyle=color;c.globalAlpha=clamp(opacity,0,1);c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}
function cross(c,x,y,z,color,opacity){
  line(c,[[x-z,y],[x+z,y]],color,opacity,.9);
  line(c,[[x,y-z],[x,y+z]],color,opacity,.9);
}
function cursorWarp(x,y,p,radius,power){
  const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);
  const f=p.active*exp(sq(d/radius))*power;
  return [x+(dx/(d+12))*f,y+(dy/(d+12))*f];
}
function weights(state,palette){
  return state.strength*(palette.dark?1.13:1);
}
// Editorial emphasis is stronger on the periphery and in the model area,
// where there is space for an illustrative backdrop. This is not a content mask.
function emphasis(x,y,w,h){
  return .55+.45*smooth(Math.max(Math.abs(x/w-.48)*1.8,Math.abs(y/h-.48)*1.6));
}
function strokeSegment(c,x1,y1,x2,y2){c.moveTo(x1,y1);c.lineTo(x2,y2);}

// Interpolate scalar field crossings along each edge of a marching-squares
// cell. Disambiguate saddles by its center value, preserving contour topology.
function contours(c,state,palette,field,levels,step,accentEvery=4){
  const {w,h,p}=state,a=weights(state,palette);
  const cols=Math.ceil(w/step)+2,rows=Math.ceil(h/step)+2;
  const vals=new Float64Array(cols*rows);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)vals[j*cols+i]=field((i-1)*step,(j-1)*step);
  for(let l=0;l<levels.length;l++){
    const threshold=levels[l],major=l%accentEvery===0;
    const highlight=p.active>.02?new Path2D():null;
    function segment(first,second){
      strokeSegment(c,...first,...second);
      if(highlight&&Math.hypot((first[0]+second[0])/2-p.x,(first[1]+second[1])/2-p.y)<(state.mobile?78:130)){
        highlight.moveTo(...first);highlight.lineTo(...second);
      }
    }
    c.beginPath();
    for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
      const k=j*cols+i,z0=vals[k],z1=vals[k+1],z2=vals[k+cols+1],z3=vals[k+cols];
      const min=Math.min(z0,z1,z2,z3),max=Math.max(z0,z1,z2,z3);
      if(threshold<=min||threshold>max)continue;
      const z=[z0,z1,z2,z3];
      const x=(i-1)*step,y=(j-1)*step, corners=[[x,y],[x+step,y],[x+step,y+step],[x,y+step]];
      const hits=[];
      for(let e=0;e<4;e++){
        const v0=z[e],v1=z[(e+1)%4];
        if((v0>=threshold)===(v1>=threshold))continue;
        const f=(threshold-v0)/(v1-v0);
        const b=corners[e],d=corners[(e+1)%4];
        hits.push([lerp(b[0],d[0],f),lerp(b[1],d[1],f)]);
      }
      if(hits.length===2)segment(hits[0],hits[1]);
      if(hits.length===4){
        const center=(z[0]+z[1]+z[2]+z[3])/4;
        const adjacent=(center>=threshold)===(z[0]>=threshold);
        if(adjacent){segment(hits[0],hits[3]);segment(hits[1],hits[2]);}
        else{segment(hits[0],hits[1]);segment(hits[2],hits[3]);}
      }
    }
    c.strokeStyle=major?palette.accent:palette.line;
    c.globalAlpha=(major?.30:.18)*a;c.lineWidth=major?1.35:.85;c.stroke();
    if(highlight&&major){c.strokeStyle=palette.accent;c.globalAlpha=.32*a*p.active;c.lineWidth=1.6;c.stroke(highlight);}
  }
}
function terrain(c,state,palette){
  const {w,h,p,t,s,mobile}=state;
  const scale=Math.min(w,h),time=t*.20;
  // Multiple elliptical ridges create nested, connected and separated level sets.
  // The field is an illustration, not geographic/elevation data.
  const centers=[
    [w*.94,h*.12,scale*.42,scale*.30,1.22],
    [w*.67,h*.82,scale*.45,scale*.27,1.04],
    [w*.08,h*.57,scale*.28,scale*.46,.90],
    [w*.48,h*.04,scale*.31,scale*.19,.65],
  ];
  const field=(x,y)=>{
    let z=.10*(x/w-y/h)+.055*Math.sin(x/scale*11+y/scale*7+time);
    for(let k=0;k<centers.length;k++){
      const [cx,cy,rx,ry,height]=centers[k];
      const dx=(x-cx-Math.sin(time+k)*20)/rx,dy=(y-cy-Math.cos(time*.7+k)*18)/ry;
      const r=dx*dx+dy*dy+.39*dx*dy;
      z+=height*exp(r)*(1+.045*Math.cos(dx*5-dy*4+time));
    }
    const local=near(x,y,p,scale*.18);
    return z+local*.27+.038*Math.sin(y/scale*10+s*.0018);
  };
  contours(c,state,palette,field,Array.from({length:mobile?17:24},(_,i)=>.12+i*.047),mobile?13:12,5);
}
function ribbons(c,state,palette){
  const {w,h,p,t,s,mobile}=state,a=weights(state,palette),count=mobile?34:53;
  const ribbon=(x,k)=>{
    const u=x/w, f=k/count;
    // Deliberate uneven spacing: two compressed folds, wider open spaces.
    const compressed=f+.042*Math.sin(f*TAU*2.1);
    const center=h*(compressed*1.65-.31)+h*.30*(.5-u);
    const wave=h*(.118+.018*Math.cos(f*TAU*1.2))*Math.sin(u*TAU*.91+t*.105+f*1.45+s*.0007);
    const bend=h*.045*Math.sin(u*PI*1.2+.4)*Math.sin(f*TAU*.73+1.3);
    return cursorWarp(x,center+wave+bend,p,mobile?90:190,mobile?29:67);
  };
  // Alternating index bands, then highlight a moving short segment on each
  // selected line. Crisp stroke gradients fade spatially, not background glow.
  for(let i=-4;i<count+5;i++){
    const pts=[];
    for(let x=-32;x<=w+32;x+=mobile?7:11)pts.push(ribbon(x,i));
    const major=i%7===0;
    const g=c.createLinearGradient(0,0,w,h);
    g.addColorStop(0,palette.line);g.addColorStop(.56,major?palette.accent:palette.line);g.addColorStop(1,major?palette.accent:palette.line);
    line(c,pts,g,(major?.34:.20)*a,major?1.45:.78);
    if(major){
      const b=fract(t*.038+i*.143),n=Math.floor(b*(pts.length-1));
      line(c,pts.slice(Math.max(0,n-6),n+3),palette.accent,.52*a,1.5);
    }
  }
}
function vortex(c,state,palette){
  const {w,h,p,t,mobile,s}=state,a=weights(state,palette);
  const scale=Math.min(w,h);
  const fields=[
    {cx:w*.87,cy:h*.37,r:scale*.11,twist:1,phase:.19},
    {cx:w*.13,cy:h*.9,r:scale*.12,twist:-1,phase:2.25},
  ];
  for(let j=0;j<fields.length;j++){
    const {cx,cy,r,twist,phase}=fields[j];
    const n=mobile?16:25;
    for(let i=0;i<n;i++){
      const pts=[],base=r+i*Math.max(9,scale*.021);
      const sweep=1.92*PI;
      for(let k=0;k<=138;k++){
        const u=k/138;const theta=phase+u*sweep+i*.027+Math.sin(t*.12+j)*.07;
        const rad=base*(.82+.31*u)+Math.sin(theta*2.4+i*.20+t*.08)*scale*.021;
        const x=cx+Math.cos(theta*twist)*rad*1.40;
        const y=cy+Math.sin(theta*twist)*rad*.85+Math.sin(theta+i*.17)*scale*.018+s*.0008;
        pts.push(cursorWarp(x,y,p,mobile?105:185,mobile?24:53));
      }
      const major=i%5===0;
      line(c,pts,major?palette.accent:palette.line,(major?.32:.20)*a,major?1.4:.85);
      if(major){
        const n0=Math.floor(fract(t*.028+i*.119+j*.31)*(pts.length-9));
        line(c,pts.slice(n0,n0+8),palette.accent,.48*a,1.55);
      }
    }
  }
}
function resonance(c,state,palette){
  const {w,h,t,p,mobile,s}=state,scale=Math.min(w,h);
  const x1=w*.09,y1=h*.16,x2=w*.95,y2=h*.84;
  // Continuous interference field; unlike simple parallel waves, contours
  // reveal the nodal structure as source phase shifts.
  const field=(x,y)=>{
    const r1=Math.hypot(x-x1,(y-y1)*1.3)/scale,r2=Math.hypot(x-x2,(y-y2)*1.2)/scale;
    const waves=.62*Math.cos(r1*TAU*2.5-t*.42)+.43*Math.cos(r2*TAU*2.05+t*.26+s*.0015);
    const pDist=Math.hypot(x-p.x,y-p.y)/scale;
    return waves+near(x,y,p,scale*.29)*.37*Math.cos(pDist*TAU*3.1-t*.9);
  };
  contours(c,state,palette,field,[-.90,-.73,-.56,-.39,-.22,-.05,.12,.29,.46,.63,.80,.97],mobile?14:13,3);
}

// Isometric coordinates projected to an oblique plane, with z directed
// vertically. Scene space is calibrated to the viewport, never the content.
function grid(state,{spacing=56,slope=.52,centerX=.59,centerY=.57}={}){
  const {w,h,mobile,s,p}=state;
  const step=spacing*(mobile?.75:1),sy=step*slope;
  const cx=w*centerX+p.dx*18,cy=h*centerY+p.dy*15+Math.sin(s*.0012)*sy*.5;
  const n=Math.ceil(w/(2*step)+h/(2*sy))+3;
  const project=(u,v,z=0)=>[cx+(u-v)*step,cy+(u+v)*sy-z];
  const unproject=(x,y)=>{const a=(x-cx)/step,b=(y-cy)/sy;return [(a+b)/2,(b-a)/2];};
  return {n,step,sy,cx,cy,project,unproject};
}
function gridBase(c,state,palette,g,opacity=.11){
  const {project,n}=g,a=weights(state,palette);
  for(let i=-n;i<=n;i++){
    const major=i%5===0;
    line(c,[project(i,-n),project(i,n)],palette.line,(opacity+(major?.055:0))*a,major?1:.7);
    line(c,[project(-n,i),project(n,i)],palette.line,(opacity+(major?.055:0))*a,major?1:.7);
  }
}
// The two architectural treatments use ink/paper only: structure and active
// geometry are distinguished by weight, height and value, not the action hue.
const spatialAmount=(state,palette)=>state.strength*(palette.dark?.83:1)*(state.mobile?.85:1);
function spatialGrid(c,state,palette,g){
  const {project,n}=g,a=spatialAmount(state,palette);
  for(let i=-n;i<=n;i++){
    const major=i%5===0,weight=major?1.35:1.05;
    const opacity=(major?.235:.125)*a;
    line(c,[project(i,-n),project(i,n)],palette.ink,opacity,weight);
    line(c,[project(-n,i),project(n,i)],palette.ink,opacity,weight);
  }
}
function meshRelief(c,state,palette){
  const {w,h,mobile,p,t}=state,g=grid(state,{spacing:mobile?43:50,slope:.50}),a=weights(state,palette);
  const {project,n}=g;
  const height=(i,j)=>{
    const [x,y]=project(i,j),v=near(x,y,p,mobile?104:175),scale=Math.min(w,h);
    const hills=1.0*exp(sq((x-w*.93)/(scale*.31))+sq((y-h*.33)/(scale*.24)))+.76*exp(sq((x-w*.12)/(scale*.29))+sq((y-h*.86)/(scale*.28)));
    const hollow=.40*exp(sq((x-w*.58)/(scale*.42))+sq((y-h*.26)/(scale*.22)));
    return (Math.sin(i*.40+j*.27+t*.28)*15+Math.sin(j*.50-i*.09-t*.19)*12+(hills-hollow)*133+v*(mobile?66:108))* (mobile?.72:1);
  };
  const pt=(i,j)=>project(i,j,height(i,j));
  for(let i=-n;i<=n;i++){
    for(const axis of [0,1]){
      const pts=[];for(let k=-n;k<=n;k+=.5)pts.push(axis?pt(k,i):pt(i,k));
      const major=i%5===0;
      line(c,pts,major?palette.accent:palette.line,(major?.30:.24)*a,major?1.22:.83);
    }
  }
  // Selectively fill a few mesh cells to reveal the curvature and the
  // local interaction rather than turn the screen into a solid surface.
  for(let i=-n;i<n;i++)for(let j=-n;j<n;j++){
    const [x,y]=project(i,j),f=near(x,y,p,mobile?90:155);
    if(x< -g.step||x>w+g.step||y< -g.step*2||y>h+g.step*2)continue;
    const z=height(i,j),edge=emphasis(x,y,w,h);
    if(f>.13||z>58&&hash(i*121+j)>.69){
      const points=[pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1)];
      fill(c,points,palette.accent,(.035+f*.105)*edge*a);
      if(f>.45)line(c,points,palette.accent,.39*f*a,1.1,true);
    }
    if((i+j)%7===0&&z>29)mark(c,...pt(i,j),1.65,palette.accent,.32*a);
  }
}
function voxelRelief(c,state,palette){
  const {w,h,p,t,mobile}=state,g=grid(state,{spacing:mobile?38:43,slope:.52}),a=spatialAmount(state,palette);
  const {ink,paper}=palette;
  spatialGrid(c,state,palette,g);
  const {project,n,step}=g;
  const cells=[];
  for(let i=-n;i<n;i++)for(let j=-n;j<n;j++){
    const [x,y]=project(i+.5,j+.5);if(x< -step*2||x>w+step*2||y< -step*2||y>h+step*4)continue;
    const scale=Math.min(w,h);
    const hill1=exp(sq((x-w*.88)/(scale*.49))+sq((y-h*.81)/(scale*.39)));
    const hill2=exp(sq((x-w*.05)/(scale*.34))+sq((y-h*.18)/(scale*.29)));
    const cursor=near(x,y,p,mobile?81:154);
    const field=.94*hill1+.74*hill2+.065*Math.sin(i*.56+j*.40);
    const level=Math.round(clamp((field-.21)*4.9,0,4));
    const rise=cursor*(mobile?27:53);
    const drift=level*(1.2+Math.sin(t*.54+i*.43-j*.36)*1.2);
    const z=level*(mobile?14:23)+rise+drift;
    if(z>1.5)cells.push({i,j,z,level,cursor,edge:.74+.26*emphasis(x,y,w,h)});
  }
  cells.sort((a,b)=>(a.i+a.j)-(b.i+b.j));
  for(const {i,j,z,level,edge,cursor} of cells){
    const alpha=smooth(z/9);
    const b=[project(i+.065,j+.065),project(i+.935,j+.065),project(i+.935,j+.935),project(i+.065,j+.935)];
    const top=b.map(([x,y])=>[x,y-z]);
    const sides=[[top[1],b[1],b[2],top[2]],[top[2],b[2],b[3],top[3]]];
    // Opaque hidden-surface removal. Three different neutral face values
    // establish a relief even in a still frame; the active face gains weight.
    fill(c,sides[0],paper,alpha);fill(c,sides[1],paper,alpha);fill(c,top,paper,alpha);
    fill(c,sides[0],ink,.13*a*edge*alpha);
    fill(c,sides[1],ink,.205*a*edge*alpha);
    fill(c,top,ink,(.045+level*.012+cursor*.105)*a*edge*alpha);
    line(c,sides[0],ink,.27*a*edge*alpha,1.18,true);
    line(c,sides[1],ink,.31*a*edge*alpha,1.18,true);
    line(c,top,ink,(.35+.20*cursor)*a*edge*alpha,1.40+.45*cursor,true);
    if(cursor>.18){
      const inner=[project(i+.28,j+.28,z),project(i+.72,j+.28,z),project(i+.72,j+.72,z),project(i+.28,j+.72,z)];
      line(c,inner,ink,.32*cursor*a,1.2,true);
    }
  }
}
function planes(c,state,palette){
  const {w,h,t,p,mobile,s}=state,a=weights(state,palette);
  const g=grid(state,{spacing:mobile?44:63,slope:.47,centerX:.65,centerY:.68});
  gridBase(c,state,palette,g,.055);
  const {project}=g;
  const configs=[
    {u0:-5,v0:-2,uc:8,vc:6,z:0},
    {u0:-2,v0:-4,uc:7,vc:4,z:mobile?52:86},
    {u0:-4,v0:-3,uc:5,vc:7,z:mobile?110:167},
  ];
  const t0=t*.21+s*.0007;
  for(let k=0;k<configs.length;k++){
    const {u0,v0,uc,vc,z}=configs[k];
    const du=p.dx*(k+1)*.20,dv=p.dy*(k+1)*.23;
    const z0=z+Math.sin(t0+k*.85)*7+p.active*(k+1)*8;
    const pr=(u,v,h=z0)=>project(u+du,v+dv,h);
    const corners=[pr(u0,v0),pr(u0+uc,v0),pr(u0+uc,v0+vc),pr(u0,v0+vc)];
    fill(c,corners,palette.paper,.28*a);
    fill(c,corners,palette.line,.026*a);
    for(let i=0;i<=uc;i++)line(c,[pr(u0+i,v0),pr(u0+i,v0+vc)],palette.line,.15*a,.72);
    for(let j=0;j<=vc;j++)line(c,[pr(u0,v0+j),pr(u0+uc,v0+j)],palette.line,.15*a,.72);
    line(c,corners,k===2?palette.accent:palette.line,(k===2?.39:.24)*a,1.25,true);
    for(const [x,y] of corners){cross(c,x,y,4,k===2?palette.accent:palette.line,.32*a);}
    if(k>0){
      const ground=[pr(u0,v0,0),pr(u0+uc,v0,0),pr(u0+uc,v0+vc,0),pr(u0,v0+vc,0)];
      c.setLineDash([3,7]);
      for(let j=0;j<corners.length;j++)line(c,[corners[j],ground[j]],palette.line,.23*a,.88);
      c.setLineDash([]);
    }
  }
}
function routing(c,state,palette){
  const {p,t,mobile}=state,a=spatialAmount(state,palette);
  const {ink,paper}=palette;
  const g=grid(state,{spacing:mobile?42:58,slope:.50,centerX:.66,centerY:.60});
  spatialGrid(c,state,palette,g);
  const {project,unproject,n}=g;
  const segments=[
    [[-n+1,-1,0],[-3,-1,0],[-3,-1,80],[-3,2,80],[2,2,80],[2,2,0],[n-1,2,0]],
    [[-1,-n+1,0],[-1,-3,0],[-1,-3,52],[3,-3,52],[3,3,52],[3,3,0],[3,n-1,0]],
    [[-n+1,4,0],[-5,4,0],[-5,4,32],[-5,1,32],[0,1,32],[0,1,0],[0,n-1,0]],
  ];
  if(p.active>.1){
    const [pu,pv]=unproject(p.x,p.y);
    const u=clamp(Math.round(pu),-n,n),v=clamp(Math.round(pv),-n,n);
    segments.push([[-3,2,80],[u,2,80],[u,v,80],[u,v,0]]);
  }
  const scale=mobile?.68:1;
  const terminal=(u,v,z,active,opacity=1)=>{
    const size=active?.29:.23;
    const tile=[project(u-size,v-size,z),project(u+size,v-size,z),project(u+size,v+size,z),project(u-size,v+size,z)];
    fill(c,tile,paper,opacity);fill(c,tile,ink,(active?.16:.085)*a*opacity);
    line(c,tile,ink,(active?.60:.45)*a*opacity,active?1.85:1.4,true);
    const [x,y]=project(u,v,z);
    mark(c,x,y,active?2.55:2.05,ink,.72*a*opacity);
  };
  for(let r=0;r<segments.length;r++){
    const rows=segments[r],pts=rows.map(([u,v,z])=>project(u,v,z*scale));
    const branch=r===3,alpha=branch?smooth(p.active):1;
    // Broad neutral bed and a crisper conductor distinguish the raised
    // channel from ordinary grid lines. Draw a clearance in the lower
    // lattice where the conductor passes over it.
    line(c,pts,paper,.88*alpha,branch?6.1:5.1);
    line(c,pts,ink,(branch?.17:.12)*a*alpha,branch?5.5:4.6);
    line(c,pts,ink,(branch?.60:.40)*a*alpha,branch?2.55:1.95);
    for(let i=1;i<rows.length;i++){
      if(rows[i][2]===rows[i-1][2])continue;
      const [u,v,z]=rows[i],z0=rows[i-1][2];
      terminal(u,v,Math.min(z,z0)*scale,branch,alpha);
      terminal(u,v,Math.max(z,z0)*scale,branch,alpha);
    }
    const distance=pts.slice(1).map((b,i)=>Math.hypot(b[0]-pts[i][0],b[1]-pts[i][1]));
    const total=distance.reduce((a,b)=>a+b,0);
    // Packet tails stay continuous across corners and vertical risers.
    for(let signal=0;signal<3;signal++){
      const at=fract(t*.082+r*.19+signal*.34)*total,tail=at-(mobile?24:43);
      let length=0;
      for(let i=0;i<distance.length;i++){
        const d=distance[i],end=length+d;
        if(d>0&&at>=length&&tail<=end){
          const q0=clamp((tail-length)/d,0,1),q1=clamp((at-length)/d,0,1),b=pts[i+1],start=pts[i];
          const from=[lerp(start[0],b[0],q0),lerp(start[1],b[1],q0)];
          const to=[lerp(start[0],b[0],q1),lerp(start[1],b[1],q1)];
          line(c,[from,to],ink,.84*a*alpha,branch?3.9:3.2);
          if(at<=end){mark(c,to[0],to[1],branch?3.1:2.65,ink,.96*a*alpha);break;}
        }
        length=end;
      }
    }
  }
}
const renderers={terrain,ribbons,vortex,resonance,'mesh-relief':meshRelief,'voxel-relief':voxelRelief,planes,'routing-space':routing};
export function renderDepth(c,state,palette,id){
  c.save();c.lineCap='round';c.lineJoin='round';
  renderers[id]?.(c,state,palette);c.restore();
}
