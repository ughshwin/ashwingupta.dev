// Preview-only world-space diamond lattice and sparse volumetric dust.
// The accepted Horizon camera remains the single authoritative travel axis.
import { horizonCamera } from './horizon.js';
import { draftingGridStyle } from './perspective.js';

export const spaceStudies=[
  {id:'diamond-space',name:'Diamond field',detail:'A perspective diamond floor with sparse, depth-aware floating particles.'},
  {id:'dual-space',name:'Open corridor',detail:'Fine isometric graph-paper grids form the floor and ceiling, with depth-aware particles and subtle registration points.'},
  {id:'enclosed-space',name:'Spatial tunnel',detail:'Four continuous diamond-lattice surfaces form a traversable space with suspended particles.'},
];
export const isSpatialTravel=id=>spaceStudies.some(study=>study.id===id);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const noise=(a,b,c=0)=>{const n=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453123;return n-Math.floor(n);};
const GRAPH_PITCH=.26;
export const CORRIDOR_STRENGTH=.70;
// Neutral graphite is slightly stronger on paper without adding color.
const corridorGridInk=palette=>palette.dark?palette.ink:'#292c29';

export function spaceCamera(state){
  const camera=horizonCamera(state),height=camera.cameraHeight;
  // Keep wall corner rails close to screen corners at every aspect ratio.
  const halfWidth=height*(state.w/state.h)*1.05;
  const perimeter=4*(halfWidth+height);
  const pitch=perimeter/Math.max(8,Math.round(perimeter/(state.mobile?.80:.91)));
  return {...camera,height,halfWidth,pitch,near:camera.near*.76,far:camera.far};
}

export function projectSpace(camera,x,y,z){
  const d=z-camera.z;
  return [camera.vanishingX+camera.focal*(x-camera.x)/d,camera.horizon+camera.focal*y/d];
}

// u is continuous around the closed cross-section so diagonal rules meet
// across every corner rather than overpainting four disconnected planes.
export function spaceFaces(camera,mode){
  const {halfWidth:a,height:b,far,focal,vanishingX,x,w}=camera;
  const min=x+(-28-vanishingX)*far/focal,max=x+(w+28-vanishingX)*far/focal;
  if(mode!=='enclosed-space'){
    const floor={name:'floor',min,max,point:(u,z)=>[u,b,z]};
    return mode==='dual-space'?[floor,{name:'ceiling',min,max,point:(u,z)=>[u,-b,z]}]:[floor];
  }
  return [
    {name:'floor',min:0,max:2*a,point:(u,z)=>[-a+u,b,z]},
    {name:'right',min:2*a,max:2*a+2*b,point:(u,z)=>[a,b-(u-2*a),z]},
    {name:'ceiling',min:2*a+2*b,max:4*a+2*b,point:(u,z)=>[a-(u-2*a-2*b),-b,z]},
    {name:'left',min:4*a+2*b,max:4*a+4*b,point:(u,z)=>[-a,-b+(u-4*a-2*b),z]},
  ];
}

