import assert from 'node:assert/strict';
import {corridorCamera,corridorFaces,corridorParticles,previousParticleBudget,corridorParticleSlice,projectSpace,graphPaperSegments,followScroll,renderCorridorGrid,CORRIDOR_STRENGTH} from '../src/lib/instruments/corridor/geometry.js';
import {createParticlePainter,dustSpriteStops} from '../src/lib/instruments/corridor/particle-paint.js';
import {spaceCamera,spaceFaces,spaceParticles,renderSpace} from '../docs/background-studies/space.js';
import {featherAxis} from '../src/lib/instruments/corridor/reading-blur.js';

// The alpha mask must have a slow start AND finish; its transition must not
// be compressed when its initial stops lie outside the visible viewport.
const stops=gradient=>[...gradient.matchAll(/rgba\(0,0,0,([\d.]+)\) (-?[\d.]+)px/g)].map(([,a,p])=>[Number(a),Number(p)]);
const feather=stops(featherAxis('90deg',-80,80,320,480,0));
assert.deepEqual(feather.slice(0,9).map(([a])=>a),[0,.016,.104,.275,.5,.725,.896,.984,1]);
assert.deepEqual(feather[0],[0,-80]);
assert.deepEqual(feather[8],[1,80]);
assert.deepEqual(feather[9],[1,320]);
assert.deepEqual(feather.at(-1),[0,480]);
assert.deepEqual(stops(featherAxis('90deg',-80,80,320,480,50)).map(([a,p])=>[a,p+50]),feather);

