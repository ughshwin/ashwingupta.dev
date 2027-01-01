import assert from 'node:assert/strict';
import { spaceCamera,projectSpace,spaceFaces,diamondSegments,graphPaperSegments,spaceParticles,spaceStudies } from './space.js';
import { draftingGridStyle } from './perspective.js';
let cases=0,graphCases=0;
for(const [w,h] of [[390,844],[1280,820],[2560,1600],[3440,1440],[5120,1440]])for(const s of [0,145,421.5,3311])for(const dx of [-.5,0,.5]){
  const state={w,h,s,p:{dx,dy:dx,x:-1000,y:-1000,active:0},mobile:w<=680,t:0,strength:1};
  const camera=spaceCamera(state);
  for(const {id} of spaceStudies){
    const faces=spaceFaces(camera,id);
    assert.equal(faces.length,id==='diamond-space'?1:id==='dual-space'?2:4);
    for(const face of faces){const lines=diamondSegments(camera,face);assert.ok(lines.length>0);for(const line of lines){assert.ok(line.screen.flat().every(Number.isFinite));assert.ok(line.endpoints.every(p=>p[2]>=camera.z+camera.near-1e-6&&p[2]<=camera.z+camera.far+1e-6));}}
    if(id==='dual-space')for(const face of faces){
      for(const major of [false,true]){
        const rules=graphPaperSegments(camera,face,major);assert.ok(rules.length>10);
        assert.ok(rules.every(r=>r.major===major&&r.screen.flat().every(Number.isFinite)&&r.endpoints.every(([x,y,z])=>z>camera.z&&Math.abs(y)===camera.height&&Math.abs((x-r.sign*z)/.26-r.id)<1e-6)));
        const next=spaceCamera({...state,s:s+18});const nextFace=spaceFaces(next,id).find(f=>f.name===face.name);
        const ids=new Set(graphPaperSegments(next,nextFace,major).map(r=>`${r.sign}:${r.id}`));
        assert.ok(rules.filter(r=>ids.has(`${r.sign}:${r.id}`)).length>rules.length*.8,'continuous indexed world rules across scroll');
        graphCases++;
      }
    }
    if(id==='enclosed-space')for(let i=0;i<faces.length;i++){
      const a=faces[i],b=faces[(i+1)%faces.length],z=camera.z+10;
      const delta=a.point(a.max,z).map((v,j)=>v-b.point(b.min,z)[j]);assert.ok(delta.every(v=>Math.abs(v)<1e-9),'connected perimeter');
    }
    const p=spaceParticles(camera,state,id);assert.ok(p.length>15&&p.length<280,'bounded dust density');assert.ok(p.every(x=>x.r>=.72&&x.r<=2.6&&x.fade>=0&&x.fade<=1));
    assert.deepEqual(p,spaceParticles(camera,state,id),'repeatable particle identity');
    const point=[camera.halfWidth/2,camera.height/2,camera.z+8],before=projectSpace(camera,...point),after=projectSpace(spaceCamera({...state,s:s+145}),...point);
    assert.ok(after[1]>before[1],'forward Z travel');cases++;
  }
}
assert.ok(draftingGridStyle.near.major.alpha>draftingGridStyle.near.minor.alpha&&draftingGridStyle.majorEvery===4);
console.log(`${cases} spatial frusta and ${graphCases} drafting-grid cases passed; continuous seams, stable line IDs, finite lines, bounded dust, deterministic identities and forward travel verified.`);
