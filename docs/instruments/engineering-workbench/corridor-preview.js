// Production renderer of the owner-approved Open-Corridor.html study.
// World-space lines and dust are indexed independently of screen and scroll.
// Archived variants stay under docs/background-studies, never in this bundle.
const draftingGridStyle=Object.freeze({majorEvery:4,near:{major:{alpha:.225,width:1.26},minor:{alpha:.135,width:1.05}}});

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const noise=(a,b,c=0)=>{const n=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453123;return n-Math.floor(n);};
const GRAPH_PITCH=.26;
const CORRIDOR_STRENGTH=.70;
// Neutral graphite is slightly stronger on paper without adding color.
const corridorGridInk=palette=>palette.dark?palette.ink:'#292c29';

function horizonCamera({w,h,s,p,mobile}){
  const dx=clamp(p.dx,-.5,.5),dy=clamp(p.dy,-.5,.5);
  const horizon=h*(.47+dy*.045);
  const vanishingX=w*(.5+dx*.12);
  const focal=h*1.55;
  const cameraHeight=mobile?1.6:1.22;
  const plane=focal*cameraHeight;
  const x=dx*.75,z=s/145;
  return {w,h,horizon,vanishingX,focal,cameraHeight,plane,x,z,
    near:plane/(h+24-horizon),far:plane/(h*.03)};
}

function followScroll(position,target,dt){
  if(dt<=0)return {position,speed:0};
  const gap=target-position;
  const next=Math.abs(gap)<.025?target:position+gap*(-Math.expm1(-dt*12));
  return {position:next,speed:clamp((next-position)/dt,-1250,1250)};
}

function corridorCamera(state){
  const camera=horizonCamera(state),height=camera.cameraHeight;
  // Keep wall corner rails close to screen corners at every aspect ratio.
  const halfWidth=height*(state.w/state.h)*1.05;
  const perimeter=4*(halfWidth+height);
  const pitch=perimeter/Math.max(8,Math.round(perimeter/(state.mobile?.80:.91)));
  return {...camera,height,halfWidth,pitch,near:camera.near*.76,far:camera.far};
}

function projectSpace(camera,x,y,z){
  const d=z-camera.z;
  return [camera.vanishingX+camera.focal*(x-camera.x)/d,camera.horizon+camera.focal*y/d];
}

// The approved open corridor has only its floor and ceiling.
function corridorFaces(camera){
  const {height:b,far,focal,vanishingX,x,w}=camera;
  const min=x+(-28-vanishingX)*far/focal,max=x+(w+28-vanishingX)*far/focal;
  return [{name:'floor',min,max,point:(u,z)=>[u,b,z]},{name:'ceiling',min,max,point:(u,z)=>[u,-b,z]}];
}

function diamondSegments(camera,face){
  const {z,pitch,near,far}=camera,z0=z+near,z1=z+far,lines=[];
  for(const sign of [-1,1]){
    const offsets=[face.min-sign*z0,face.min-sign*z1,face.max-sign*z0,face.max-sign*z1];
    const first=Math.ceil(Math.min(...offsets)/pitch),last=Math.floor(Math.max(...offsets)/pitch);
    for(let id=first;id<=last;id++){
      const k=id*pitch,a=(face.min-k)/sign,b=(face.max-k)/sign;
      const lo=Math.max(z0,Math.min(a,b)),hi=Math.min(z1,Math.max(a,b));
      if(hi-lo<1e-6)continue;
      const endpoints=[face.point(sign*lo+k,lo),face.point(sign*hi+k,hi)];
      lines.push({id,sign,major:id%(camera.majorEvery??3)===0,endpoints,screen:endpoints.map(v=>projectSpace(camera,...v))});
    }
  }
  return lines;
}

