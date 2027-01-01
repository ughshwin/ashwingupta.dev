import assert from 'node:assert/strict';
import { horizonCamera,projectFloor,floorRows,floorRays,renderHorizon } from './horizon.js';
import { followScroll } from './isometric.js';

let count=0;
for(const [w,h] of [[390,844],[768,1024],[1280,820],[1920,1080],[2560,1600],[3440,1440],[5120,1440],[1920,480]]){
  for(const s of [0,145,327.5,4915,14499.99])for(const dx of [-.5,0,.5])for(const dy of [-.5,0,.5]){
    const state={w,h,s,p:{dx,dy},mobile:w<=680,strength:1,t:0};
    const cam=horizonCamera(state),rows=floorRows(cam),rays=floorRays(cam);
    assert.ok(cam.horizon>h*.43&&cam.horizon<h*.51);
    assert.ok(rows.length>20&&rows.every((r,i)=>Number.isFinite(r.y)&&r.y>cam.horizon&&r.y<h+24.001&&(!i||r.y>rows[i-1].y)));
    assert.ok(rays.length>2&&rays.every(r=>r.from.every(Number.isFinite)&&r.to.every(Number.isFinite)));
    assert.ok(rays[0].from[0]<0&&rays.at(-1).from[0]>w,'both viewport edges covered at far plane');
    assert.ok(rays[0].to[0]<0&&rays.at(-1).to[0]>w,'both viewport edges covered at near plane');
    for(const r of rays){
      const [x,y]=r.from,[xx,yy]=r.to;
      assert.ok(Math.abs(x+(cam.horizon-y)*(xx-x)/(yy-y)-cam.vanishingX)<1e-7,'one shared vanishing point');
    }
    const row=rows[Math.floor(rows.length*.9)];
    const after=horizonCamera({...state,s:s+43});
    const a=projectFloor(cam,cam.x+1,row.id),b=projectFloor(after,cam.x+1,row.id);
    assert.ok(b[1]>a[1]&&b[0]>a[0],'forward scroll approaches and enlarges fixed world geometry');
    assert.deepEqual(projectFloor(horizonCamera({...state,s:s+43-43}),cam.x+1,row.id),a);
    assert.deepEqual(horizonCamera({...state,t:900}),cam,'no autonomous drift');
    assert.ok(rows.at(-1).y-rows.at(-2).y>rows[1].y-rows[0].y,'depth compression');
    count++;
  }
}
// Same camera easing at 60 and 120 Hz with no reverse-scroll velocity lag.
const simulate=(hz,target)=>{let position=0;for(let i=0;i<hz;i++)position=followScroll(position,target,1/hz).position;return position;};
assert.ok(Math.abs(simulate(60,900)-simulate(120,900))<.03);
assert.ok(followScroll(900,0,1/60).position<900);
const state={w:1280,h:820,s:0,p:{dx:0,dy:0},mobile:false,strength:1};
for(const dark of [true,false]){
  const palette={ink:dark?'#f4f4ec':'#1b1c1a',dark};
  const drawn=[],stops=[];
  const ctx={save(){},restore(){},beginPath(){},moveTo(x,y){drawn.push([x,y]);},lineTo(x,y){drawn.push([x,y]);},stroke(){},createLinearGradient(){return {addColorStop(stop,color){stops.push([stop,color]);}};}};
  renderHorizon(ctx,state,palette);
  assert.ok(drawn.every(([,y])=>y>=horizonCamera(state).horizon));
  assert.ok(stops.every(([,color])=>color.startsWith(palette.ink)));
}
console.log(`${count} camera/frustum cases passed; forward/reverse projection, edge coverage, horizon, depth compression and neutral strokes verified.`);
