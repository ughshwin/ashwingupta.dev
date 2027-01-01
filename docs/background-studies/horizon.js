// Original one-point ground-plane projection. World units are square cells.
// Only the camera moves; neither the geometry nor row IDs are recycled.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};

export function horizonCamera({w,h,s,p,mobile}){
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

export function projectFloor(camera,x,z){
  const depth=z-camera.z;
  return [camera.vanishingX+camera.focal*(x-camera.x)/depth,
    camera.horizon+camera.plane/depth];
}

export function floorRows(camera){
  const {z,near,far}=camera,rows=[];
  for(let id=Math.floor(z+far);id>=Math.ceil(z+near);id--){
    const [,y]=projectFloor(camera,0,id);
    rows.push({id,y,depth:(y-camera.horizon)/(camera.h-camera.horizon)});
  }
  return rows;
}

export function floorRays(camera){
  const {w,z,x,focal,vanishingX,far,near}=camera;
  const min=Math.floor(x+(-20-vanishingX)*far/focal)-1;
  const max=Math.ceil(x+(w+20-vanishingX)*far/focal)+1;
  return Array.from({length:max-min+1},(_,i)=>{
    const id=min+i;
    return {id,from:projectFloor(camera,id,z+far),to:projectFloor(camera,id,z+near)};
  });
}

export function renderHorizon(c,state,palette){
  const camera=horizonCamera(state),{horizon,h,w}=camera;
  // Match the normal site ink, no orange or forced all-black surface.
  const color=palette.ink, strength=state.strength, dark=palette.dark;
  const rows=floorRows(camera),rays=floorRays(camera);
  const opacity=dark?.72:.35;
  const grad=c.createLinearGradient(0,horizon,0,h);
  // The cutoff is in the invisible part of the distance fade. Consequently
  // rows and columns enter the rendered frustum without a hard horizon seam.
  const hex=(a)=>color+Math.round(clamp(a,0,1)*255).toString(16).padStart(2,'0');
  for(const [stop,alpha] of [[0,0],[.065,0],[.12,.13],[.26,.43],[.55,.77],[1,1]])grad.addColorStop(stop,hex(alpha));
  c.save();
  c.lineCap='butt';c.lineJoin='round';
  c.beginPath();for(const ray of rays){c.moveTo(...ray.from);c.lineTo(...ray.to);}
  c.strokeStyle=grad;
  if(dark){c.globalAlpha=.12*strength;c.lineWidth=4.5;c.stroke();}
  c.globalAlpha=clamp(opacity*strength,0,1);c.lineWidth=dark?1.65:1.45;c.stroke();
  for(const row of rows){
    const v=clamp(row.depth,0,1),fade=smooth(.065,.23,v)*(.27+.73*Math.sqrt(v));
    if(fade<.001)continue;
    c.beginPath();c.moveTo(-24,row.y);c.lineTo(w+24,row.y);c.strokeStyle=color;
    if(dark){c.globalAlpha=.13*fade*strength;c.lineWidth=2+3*v;c.stroke();}
    c.globalAlpha=clamp(opacity*fade*strength,0,1);c.lineWidth=.65+(dark?1.25:1.05)*Math.sqrt(v);c.stroke();
  }
  c.restore();
}