export function diamondSegments(camera,face){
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
function tone(c,camera,face,ink){
  const {horizon,vanishingX,w,h}=camera;
  const end=face.name==='floor'?[vanishingX,h]:face.name==='ceiling'?[vanishingX,0]:face.name==='left'?[0,horizon]:[w,horizon];
  const g=c.createLinearGradient(vanishingX,horizon,...end);
  for(const [p,a] of [[0,0],[.065,0],[.13,.12],[.28,.46],[.58,.78],[1,1]])g.addColorStop(p,ink+Math.round(a*255).toString(16).padStart(2,'0'));
  return g;
}

function drawFace(c,camera,face,palette,state,mode){
  const color=tone(c,camera,face,palette.ink),dark=palette.dark;
  const factor=face.name==='floor'?1:face.name==='ceiling'?.72:.78;
  const a=state.strength*factor,lines=diamondSegments(camera,face);
  for(const major of [false,true]){
    const paths=lines.filter(line=>line.major===major).map(line=>line.screen);
    if(dark&&major)stroke(c,color,.07*a,3.2,paths);
    stroke(c,color,(dark?(major?.60:.34):(major?.40:.25))*a,major?1.55:1.05,paths);
  }
  // Occasional transverse registration rules clarify the direction of travel
  // without reverting to a dense orthogonal grid.
  const rowStep=camera.pitch*4;
  const rings=[];
  for(let k=Math.ceil((camera.z+camera.near)/rowStep);k*rowStep<=camera.z+camera.far;k++){
    const z=k*rowStep;
    rings.push([projectSpace(camera,...face.point(face.min,z)),projectSpace(camera,...face.point(face.max,z))]);
  }
  stroke(c,color,(dark?.23:.16)*a,1.15,rings);
  if(mode==='enclosed-space')stroke(c,color,(dark?.46:.29)*a,1.6,[[projectSpace(camera,...face.point(face.min,camera.z+camera.near)),projectSpace(camera,...face.point(face.min,camera.z+camera.far))]]);
  // Sparse anchored registration nodes, drawn only where cells are large
  // enough to read (indexed by the same diagonal lattice intersections).
  const nodes=[],near=camera.z+camera.near,far=Math.min(camera.z+camera.far,camera.z+14),half=camera.pitch/2;
  for(let zi=Math.ceil(near/half);zi*half<far;zi++){
    const z=zi*half,d=z-camera.z;
    for(let ui=Math.ceil(face.min/half);ui*half<=face.max;ui++){
      if(Math.abs(ui-zi)%2||noise(ui,zi,face.min)>.075)continue;
      const point=projectSpace(camera,...face.point(ui*half,z));
      if(point[0]<-3||point[0]>camera.w+3||point[1]<-3||point[1]>camera.h+3)continue;
      nodes.push({point,d});
    }
  }
  c.fillStyle=palette.ink;
  for(const {point:[x,y],d} of nodes){
    const r=clamp(camera.focal/d*.006,.65,2.1),hover=state.p.active*(1-smooth(0,125,Math.hypot(x-state.p.x,y-state.p.y)));
    c.globalAlpha=clamp((dark?.44:.30)*a+hover*.26,0,1);c.beginPath();
    c.moveTo(x-r*1.35,y);c.lineTo(x,y-r);c.lineTo(x+r*1.35,y);c.lineTo(x,y+r);c.closePath();c.fill();
  }
}

// A fine, world-indexed isometric drafting grid on the accepted corridor
// camera. Major/minor rules reproduce the original lattice's visual
// hierarchy, not the coarse corridor's heavy wireframe or ambient glow.
export function graphPaperSegments(camera,face,major){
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
  const a=state.strength*(palette.dark?.88:1.45)*(face.name==='ceiling'?.86:1);
  const color=corridorGridInk(palette);
  for(const major of [false,true]){
    const {alpha,width}=draftingGridStyle.near[major?'major':'minor'];
    const segments=graphPaperSegments(camera,face,major).map(line=>line.screen);
    stroke(c,graphTone(c,camera,face,color,major),alpha*a,width,segments);
  }
  graphNodes(c,camera,face,state,palette,a);
}

// The dev implementation distinguishes slow dust and a few brighter dots.
// Depth slices here are fixed in 3D rather than floating over the viewport.
export function spaceParticles(camera,state,mode){
  const {mobile,w,h,p,t}=state,z0=camera.z,step=1.8;
  const density=mobile?6:clamp(Math.round(11*Math.sqrt(w*h/(1280*820))),9,17);
  const volumeX=camera.halfWidth*(mode==='enclosed-space'?.94:2.05);
  const volumeY=camera.height*(mode==='enclosed-space'||mode==='dual-space'?.92:2.1);
  const particles=[];
  for(let slice=Math.floor((z0+1.4)/step);slice<=Math.ceil((z0+21)/step);slice++)for(let i=0;i<density;i++){
    const z=(slice+noise(slice,i,0))*step,d=z-z0;
    if(d<=1.4||d>=21)continue;
    const first=noise(slice,i,1),second=noise(slice,i,2),phase=noise(slice,i,3)*Math.PI*2;
    const x=(first*2-1)*volumeX+Math.sin(t*.17+phase)*.065;
    const y=(second*2-1)*volumeY+Math.cos(t*.13+phase)*.055;
    const point=projectSpace(camera,x,y,z);
    if(point[0]<-12||point[0]>w+12||point[1]<-12||point[1]>h+12)continue;
    // Soft depth fade on entry/exit prevents particle recycling from popping.
    const fade=smooth(1.4,3.1,d)*(1-smooth(13,21,d));
    const bright=noise(slice,i,4)>.78;
    // Retain readable dust at distant depths instead of losing most motes
    // to subpixel rasterization. Bright particles remain infrequent.
    const scale=clamp(6.8/d,.55,1.5);
    const r=clamp((bright?1.75:1.23)*scale,.72,2.6);
    const dx=point[0]-p.x,dy=point[1]-p.y,dist=Math.hypot(dx,dy)||1;
    const repel=p.active*(1-smooth(0,mobile?84:150,dist))*18*scale;
    particles.push({id:`${slice}:${i}`,x:point[0]+dx/dist*repel,y:point[1]+dy/dist*repel,d,r,bright,fade,opacity:(.58+.42*noise(slice,i,5))*(.88+.12*Math.sin(t*.35+phase))*fade});
  }
  return particles.sort((a,b)=>b.d-a.d);
}

export function renderSpace(c,state,palette,mode){
  const camera=spaceCamera(state);
  c.save();c.lineCap='butt';c.lineJoin='round';
  for(const face of spaceFaces(camera,mode)){
    if(mode==='dual-space')drawGraphPaper(c,camera,face,palette,state);
    else drawFace(c,camera,face,palette,state,mode);
  }
  c.fillStyle=palette.ink;
  for(const p of spaceParticles(camera,state,mode)){
    // Match the approved dark corridor's perceptual contrast, not its raw alpha.
    const corridorLight=mode==='dual-space'&&!palette.dark;
    const a=p.opacity*state.strength*(palette.dark?(p.bright?.88:.65):corridorLight?(p.bright?1.12:.885):(p.bright?.71:.54));
    if((palette.dark||corridorLight)&&p.bright){c.globalAlpha=clamp(a*(corridorLight?.145:.12),0,1);c.beginPath();c.arc(p.x,p.y,p.r*2.4,0,Math.PI*2);c.fill();}
    c.globalAlpha=clamp(a,0,1);c.beginPath();c.arc(p.x,p.y,p.r,0,Math.PI*2);c.fill();
  }
  c.restore();
}

