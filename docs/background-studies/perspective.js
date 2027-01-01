// Perspective drafting field. A tilted world plane has camera-space depth
// D = z - tilt*(y - cy)/h. Projection uses 1/D, so parallel lines genuinely
// converge and a point translated away on Z approaches the camera centre.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};

// The isometric study's fine drafting hierarchy is also used by the
// corridor. Keep its cadence and weights in the renderer that owns them.
export const draftingGridStyle=Object.freeze({majorEvery:4,near:{major:{alpha:.225,width:1.26},minor:{alpha:.135,width:1.05}},far:{major:{alpha:.095,width:.86},minor:{alpha:.057,width:.74}}});

export function perspectiveCamera(state,baseLayers){
  const {w,h,p,mobile}=state,amount=clamp(state.perspective??.9,0,1);
  const dx=clamp(p.dx||0,-.5,.5),dy=clamp(p.dy||0,-.5,.5);
  const camera={w,h,amount,cx:w*.57+dx*w*.075*amount,cy:h*.50+dy*h*.06*amount,tilt:(1.65+dy*.055)*amount};
  // Even at maximum strength keep the mathematical horizon outside the
  // overscan, including short ultrawide viewports and pointer extremes.
  camera.tilt=Math.min(camera.tilt,.90*h/(camera.cy+32));
  const layers=baseLayers.map(layer=>{
    const far=layer.name==='far';
    return {...layer,z:far?1+1.00*amount:1,step:layer.step*(far?1+.55*amount:1),
      cx:layer.cx*(far?1:1+.22*amount),cy:layer.cy};
  });
  return {camera,layers};
}

export function projectPoint(camera,z,x,y){
  const {cx,cy,h,tilt}=camera,d=z-tilt*(y-cy)/h;
  if(d<=.04)return null;
  return {x:cx+(x-cx)/d,y:cy+(y-cy)/d,scale:1/d};
}
export function unprojectPoint(camera,z,x,y){
  const {cx,cy,h,tilt}=camera,q=(1+tilt*(y-cy)/h)/z;
  if(q<=.04)return null;
  return {x:cx+(x-cx)/q,y:cy+(y-cy)/q};
}

function cameraCorners(camera,layer,margin){
  const {w,h}=camera;
  return [[-margin,-margin],[w+margin,-margin],[w+margin,h+margin],[-margin,h+margin]]
    .map(([x,y])=>unprojectPoint(camera,layer.z,x,y)).filter(Boolean);
}

// The inverse-projected four corners give all visible world intercepts.
// Solve the corresponding screen-space homogeneous line against every edge,
// including nearly vertical cases. No arbitrary end points near the horizon.
export function perspectiveSegments(camera,layer,margin=20){
  const {cx,cy,h,w,tilt}=camera,{z,step,slope}=layer;
  const corners=cameraCorners(camera,layer,margin),segments=[];
  const left=-margin,right=w+margin,top=-margin,bottom=h+margin;
  if(corners.length!==4)return segments;
  for(const sign of [-1,1]){
    const m=sign*slope;
    const intercepts=corners.map(q=>q.y-layer.cy-m*(q.x-layer.cx));
    const first=Math.floor(Math.min(...intercepts)/step),last=Math.ceil(Math.max(...intercepts)/step);
    for(let k=first;k<=last;k++){
      const C=layer.cy+k*step-cy+m*(cx-layer.cx);
      const A=-z*m,B=z-C*tilt/h;
      const points=[];
      const push=(x,y)=>{if(x>=left-.001&&x<=right+.001&&y>=top-.001&&y<=bottom+.001&&!points.some(p=>Math.hypot(p[0]-x,p[1]-y)<.001))points.push([x,y]);};
      if(Math.abs(B)>1e-9)for(const x of [left,right])push(x,cy+(C-A*(x-cx))/B);
      if(Math.abs(A)>1e-9)for(const y of [top,bottom])push(cx+(C-B*(y-cy))/A,y);
      if(points.length>=2)segments.push({sign,k,major:k%draftingGridStyle.majorEvery===0,a:points[0],b:points[1]});
    }
  }
  return segments;
}

