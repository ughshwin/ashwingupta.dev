import assert from 'node:assert/strict';
import { isometricCamera, latticeSegments,followScroll, renderIsometric } from './isometric.js';
const base={w:1280,h:820,mobile:false,t:0,s:0,scrollSpeed:0,strength:1,perspective:0,p:{x:-1000,y:-1000,dx:0,dy:0,active:0}};
let coverage=0,maxGap=0;
const edgeGap=(points,span)=>{
  const values=[0,...points.filter(v=>v>0&&v<span).sort((a,b)=>a-b),span];
  return Math.max(...values.slice(1).map((v,i)=>v-values[i]));
};
for(const [w,h] of [[390,844],[768,1024],[1280,820],[1920,1080],[2560,1600],[3440,1440],[3840,2160],[5120,1440]])for(const s of [0,185,374,1200,3500,16000,38342])for(const offset of [-.5,0,.5]){
  const state={...base,w,h,mobile:w<=680,s,p:{...base.p,dx:offset,dy:offset}};
  for(const layer of isometricCamera(state))for(const sign of [-1,1]){
    const lines=latticeSegments(w,h,layer).filter(line=>line.sign===sign);
    for(const x of [0,w-1]){
      const gap=edgeGap(lines.map(({a,b})=>a[1]+(x-a[0])*(b[1]-a[1])/(b[0]-a[0])),h);
      assert.ok(gap<=layer.step+.01,`vertical gap ${w}x${h} ${s} ${sign} ${gap}`);
      if(layer.name==='near')maxGap=Math.max(maxGap,gap);
      coverage++;
    }
    for(const y of [0,h-1]){
      const gap=edgeGap(lines.map(({a,b})=>a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1])),w);
      assert.ok(gap<=layer.step/layer.slope+.01,`horizontal gap ${w}x${h} ${s} ${sign} ${gap}`);
      coverage++;
    }
  }
}
// A near-grid cell phase crossing cannot reassign any existing rules.
const phase=86/.30;
const left=latticeSegments(1280,820,isometricCamera({...base,s:phase-.05})[1]);
const right=latticeSegments(1280,820,isometricCamera({...base,s:phase+.05})[1]);
let shared=0;
for(const l of left){
  const r=right.find(v=>v.sign===l.sign&&v.k===l.k);
  if(!r)continue;
  assert.equal(l.major,r.major);assert.ok(Math.abs(r.a[1]-l.a[1]+.03)<1e-8);shared++;
}
assert.ok(shared>20);
const [far,near]=isometricCamera({...base,p:{...base.p,dx:.5,dy:.5}});
const [far0,near0]=isometricCamera(base);
assert.ok(near.cx-near0.cx>3*(far.cx-far0.cx));
assert.ok(near.cy-near0.cy>3*(far.cy-far0.cy));
const [farS,nearS]=isometricCamera({...base,s:1000});
assert.equal(nearS.cy-near0.cy,-300);assert.equal(farS.cy-far0.cy,-105);
// Time-based easing should settle consistently across refresh rates.
const positions=[];
for(const hz of [30,60,120,165]){
  let pos=0;
  for(let i=0;i<Math.round(hz*.4);i++){
    const next=followScroll(pos,1000,1/hz);assert.ok(next.position>pos&&next.position<=1000);pos=next.position;
  }
  positions.push(pos);
}
assert.ok(Math.max(...positions)-Math.min(...positions)<.001);
let pos=0;for(let i=0;i<120;i++)pos=followScroll(pos,1000,1/60).position;
assert.equal(pos,1000);
// Record actual drawing calls at fixed time. Hover changes geometry, not the
// clock, and every painted color is the neutral ink role.
function trace(state){
  let points=[];const calls=[];
  const c={globalAlpha:1,lineWidth:0,strokeStyle:'',beginPath(){points=[]},moveTo(x,y){points.push(['M',x,y])},lineTo(x,y){points.push(['L',x,y])},stroke(){calls.push({points,width:this.lineWidth,color:this.strokeStyle,opacity:this.globalAlpha})},save(){},restore(){}};
  renderIsometric(c,state,{ink:'#1b1c1a',paper:'#f6f5ef',line:'#73756d',accent:'#ac3306',dark:false});
  return calls;
}
const still=trace(base),active=trace({...base,p:{x:1170,y:670,dx:0,dy:0,active:1}});
assert.notDeepEqual(still,active);assert.ok(active.length>still.length);
assert.ok(active.every(call=>call.color==='#1b1c1a'));
console.log(JSON.stringify({edgeChecks:coverage,maxVerticalGap:maxGap,sharedRulesAcrossPhase:shared,refreshPositions:positions,neutral:true,pointerGeometry:true},null,2));