// The preview is a fixed reference, not a runtime dependency. Compare all
// grid commands and the trajectories of retained particles to that reference.
function recorder(){
  const calls=[];
  const context=new Proxy({}, {
    get(_,key){return (...args)=>{
      calls.push([key,...args]);
      if(key==='createLinearGradient'||key==='createRadialGradient')return {addColorStop:(...stop)=>calls.push(['stop',...stop])};
    };},
    set(_,key,value){calls.push(['set',key,typeof value==='object'?'gradient':value]);return true;},
  });
  return {calls,context};
}
const palettes=[{paper:'#101210',ink:'#f4f4ec',dark:true},{paper:'#d6d9d6',ink:'#1b1c1a',dark:false},{paper:'#151715',ink:'#faf9f6',dark:true}];
const spriteRecords=[];
const paint=createParticlePainter(()=>{const r=recorder();spriteRecords.push(r);return {getContext:()=>r.context};});
for(const palette of palettes){
  const rgb=palette.dark?'255,255,255':'0,0,0';
  assert.deepEqual(dustSpriteStops(palette),[[0,`rgba(${rgb},1)`],[.52,`rgba(${rgb},1)`],[.76,`rgba(${rgb},0.55)`],[.92,`rgba(${rgb},0.08)`],[1,`rgba(${rgb},0)`]],'soft dots have a solid core and short monochrome edge falloff, not a broad halo');
}
const probe=palette=>{const r=recorder();paint(r.context,[{kind:'dust',soft:false,x:20,y:20,r:2,opacity:.2}],palette);return r.calls;};
const light=probe(palettes[1]),dark=probe(palettes[0]);
assert.ok(light.some(([action,key,value])=>action==='set'&&key==='fillStyle'&&value==='#000000'),'light-theme particles use near-black pigment');
assert.ok(light.find(([action,key])=>action==='set'&&key==='globalAlpha')[2]>.32,'light-theme gain exceeds the previous .32 probe alpha');
assert.equal(dark.find(([action,key])=>action==='set'&&key==='globalAlpha')[2],.25,'dark-theme gain is retained');
assert.equal(CORRIDOR_STRENGTH,.7);
let frames=0,previousTotal=0,newTotal=0;
const mix={mobile:{dust:0,dot:0,node:0},desktop:{dust:0,dot:0,node:0}};
const softMix={mobile:0,desktop:0},dustSizes={small:0,large:0};
for(const [w,h] of [[390,844],[1280,820],[2560,1600],[3440,1440],[5120,1440]])for(const s of [0,145,421.5,3311])for(const dx of [-.5,0,.5]){
  const state={w,h,s,t:s*.002,p:{dx,dy:dx,x:w*.6,y:h*.7,active:Math.abs(dx)},mobile:w<=680,strength:CORRIDOR_STRENGTH};
  const camera=corridorCamera(state),faces=corridorFaces(camera);
  assert.deepEqual(camera,spaceCamera(state));assert.equal(faces.length,2);
  const oldFaces=spaceFaces(camera,'dual-space');
  for(const [i,face] of faces.entries()){
    assert.deepEqual(face.point(1,2),oldFaces[i].point(1,2));
    for(const major of [false,true]){
      const lines=graphPaperSegments(camera,face,major);assert.ok(lines.length>0&&lines.every(line=>line.screen.flat().every(Number.isFinite)&&line.major===major));
    }
  }
  const particles=corridorParticles(camera,state),previous=spaceParticles(camera,state,'dual-space');
  const previousIds=new Set(previous.map(p=>p.id));
  const position=({id,x,y,d,fade})=>({id,x,y,d,fade});
  assert.deepEqual(particles.filter(p=>previousIds.has(p.id)).map(position),previous.map(position),'world-space particle trajectories are unchanged');
  const baseline=previousParticleBudget(state),oldSlice=slice=>Math.floor(slice*baseline*6/5);
  const retained=particles.filter(p=>{const [slice,i]=p.id.split(':').map(Number);return i<oldSlice(slice+1)-oldSlice(slice);});
  const previousCount=retained.length;
  for(const start of [-5,0,7,42])assert.equal(corridorParticleSlice(state,start+10)-corridorParticleSlice(state,start),baseline*15,'exact 25% increase over the previous 12-per-10 budget');
  assert.ok(particles.length>=previousCount*1.15&&particles.length<=previousCount*1.40,'near-25% visible density with frustum culling');
  for(const particle of retained){
    const [slice,i]=particle.id.split(':').map(Number),ordinal=(oldSlice(slice)+i)*.61803398875+.5,pick=ordinal-Math.floor(ordinal);
    const dust=state.mobile?80:600,dots=state.mobile?40:75,total=dust+dots+(state.mobile?40:110);
    assert.equal(particle.kind,pick<dust/total?'dust':pick<(dust+dots)/total?'dot':'node','retain every existing particle class and its paint');
  }
  previousTotal+=previousCount;newTotal+=particles.length;
  for(const p of particles){
    const device=state.mobile?'mobile':'desktop';
    assert.ok(Number.isFinite(p.r)&&p.r>0&&p.opacity>=0&&p.opacity<=.35);
    assert.equal(typeof p.soft,'boolean');
    assert.ok(p.r<=4.6,'even the largest soft particle has a compact footprint');
    if(p.soft){assert.ok(p.kind==='dust'&&p.near);softMix[device]++;}
    if(p.kind==='dust'&&!p.soft){if(p.r<1)dustSizes.small++;if(p.r>2)dustSizes.large++;}
    mix[device][p.kind]++;
  }
  assert.ok(particles.length>15&&particles.length<350);
  const point=[camera.halfWidth/2,camera.height/2,camera.z+8];
  assert.ok(projectSpace(corridorCamera({...state,s:s+145}),...point)[1]>projectSpace(camera,...point)[1]);
  for(const palette of palettes){
    const a=recorder(),b=recorder();renderSpace(a.context,state,palette,'dual-space');renderCorridorGrid(b.context,state,palette);
    const dustStart=a.calls.findLastIndex(([action,key])=>action==='set'&&key==='fillStyle');
    assert.deepEqual(b.calls,[...a.calls.slice(0,dustStart),['restore']],'exact approved grid commands '+JSON.stringify({w,h,s,dx,palette}));
    const c=recorder();paint(c.context,particles,palette);
    assert.equal(c.calls.filter(([key])=>key==='drawImage').length,particles.filter(p=>p.soft).length,'cached sprites only for deliberately soft particles');
    assert.equal(c.calls.filter(([key])=>key==='arc').length,particles.filter(p=>!p.soft).length,'single sharp arc for every other particle');
    assert.ok(!c.calls.some(([action,key])=>action==='set'&&key==='shadowBlur'),'no per-particle shadow blurs');
    frames++;
  }
}
assert.equal(spriteRecords.length,2,'one cached soft sprite per theme');
assert.ok(Math.abs(newTotal/previousTotal-1.25)<.02,'visible population tracks the new 25% increase across frames');
for(const [device,counts] of Object.entries(mix)){
  const total=counts.dust+counts.dot+counts.node,target=device==='mobile'?[.5,.25,.25]:[600/785,75/785,110/785];
  for(const [i,count] of Object.values(counts).entries())assert.ok(Math.abs(count/total-target[i])<.035,device+' dev population mix');
  assert.ok(softMix[device]/total>.08&&softMix[device]/total<.30,device+' most particles are crisp, some are soft');
}
assert.ok(dustSizes.small>0&&dustSizes.large>0,'sharp dust has both small and large cores');
const tick=(fps)=>{let position=0;for(let i=0;i<fps;i++)position=followScroll(position,1000,1/fps).position;return position;};
assert.ok(Math.abs(tick(60)-tick(144))<.025,'camera travel is refresh independent');
console.log(`${frames} frames preserve the approved grid and trajectories; exact +25% world population, ${((newTotal/previousTotal-1)*100).toFixed(1)}% more visible particles across frames, dev size/class mix, selective soft edges and refresh independence verified.`);