function stroke(c,color,alpha,width,segments){
  if(!segments.length)return;
  c.strokeStyle=color;c.globalAlpha=clamp(alpha,0,1);c.lineWidth=width;c.beginPath();
  for(const [a,b] of segments){c.moveTo(...a);c.lineTo(...b);}c.stroke();
}
// A fine, world-indexed isometric drafting grid on the accepted corridor
// camera. Major/minor rules reproduce the original lattice's visual
// hierarchy, not the coarse corridor's heavy wireframe or ambient glow.
function graphPaperSegments(camera,face,major){
  const edge=face.name==='floor'?camera.h-camera.horizon:camera.horizon;
  const cutoff=major?.075:.16;
  const far=Math.min(camera.far,camera.focal*camera.height/(edge*cutoff));
  const projected={...camera,far,pitch:GRAPH_PITCH,majorEvery:draftingGridStyle.majorEvery};
  const min=camera.x+(-28-camera.vanishingX)*far/camera.focal;
  const max=camera.x+(camera.w+28-camera.vanishingX)*far/camera.focal;
  return diamondSegments(projected,{...face,min,max}).filter(line=>line.major===major);
}

function graphTone(c,camera,face,ink,major){
  const {vanishingX,horizon,h}=camera;
  const g=c.createLinearGradient(vanishingX,horizon,vanishingX,face.name==='floor'?h:0);
  // As projected line spacing compresses to just a few pixels, minor lines
  // disappear first. Major rules survive farther into the distance without
  // building an opaque/aliased band at the horizon.
  const stops=major?[[0,0],[.075,0],[.17,.23],[.34,.65],[.67,.88],[1,1]]:[[0,0],[.16,0],[.24,.18],[.42,.62],[.72,.88],[1,1]];
  for(const [pos,alpha] of stops)g.addColorStop(pos,ink+Math.round(alpha*255).toString(16).padStart(2,'0'));
  return g;
}

function graphNodes(c,camera,face,state,palette,a){
  const floor=face.name==='floor',edge=floor?camera.h-camera.horizon:camera.horizon;
  const sign=floor?1:-1,half=GRAPH_PITCH*draftingGridStyle.majorEvery/2;
  const z0=camera.z+camera.near,z1=camera.z+Math.min(14,camera.far);
  const radius=state.mobile?105:175,ambient=[],caps=[];
  for(let zi=Math.ceil(z0/half);zi*half<=z1;zi++){
    const z=zi*half,d=z-camera.z;
    const min=camera.x+(-26-camera.vanishingX)*d/camera.focal,max=camera.x+(camera.w+26-camera.vanishingX)*d/camera.focal;
    for(let ui=Math.ceil(min/half);ui*half<=max;ui++){
      if(Math.abs(ui-zi)%2)continue;
      const x=ui*half,base=projectSpace(camera,...face.point(x,z));
      if(base[1]<-10||base[1]>camera.h+10)continue;
      const depth=Math.abs(base[1]-camera.horizon)/edge;
      if(depth<.16)continue;
      const hover=state.p.active*(1-smooth(0,radius,Math.hypot(base[0]-state.p.x,base[1]-state.p.y)));
      const anchored=noise(ui,zi,floor?1:2)>.84;
      if(!anchored&&hover<.08)continue;
      const height=(anchored?.022+noise(ui,zi,6)*.025:0)+hover*.105;
      const tip=projectSpace(camera,x,sign*(camera.height-height),z);
      const tick=clamp(camera.focal/d*.006,.75,2.6),fade=smooth(.16,.38,depth);
      if(anchored){ambient.push([base,tip]);caps.push([[tip[0]-tick,tip[1]],[tip[0]+tick,tip[1]]]);}
      if(hover>.08){
        const r=tick*(1+hover*1.4),v=[tip[0],tip[1]],diamond=[[v[0]-r,v[1]],[v[0],v[1]-r*.60],[v[0]+r,v[1]],[v[0],v[1]+r*.60]];
        stroke(c,palette.ink,.44*hover*fade*a,1.10,[[base,tip],...diamond.map((p,i)=>[p,diamond[(i+1)%4]])]);
      }
    }
  }
  const ink=graphTone(c,camera,face,palette.ink,true);
  stroke(c,ink,.21*a,1.03,ambient);stroke(c,ink,.25*a,1.03,caps);
}