function stroke(c,ink,alpha,width,segments){
  if(!segments.length||alpha<=0)return;
  c.strokeStyle=ink;c.globalAlpha=clamp(alpha,0,1);c.lineWidth=width;
  c.beginPath();for(const [a,b] of segments){c.moveTo(...a);c.lineTo(...b);}c.stroke();
}
const xy=p=>[p.x,p.y];
const polygonSegments=points=>points.map((p,i)=>[p,points[(i+1)%points.length]]);
function depthInk(c,ink,h,amount,far){
  if(!/^#[\da-f]{6}$/i.test(ink)||!c.createLinearGradient)return ink;
  const color=a=>ink+Math.round(clamp(a,0,1)*255).toString(16).padStart(2,'0');
  const g=c.createLinearGradient(0,0,0,h);
  g.addColorStop(0,color(1-(far?.75:.72)*amount));
  g.addColorStop(.48,color(1-(far?.47:.39)*amount));
  g.addColorStop(1,color(1));
  return g;
}
function drawGrid(c,state,camera,layer,ink,a){
  const far=layer.name==='far',lines=perspectiveSegments(camera,layer);
  const tone=depthInk(c,ink,state.h,camera.amount,far);
  for(const major of [false,true]){
    const segments=lines.filter(line=>line.major===major).map(line=>[line.a,line.b]);
    const style=draftingGridStyle[far?'far':'near'][major?'major':'minor'];
    stroke(c,tone,style.alpha*a,style.width,segments);
  }
}

function renderDepthNodes(c,state,camera,layer,ink,a){
  const {w,h,p,mobile}=state,{step,cx,cy,slope,z}=layer;
  const {amount,tilt}=camera,half=step/(2*slope);
  // Very distant cells become subpixel registration marks. The grid is
  // still complete there; restrict node enumeration to useful depth.
  const cutoff=tilt>0?Math.max(-32,camera.cy+(z*.34-1)*h/tilt):-32;
  const corners=[[-32,cutoff],[w+32,cutoff],[w+32,h+32],[-32,h+32]]
    .map(([x,y])=>unprojectPoint(camera,z,x,y)).filter(Boolean);
  if(corners.length!==4)return;
  const xs=corners.map(q=>q.x),ys=corners.map(q=>q.y);
  const x0=Math.min(...xs)-half,x1=Math.max(...xs)+half,y0=Math.min(...ys)-step,y1=Math.max(...ys)+step;
  const d0=Math.floor((x0-cx)/half),d1=Math.ceil((x1-cx)/half);
  const radius=mobile?110:185,motion=clamp(Math.abs(state.scrollSpeed||0)/900,0,1);
  const guide=[],tips=[],bayRails=[],bayFaces=[];
  for(let d=d0;d<=d1;d++){
    const x=cx+d*half,offset=cy+d*step/2;
    const k0=Math.floor((y0-offset)/step),k1=Math.ceil((y1-offset)/step);
    for(let k=k0;k<=k1;k++){
      const y=offset+k*step,base=projectPoint(camera,z,x,y);
      if(!base||base.x< -70||base.x>w+70||base.y< -70||base.y>h+70)continue;
      const f=p.active*smooth(1-Math.hypot(base.x-p.x,base.y-p.y)/radius);
      const density=smooth((base.scale-.25)/.48);
      const anchored=hash(d*83+k*29+222)>.62;
      if((anchored&&density>.06)||f>.014){
        // These registration marks travel AWAY from the viewer, not up on
        // a screen-space Y axis. Their ends scale with true camera distance.
        const dz=amount*((anchored?.085+hash(d*37+k*91+411)*.085:0)+f*.52+motion*.035);
        const tip=projectPoint(camera,z+dz,x,y);
        if(tip){
          const v=xy(base),q=xy(tip),r=clamp(tip.scale*2.8,1,4.5);
          if(anchored){guide.push([v,q]);tips.push([[q[0]-r,q[1]],[q[0]+r,q[1]]]);}
          if(f>.014){
            stroke(c,ink,.49*f*a,1.1+.65*f,[[v,q]]);
            const cap=[[q[0]-r,q[1]],[q[0],q[1]-r*.65],[q[0]+r,q[1]],[q[0],q[1]+r*.65]];
            stroke(c,ink,.58*f*a,1.15,polygonSegments(cap));
          }
        }
      }
      // Occasional open wireframe depth bays; four corners move along Z.
      // The nearest bay grows smoothly with the pointer, without filling
      // any faces or turning the background into a field of solid blocks.
      if(base.scale<.57||base.y<h*.16)continue;
      const periphery=base.x<w*.25||base.x>w*.74||base.y>h*.73;
      const ambient=periphery&&hash(d*181+k*73+913)>.90;
      const world=[[x,y],[x+half,y+step/2],[x,y+step],[x-half,y+step/2]];
      const front=world.map(v=>projectPoint(camera,z,...v));
      if(front.some(v=>!v))continue;
      const centre=front.reduce((r,v)=>[r[0]+v.x*.25,r[1]+v.y*.25],[0,0]);
      const hover=p.active*smooth(1-Math.hypot(centre[0]-p.x,centre[1]-p.y)/radius);
      if(!ambient&&hover<.12)continue;
      const dz=amount*((ambient?.49:0)+hover*.69);
      if(dz<.025)continue;
      const back=world.map(v=>projectPoint(camera,z+dz,...v));
      if(back.some(v=>!v))continue;
      const frontPts=front.map(xy),backPts=back.map(xy);
      const rails=frontPts.map((v,i)=>[v,backPts[i]]);
      if(ambient){bayRails.push(...rails);bayFaces.push(...polygonSegments(backPts));}
      if(hover>.12){
        stroke(c,ink,.29*hover*a,1.08,rails);
        stroke(c,ink,.46*hover*a,1.24,polygonSegments(backPts));
        stroke(c,ink,.26*hover*a,1.25,polygonSegments(frontPts));
      }
    }
  }
  const tone=depthInk(c,ink,h,amount,false);
  stroke(c,tone,.21*a,1.03,guide);
  stroke(c,tone,.25*a,1.03,tips);
  stroke(c,tone,.28*a*amount,1.14,bayRails);
  stroke(c,tone,.35*a*amount,1.23,bayFaces);
}
export function renderPerspective(c,state,palette,baseLayers){
  const {camera,layers}=perspectiveCamera(state,baseLayers);
  const ink=palette.ink||palette.line,a=state.strength*(palette.dark?.83:1)*(state.mobile?.84:1);
  c.save();c.lineCap='round';c.lineJoin='round';
  for(const layer of layers)drawGrid(c,state,camera,layer,ink,a);
  renderDepthNodes(c,state,camera,layers[1],ink,a);
  c.restore();
}
