// Preview-only infinite drafting field. The two planes share an isometric
// camera but move at different depths. All identities live in world space.
import { renderPerspective } from './perspective.js';
const SLOPE=.48;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const falloff=(distance,radius)=>smooth(1-distance/radius);

export function isometricCamera(state){
  const {mobile,t,s,p}=state,step=mobile?66:86,scale=mobile?.72:1;
  const px=clamp(p.dx||0,-.5,.5),py=clamp(p.dy||0,-.5,.5);
  return [
    {name:'far',step:step*2,cx:step*.22+px*24*scale,cy:step*.31-s*.105+t*.32+py*17*scale,slope:SLOPE},
    {name:'near',step,cx:px*78*scale,cy:-s*.30+t*1.15+py*52*scale,slope:SLOPE},
  ];
}

// y = cy + k*step + sign*slope*(x-cx). Solve for k over all four
// viewport corners independently for each sign. No fixed row limit,
// modulo phase or re-indexing: wide screens and scroll offsets cannot
// drop an entire family near one edge or change a major rule's identity.
export function latticeSegments(w,h,layer,margin=30){
  const {step,cx,cy,slope}=layer,x0=-margin,x1=w+margin,y0=-margin,y1=h+margin;
  const segments=[];
  for(const sign of [-1,1]){
    const intercepts=[y0-cy-sign*slope*(x0-cx),y0-cy-sign*slope*(x1-cx),y1-cy-sign*slope*(x0-cx),y1-cy-sign*slope*(x1-cx)];
    const first=Math.floor(Math.min(...intercepts)/step),last=Math.ceil(Math.max(...intercepts)/step);
    for(let k=first;k<=last;k++){
      const base=cy+k*step;
      segments.push({sign,k,major:k%4===0,a:[x0,base+sign*slope*(x0-cx)],b:[x1,base+sign*slope*(x1-cx)]});
    }
  }
  return segments;
}

// An exact, refresh-independent one-pole camera filter, not a scroll
// replacement. Native page scroll is untouched; only the background follows.
export function followScroll(position,target,dt){
  if(dt<=0)return {position,speed:0};
  const gap=target-position;
  const next=Math.abs(gap)<.025?target:position+gap*(-Math.expm1(-dt*12));
  return {position:next,speed:clamp((next-position)/dt,-1250,1250)};
}

function stroke(c,color,alpha,width,segments){
  if(!segments.length)return;
  c.strokeStyle=color;c.globalAlpha=clamp(alpha,0,1);c.lineWidth=width;
  c.beginPath();
  for(const [a,b] of segments){c.moveTo(...a);c.lineTo(...b);}
  c.stroke();
}
function drawPlane(c,state,layer,ink,a){
  const far=layer.name==='far';
  const all=latticeSegments(state.w,state.h,layer);
  for(const major of [false,true]){
    const segments=all.filter(line=>line.major===major).map(line=>[line.a,line.b]);
    const alpha=far?(major?.069:.044):(major?.20:.115);
    const width=far?(major?.83:.72):(major?1.22:1.03);
    stroke(c,ink,alpha*a,width,segments);
  }
}
function nodes(c,state,layer,ink,a){
  const {w,h,p,mobile}=state,{step,cx,cy,slope}=layer;
  const half=step/(2*slope),radius=mobile?110:180;
  const motion=clamp(Math.abs(state.scrollSpeed||0)/900,0,1);
  const stems=[],feet=[],caps=[];
  // Intersections of the two indexed line families. The parity comes
  // from those same intercepts, so markers never drift off their grid.
  const first=Math.floor((-half-cx)/half),last=Math.ceil((w+half-cx)/half);
  for(let d=first;d<=last;d++){
    const x=cx+d*half,offset=cy+d*step/2;
    const j0=Math.floor((-48-offset)/step),j1=Math.ceil((h+48-offset)/step);
    for(let k=j0;k<=j1;k++){
      const y=offset+k*step;
      const f=p.active*falloff(Math.hypot(x-p.x,y-p.y),radius);
      const anchored=hash(d*83+k*29+222)>.51;
      if(!anchored&&f<.015)continue;
      const height=(anchored?7+hash(d*37+k*91+411)*5:0)+f*29+motion*(anchored?4:0);
      if(height<.5)continue;
      const top=[x,y-height],base=[x,y];
      if(anchored){
        stems.push([base,[x,y-(7+hash(d*37+k*91+411)*5+motion*4)]]);
        feet.push([[x-2.3,y],[x+2.3,y]]);
      }
      // Local lift and short line reinforcement track distance continuously.
      // Ambient strokes are batched; interactive paths fade individually.
      if(f>.015){
        stroke(c,ink,(.14+.44*f)*a*f,1.1+f*.65,[[base,top]]);
        const r=5+13*f;
        stroke(c,ink,.42*f*a,1.05+.5*f,[[[x-r,y-r*slope],[x+r,y+r*slope]],[[x-r,y+r*slope],[x+r,y-r*slope]]]);
        const z=1.8+3.7*f,cap=[[x-z,top[1]],[x,top[1]-z*.55],[x+z,top[1]],[x,top[1]+z*.55]];
        // A small floating registration diamond reads as a lifted node
        // rather than a pulsing dot, with no glow or accent color.
        stroke(c,ink,(.10+.42*f)*a*f,1.1,cap.map((v,i)=>[v,cap[(i+1)%4]]));
      }
      if(anchored)caps.push([[x-1.8,y-height],[x+1.8,y-height]]);
    }
  }
  stroke(c,ink,.19*a,1.0,stems);
  stroke(c,ink,.24*a,1.0,feet);
  stroke(c,ink,.19*a,1.0,caps);
}
export function renderIsometric(c,state,palette){
  if((state.perspective??.9)>0){renderPerspective(c,state,palette,isometricCamera(state));return;}
  const ink=palette.ink||palette.line,a=state.strength*(palette.dark?.83:1)*(state.mobile?.84:1);
  const layers=isometricCamera(state);
  c.save();c.lineCap='round';
  for(const layer of layers)drawPlane(c,state,layer,ink,a);
  nodes(c,state,layers[1],ink,a);
  c.restore();
}