function drawGraphPaper(c,camera,face,palette,state){
  const a=CORRIDOR_STRENGTH*(palette.dark?.88:1.45)*(face.name==='ceiling'?.86:1);
  const color=corridorGridInk(palette);
  for(const major of [false,true]){
    const {alpha,width}=draftingGridStyle.near[major?'major':'minor'];
    const segments=graphPaperSegments(camera,face,major).map(line=>line.screen);
    stroke(c,graphTone(c,camera,face,color,major),alpha*a,width,segments);
  }
  graphNodes(c,camera,face,state,palette,a);
}

// The approved corridor trajectories stay fixed in world space. Increase the
// preceding 1.20× budget to 1.50× (+25%) without changing existing IDs or paint.
function previousParticleBudget(state){
  return state.mobile?7:clamp(Math.round(12.5*Math.sqrt(state.w*state.h/(1280*820))),10,19);
}
const oldParticleSlice=(state,slice)=>Math.floor(slice*previousParticleBudget(state)*6/5);
function corridorParticleSlice(state,slice){return Math.floor(slice*previousParticleBudget(state)*3/2);}
function corridorParticles(camera,state){
  const {mobile,w,h,p,t}=state,z0=camera.z,step=1.8;
  const volumeX=camera.halfWidth*2.05;
  const volumeY=camera.height*.92;
  const particles=[];
  // Distribute the fractional increase over fixed world slices rather than
  // rounding up on mobile or changing identities every time the camera moves.
  for(let slice=Math.floor((z0+1.4)/step);slice<=Math.ceil((z0+21)/step);slice++){
    const start=corridorParticleSlice(state,slice),count=corridorParticleSlice(state,slice+1)-start;
    const oldStart=oldParticleSlice(state,slice),oldCount=oldParticleSlice(state,slice+1)-oldStart;
    for(let i=0;i<count;i++){
    const z=(slice+noise(slice,i,0))*step,d=z-z0;
    if(d<=1.4||d>=21)continue;
    const first=noise(slice,i,1),second=noise(slice,i,2),phase=noise(slice,i,3)*Math.PI*2;
    const x=(first*2-1)*volumeX+Math.sin(t*.17+phase)*.065;
    const y=(second*2-1)*volumeY+Math.cos(t*.13+phase)*.055;
    const point=projectSpace(camera,x,y,z);
    if(point[0]<-12||point[0]>w+12||point[1]<-12||point[1]>h+12)continue;
    // Soft depth fade on entry/exit prevents particle recycling from popping.
    const fade=smooth(1.4,3.1,d)*(1-smooth(13,21,d));
    const scale=clamp(6.8/d,.55,1.5);
    const dx=point[0]-p.x,dy=point[1]-p.y,dist=Math.hypot(dx,dy)||1;
    const repel=p.active*(1-smooth(0,mobile?84:150,dist))*18*scale;
    // Match the old AIBackground's steady-state population mix: dust motes,
    // floating circles, and network-node cores (without the network itself).
    // Preserve the current Z-scale and deterministic world-space motion.
    // A low-discrepancy sequence disperses the three classes instead of
    // clumping them by chance in the smaller corridor population.
    // Keep the preceding class sequence intact; index the added particles
    // independently so a density change cannot repaint retained particles.
    const ordinal=i<oldCount?(oldStart+i)*.61803398875+.5:(start-oldStart+i-oldCount)*.61803398875+.17;
    const pick=ordinal-Math.floor(ordinal);
    const dustCount=mobile?80:600,dotCount=mobile?40:75,total=dustCount+dotCount+(mobile?40:110);
    const kind=pick<dustCount/total?'dust':pick<(dustCount+dotCount)/total?'dot':'node';
    const near=noise(slice,i,5)<.42;
    // Only a subset of near dust is out of focus. Most dust has a clean,
    // antialiased circular edge, including some of the larger near motes.
    const soft=kind==='dust'&&near&&noise(slice,i,10)<.65;
    const sizeSeed=noise(slice,i,6),phaseSeed=noise(slice,i,7),durationSeed=noise(slice,i,8);
    let r,opacity;
    if(kind==='dust'){
      const size=near?2.8+sizeSeed*4:1.5+sizeSeed*2.6;
      // Dev's sprite was five times the mote size, but only its central
      // ~16% radius had meaningful contrast. Project that visible core,
      // not the nearly transparent outer footprint. A soft mote reserves
      // a small additional radius for its feathered edge.
      r=Math.max(.55,size*.4*Math.sqrt(scale))*(soft?1.35:1);
      const duration=near?4.2+durationSeed*2.4:6+durationSeed*3;
      opacity=.07+.15*(.5-.5*Math.cos((t/duration+phaseSeed)*Math.PI*2));
    }else if(kind==='dot'){
      r=clamp((.5+sizeSeed*1.5)*scale,.5,2.6);
      opacity=.2+Math.sin(t*.6+phaseSeed*Math.PI*2)*.15;
    }else{
      const layer=Math.floor(noise(slice,i,9)*3);
      const pulse=1+Math.sin(t*(.04+durationSeed*.03)*60+phaseSeed*Math.PI*2)*.25;
      r=clamp((.8+layer*.4+sizeSeed*.3)*pulse*scale,.5,2.6);
      opacity=.08+layer*.04;
    }
    particles.push({id:`${slice}:${i}`,x:point[0]+dx/dist*repel,y:point[1]+dy/dist*repel,d,r,kind,near,soft,fade,opacity:opacity*fade});
    }
  }
  return particles.sort((a,b)=>b.d-a.d);
}

