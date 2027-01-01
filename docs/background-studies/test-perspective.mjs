import assert from 'node:assert/strict';
import { isometricCamera,renderIsometric } from './isometric.js';
import { perspectiveCamera,perspectiveSegments,unprojectPoint,projectPoint } from './perspective.js';

const state={w:1280,h:820,t:0,s:0,mobile:false,perspective:.9,strength:1,scrollSpeed:0,p:{x:-1000,y:-1000,dx:0,dy:0,active:0}};
let indexedLines=0,cornerChecks=0,coverageCases=0;
for(const [w,h] of [[390,844],[844,390],[768,1024],[1280,820],[1920,1080],[2560,1600],[3440,1440],[3840,2160],[5120,1440]])for(const s of [0,374,1200,16000,38342])for(const pointer of [-.5,0,.5])for(const depth of [.25,.6,.9,1]){
  const v={...state,w,h,s,mobile:w<=680,perspective:depth,p:{...state.p,dx:pointer,dy:-pointer}};
  const {camera,layers}=perspectiveCamera(v,isometricCamera(v));
  for(const layer of layers){
    const corners=[[-20,-20],[w+20,-20],[w+20,h+20],[-20,h+20]];
    const world=corners.map(([x,y])=>unprojectPoint(camera,layer.z,x,y));
    assert.ok(world.every(Boolean),'near horizon is outside overscan');
    for(const [i,q] of world.entries()){
      const again=projectPoint(camera,layer.z,q.x,q.y);
      assert.ok(again&&Math.abs(again.x-corners[i][0])<1e-7&&Math.abs(again.y-corners[i][1])<1e-7,'projection inverse roundtrip');
      cornerChecks++;
    }
    const lines=perspectiveSegments(camera,layer,20);
    for(const sign of [-1,1]){
      const intercepts=world.map(q=>(q.y-layer.cy-sign*layer.slope*(q.x-layer.cx))/layer.step);
      const first=Math.ceil(Math.min(...intercepts)+1e-8),last=Math.floor(Math.max(...intercepts)-1e-8);
      const keys=new Set(lines.filter(r=>r.sign===sign).map(r=>r.k));
      for(let k=first;k<=last;k++){assert.ok(keys.has(k),`missing ${w}x${h} ${s} ${depth} ${layer.name} ${sign} ${k}`);indexedLines++;}
      coverageCases++;
    }
    for(const line of lines)for(const [x,y] of [line.a,line.b]){
      assert.ok(Number.isFinite(x)&&Number.isFinite(y)&&x>=-20.002&&x<=w+20.002&&y>=-20.002&&y<=h+20.002);
    }
  }
}
const {camera,layers}=perspectiveCamera(state,isometricCamera(state));
const near=layers[1];
const top=unprojectPoint(camera,near.z,camera.cx,0),bottom=unprojectPoint(camera,near.z,camera.cx,state.h);
const pitchAt=q=>Math.abs(projectPoint(camera,near.z,q.x+near.step,q.y).x-projectPoint(camera,near.z,q.x,q.y).x);
const ratio=pitchAt(bottom)/pitchAt(top);
assert.ok(ratio>6,'large near/far pitch gradient');
const a=projectPoint(camera,1,bottom.x+200,bottom.y),b=projectPoint(camera,1.6,bottom.x+200,bottom.y);
assert.ok(Math.hypot(b.x-camera.cx,b.y-camera.cy)<Math.hypot(a.x-camera.cx,a.y-camera.cy),'Z recession towards camera centre');
assert.ok(b.scale<a.scale);
function trace(s){
  let points=[];const calls=[];
  const c={beginPath(){points=[]},moveTo(x,y){points.push([x,y])},lineTo(x,y){points.push([x,y])},stroke(){calls.push({points,color:this.strokeStyle,width:this.lineWidth,alpha:this.globalAlpha})},save(){},restore(){}};
  renderIsometric(c,s,{ink:'#1b1c1a',paper:'#f6f5ef',line:'#73756d',accent:'#ac3306',dark:false});
  return calls;
}
const prev=trace({...state,perspective:0}),deep=trace(state),hover=trace({...state,p:{x:1150,y:650,dx:0,dy:0,active:1}});
assert.notDeepEqual(prev,deep);assert.notDeepEqual(deep,hover);
assert.ok([...deep,...hover].every(r=>r.color==='#1b1c1a'&&r.points.every(p=>p.every(Number.isFinite))));
console.log(JSON.stringify({coverageCases,cornerChecks,indexedLines,nearFarPitchRatio:+ratio.toFixed(2),trueZRecession:true,neutral:true,pointerGeometry:true},null,2));