function renderCorridorGrid(c,state,palette){
  const camera=corridorCamera(state);
  c.save();c.lineCap='butt';c.lineJoin='round';
  for(const face of corridorFaces(camera))drawGraphPaper(c,camera,face,palette,state);
  c.restore();
}


// Adapt dev's cached sprites and filled arcs (AIBackground.tsx at
// aabf407d851df20d1d3ff0e60f67d4022c20d593). Softness belongs only to
// selected particles and their compact edges, not a large low-alpha halo.
const particleInk=palette=>palette.dark?'#ffffff':'#080808';
function dustSpriteStops(palette){
  const rgb=particleInk(palette).slice(1).match(/../g).map(c=>parseInt(c,16)).join(',');
  return [[0,1],[.52,1],[.76,.55],[.92,.08],[1,0]].map(([offset,alpha])=>[offset,`rgba(${rgb},${alpha})`]);
}

function createParticlePainter(createCanvas=()=>document.createElement('canvas')){
  const cache=new Map();
  function softSprite(palette){
    const key=particleInk(palette);
    if(!cache.has(key)){
      const sprite=createCanvas();sprite.width=sprite.height=48;
      const c=sprite.getContext('2d');
      if(!c)throw new Error('Particle sprite canvas unavailable');
      const g=c.createRadialGradient(24,24,0,24,24,24);
      for(const [offset,color] of dustSpriteStops(palette))g.addColorStop(offset,color);
      c.fillStyle=g;c.fillRect(0,0,48,48);
      cache.set(key,sprite);
    }
    return cache.get(key);
  }

  return function paint(c,particles,palette,visibility=()=>1){
    const dust=softSprite(palette);
    c.save();c.fillStyle=particleInk(palette);
    // Light paper needs a slightly stronger, neutral-black point; retain
    // the dark theme's existing gain. Reading zones attenuate both as before.
    const gain=palette.dark?1.25:1.75;
    // Paint soft dust first so the solid cores stay in focus when they cross.
    for(const soft of [true,false])for(const p of particles){
      if(p.soft!==soft)continue;
      c.globalAlpha=Math.min(1,p.opacity*gain*visibility(p.x,p.y,palette));
      if(soft)c.drawImage(dust,p.x-p.r,p.y-p.r,p.r*2,p.r*2);
      else {c.beginPath();c.arc(p.x,p.y,p.r,0,Math.PI*2);c.fill();}
    }
    c.restore();
  };
}
