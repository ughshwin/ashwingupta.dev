import { studies, renderScene } from './studies.js';
import { depthStudies, isDepthStudy } from './depth.js';
import { followScroll } from './isometric.js';
import { isSpatialTravel,CORRIDOR_STRENGTH } from './space.js';
import { softenWithBlur } from './reading-blur.js';

const params = new URLSearchParams(location.search);
const generalKey='portfolio-background-study';
const depthKey='portfolio-depth-study';
const readKey=key=>{try{return JSON.parse(sessionStorage.getItem(key)||'{}')}catch{return {}}};
const lastCollection=readKey(generalKey).collection;
const collection=params.get('collection')==='depth'||isDepthStudy(params.get('background'))||window.__backgroundStudySet==='depth'||(!window.__backgroundStudySet&&!params.has('collection')&&!params.has('background')&&lastCollection==='depth')?'depth':'original';
const storageKey=collection==='depth'?depthKey:generalKey;
const isHorizon=id=>id==='horizon'||isSpatialTravel(id);
const travels=id=>id==='lattice'||isHorizon(id);
const modes=[{id:'baseline',name:'Original background',detail:'The current portfolio without a background treatment.'},...(collection==='depth'?[...depthStudies,...studies.filter(x=>x.id==='contour'||travels(x.id)).map(x=>({...x,name:x.id==='contour'?x.name+' (first study)':x.name}))]:studies)];
const valid=id=>modes.some(mode=>mode.id===id);
const read=()=>{try{return JSON.parse(sessionStorage.getItem(storageKey)||'{}')}catch{return {}}};
const stored=read();
let id=valid(params.get('background'))?params.get('background'):valid(window.__backgroundStudyDefault)?window.__backgroundStudyDefault:valid(stored.id)?stored.id:collection==='depth'?'terrain':'drift';
const queryIntensity=params.has('intensity')?Number(params.get('intensity')):NaN;
let strength=Number.isFinite(queryIntensity)?Math.max(.25,Math.min(1.25,Math.round(queryIntensity/5)*.05)):Number.isFinite(stored.strength)?Math.max(.25,Math.min(1.25,stored.strength)):1;
const activeStrength=()=>id==='dual-space'?CORRIDOR_STRENGTH:strength;
let perspective=params.has('perspective')&&Number.isFinite(Number(params.get('perspective')))?Math.max(0,Math.min(1,Number(params.get('perspective'))/100)):Number.isFinite(stored.perspective)?Math.max(0,Math.min(1,stored.perspective)):.9;
let paused=stored.paused===true;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const pointer=matchMedia('(hover: hover) and (pointer: fine)');
const controls=params.get('controls')!=='0';
const state={w:1,h:1,t:0,s:0,scrollSpeed:0,p:{x:-1000,y:-1000,dx:0,dy:0,active:0},mobile:false,strength:activeStrength(),perspective};
const target={x:-1000,y:-1000,active:0};
let frame=0,idleFrame=0,last=0,dpr=1,regions=[],readingZones=[],palette,ready=false,layoutDirty=true;

const canvas=document.createElement('canvas');
canvas.id='background-study-canvas';
canvas.setAttribute('aria-hidden','true');
canvas.setAttribute('role','presentation');
const context=canvas.getContext('2d',{alpha:false});
if(context)document.body.prepend(canvas);

const studio=document.createElement('aside');
studio.id='background-studio';
studio.setAttribute('aria-label','Background preview controls');
studio.hidden=!controls;
studio.innerHTML=`<div class="studio-top"><span class="studio-title">${collection==='depth'?'Depth studio':'Background studio'}</span><button type="button" id="studio-collapse" aria-expanded="true" aria-controls="studio-content">Hide controls</button></div>
  <div class="studio-body" id="studio-content">
    <div class="studio-row"><button type="button" id="studio-prev" aria-label="Previous background">‹</button>
    <select id="studio-mode" aria-label="Background treatment"></select>
    <button type="button" id="studio-next" aria-label="Next background">›</button></div>
    <p id="studio-detail" aria-live="polite"></p>
    <div class="studio-row"><label for="studio-intensity">Intensity</label><input type="range" id="studio-intensity" min="25" max="125" step="5" value="100"><output for="studio-intensity" class="studio-output">100%</output><button type="button" id="studio-pause">Pause</button></div>
    <div class="studio-row" id="studio-depth-row" hidden><label for="studio-depth">Z depth</label><input type="range" id="studio-depth" min="0" max="100" step="5" value="90"><output for="studio-depth" class="studio-output">90%</output></div>
  </div>`;
document.body.append(studio);
const modeSelect=studio.querySelector('#studio-mode');
for(const mode of modes)modeSelect.add(new Option(mode.name,mode.id));
const slider=studio.querySelector('#studio-intensity');
const output=studio.querySelector('output[for="studio-intensity"]');
const depthSlider=studio.querySelector('#studio-depth');
const depthOutput=studio.querySelector('output[for="studio-depth"]');
const depthRow=studio.querySelector('#studio-depth-row');
const detail=studio.querySelector('#studio-detail');
const pause=studio.querySelector('#studio-pause');
const collapse=studio.querySelector('#studio-collapse');
const content=studio.querySelector('#studio-content');

function persist(){
  try{
    sessionStorage.setItem(storageKey,JSON.stringify({id,strength,perspective,paused,collection}));
    if(collection==='depth')sessionStorage.setItem(generalKey,JSON.stringify({...readKey(generalKey),collection}));
  }catch{}
}
function colors(el){
  const style=getComputedStyle(el);
  return {paper:style.getPropertyValue('--paper').trim(),ink:style.getPropertyValue('--ink').trim(),line:style.getPropertyValue('--strong').trim(),accent:style.getPropertyValue('--accent').trim(),dark: el.classList.contains('inked')||document.documentElement.dataset.theme==='dark'};
}
function updateRegions(){
  if(!context)return;
  layoutDirty=false;
  const docSpace=travels(id),origin=docSpace?scrollY:0;
  palette=colors(document.documentElement);
  regions=[...document.querySelectorAll('#main .chapter.inked, body > footer.inked')].map(el=>{
    const bounds=el.getBoundingClientRect();
    return {top:docSpace?bounds.top+origin:Math.max(0,bounds.top),bottom:docSpace?bounds.bottom+origin:Math.min(state.h,bounds.bottom),palette:colors(el)};
  }).filter(region=>region.bottom>region.top);
  // Texture is intentionally more pronounced in the spaces around the
  // editorial columns and instruments. Keep the content geometry untouched.
  if(!isDepthStudy(id)&&!docSpace){readingZones=[];return;}
  const columns=[...document.querySelectorAll('#main :is(.bio,.catalog,.copy,.document,.essays,.pick)')];
  // The horizon has bright foreground strokes. Protect the actual headings,
  // search and tool strips too, leaving the rest of the ground plane open.
  if(isHorizon(id))columns.push(...document.querySelectorAll('#main :is(.collection-top h2,.collection-top label,.categories,.section-head h2,.section-head > p,.section-head > small,.viewer .tools,.viewer .part-prompt,.jump,.part-detail)'));
  if(id==='dual-space')columns.push(...document.querySelectorAll('#main .viewer .viewport'));
  readingZones=columns.filter(el=>!columns.some(other=>other!==el&&other.contains(el))).map(el=>{
    const r=el.getBoundingClientRect();
    const section=el.closest('section')?.getBoundingClientRect();
    // Reading panes may be in a sticky preview. Ordinary sections and
    // columns use cached document coordinates; only a sticky ancestor
    // needs a live viewport rectangle during scrolling.
    let live=null;
    if(docSpace)for(let parent=el;parent&&parent!==document.body;parent=parent.parentElement){
      if(['sticky','fixed'].includes(getComputedStyle(parent).position)){live=el;break;}
    }
    const compact=isHorizon(id)&&!el.matches('.bio,.catalog,.copy,.document,.essays,.pick');
    return {left:r.left-5,right:r.right+5,top:r.top-5+origin,bottom:r.bottom+5+origin,clipTop:section?section.top+origin:0,clipBottom:section?section.bottom+origin:docSpace?document.documentElement.scrollHeight:state.h,paper:colors(el.closest('.inked')||document.documentElement).paper,dense:!el.classList.contains('bio'),compact,model:el.matches('.viewer .viewport'),live};
  }).filter(r=>docSpace||r.bottom>0&&r.top<state.h&&r.right>0&&r.left<state.w);
}
function softenReadingZone(zone){
  const {left:l,right:r,top:t,bottom:b,paper}=zone;
  const f=zone.compact?16:state.mobile?34:76;
  // The current palette is a six-digit hex token. Match the RGB channels
  // at both ends so the canvas gradient cannot interpolate through black.
  const clear=/^#[\da-f]{6}$/i.test(paper)?paper+'00':paper==='white'?'#ffffff00':'transparent';
  const c=context;
  c.save();c.beginPath();c.rect(0,Math.max(0,zone.clipTop),state.w,Math.max(0,Math.min(state.h,zone.clipBottom)-Math.max(0,zone.clipTop)));c.clip();
  const spatial=id==='voxel-relief'||id==='routing-space';
  c.globalAlpha=isHorizon(id)?(zone.compact?.91:zone.dense?.87:.79):id==='lattice'?(zone.dense?.78:.66):spatial&&zone.dense?.88:.78;c.fillStyle=paper;
  c.fillRect(l,t,r-l,b-t);
  // Linear and radial feathering outside the text column creates intentional
  // clear space without a visible panel, outline or foreground filter.
  const strip=(x,y,width,height,x0,y0,x1,y1)=>{
    const g=c.createLinearGradient(x0,y0,x1,y1);
    g.addColorStop(0,paper);g.addColorStop(1,clear);
    c.fillStyle=g;c.fillRect(x,y,width,height);
  };
  strip(l-f,t,f,b-t,l,0,l-f,0);strip(r,t,f,b-t,r,0,r+f,0);
  strip(l,t-f,r-l,f,0,t,0,t-f);strip(l,b,r-l,f,0,b,0,b+f);
  for(const [x,y,fx,fy] of [[l,t,-1,-1],[r,t,1,-1],[r,b,1,1],[l,b,-1,1]]){
    const g=c.createRadialGradient(x,y,0,x,y,f);g.addColorStop(0,paper);g.addColorStop(1,clear);
    c.fillStyle=g;c.fillRect(x+(fx<0?-f:0),y+(fy<0?-f:0),f,f);
  }
  c.restore();
}
function resize(){
  if(!context)return;
  state.w=window.innerWidth;state.h=window.innerHeight;state.mobile=state.w<=680;
  dpr=Math.min(devicePixelRatio||1,state.mobile?1.25:1.5);
  canvas.width=Math.round(state.w*dpr);canvas.height=Math.round(state.h*dpr);
  context.setTransform(dpr,0,0,dpr,0,0);
  layoutDirty=true; paint();
}
function paint(){
  if(!context||id==='baseline')return;
  // Apply preview-scoped theme tokens before sampling the canvas palette.
  if(!ready)document.body.dataset.backgroundStudy=id;
  if(layoutDirty)updateRegions();
  const scrollOffset=travels(id)?scrollY:0;
  context.globalAlpha=1;
  context.fillStyle=palette.paper;context.fillRect(0,0,state.w,state.h);
  renderScene(context,state,palette,id);

  for(const region of regions){
    const top=Math.max(0,region.top-scrollOffset),bottom=Math.min(state.h,region.bottom-scrollOffset);
    if(bottom<=top)continue;
    context.save();
    context.beginPath();context.rect(0,top,state.w,bottom-top);context.clip();
    context.globalAlpha=1;context.fillStyle=region.palette.paper;context.fillRect(0,top,state.w,bottom-top);
    renderScene(context,state,region.palette,id);
    context.restore();
  }
  const visibleZones=[];
  if(travels(id)||isDepthStudy(id))for(const zone of readingZones){
    const live=zone.live?.getBoundingClientRect();
    const r={...zone,left:live?live.left-5:zone.left,right:live?live.right+5:zone.right,top:live?live.top-5:zone.top-scrollOffset,bottom:live?live.bottom+5:zone.bottom-scrollOffset,clipTop:zone.clipTop-scrollOffset,clipBottom:zone.clipBottom-scrollOffset};
    if(r.bottom>0&&r.top<state.h&&r.right>0&&r.left<state.w){
      if(id==='dual-space')visibleZones.push(r);else softenReadingZone(r);
    }
  }
  if(id==='dual-space')softenWithBlur(canvas,state,visibleZones);
  context.globalAlpha=1;
  ready=true;
}
// Coalesce native scroll and layout notifications into the next paint.
// In static modes, only a single frame is needed to track section surfaces.
function scheduleStaticPaint(){
  if((paused||reduced.matches)&&id!=='baseline'&&!idleFrame){
    idleFrame=requestAnimationFrame(()=>{idleFrame=0;paint();});
  }
}
function invalidateLayout(){layoutDirty=true;scheduleStaticPaint();}
function loop(now){
  frame=0;
  if(id==='baseline'||document.hidden||!context||paused||reduced.matches)return;
  // Lightweight camera renderers follow the browser's refresh
  // while the more expensive studies retain their original 30 FPS cap.
  if(travels(id)||!last||now-last>=32){
    const dt=last?Math.min((now-last)/1000,.08):0;
    last=now;state.t+=dt;
    if(travels(id)&&dt>0){
      const scroll=followScroll(state.s,scrollY,dt);
      state.s=scroll.position;
      state.scrollSpeed+=(scroll.speed-state.scrollSpeed)*(-Math.expm1(-dt*10));
    }
    const p=state.p;
    const smooth=1-Math.exp(-dt*11);
    p.active+=(target.active-p.active)*smooth;
    if(target.active){
      p.x+=(target.x-p.x)*smooth;p.y+=(target.y-p.y)*smooth;
    }
    p.dx+=(p.active*(p.x/state.w-.5)-p.dx)*smooth;
    p.dy+=(p.active*(p.y/state.h-.5)-p.dy)*smooth;
    paint();
  }
  frame=requestAnimationFrame(loop);
}
function reconcile(){
  if(frame){cancelAnimationFrame(frame);frame=0;}
  if(idleFrame){cancelAnimationFrame(idleFrame);idleFrame=0;}
  last=0;
  if(id==='baseline'||!context){
    document.body.dataset.backgroundStudy='baseline';canvas.hidden=true;
    return;
  }
  canvas.hidden=false;
  if(!palette)resize();
  if(reduced.matches||paused){
    target.active=0;
    // A manual pause freezes the camera frame, while reduced motion
    // has a fully static, unshifted camera irrespective of page scroll.
    if(!travels(id)||reduced.matches){
      state.p.active=0;state.p.dx=state.p.dy=0;state.s=0;state.scrollSpeed=0;
      if(travels(id))state.t=0;
    }
    paint();
  }else if(!document.hidden){paint();frame=requestAnimationFrame(loop);}
}
function selectMode(next,updateUrl=true){
  if(!valid(next))return;
  id=next;state.t=0;state.s=reduced.matches||paused?0:scrollY;state.scrollSpeed=0;state.strength=activeStrength();layoutDirty=true;
  ready=false;modeSelect.value=next;
  slider.value=String(Math.round(state.strength*100));output.value=slider.value+'%';slider.disabled=id==='dual-space';
  depthRow.hidden=next!=='lattice';
  detail.textContent=context?modes.find(mode=>mode.id===next).detail:'Canvas unavailable; the original background is retained.';
  if(updateUrl){
    const url=new URL(location.href);url.searchParams.set('background',next);
    if(next==='lattice')url.searchParams.set('perspective',String(Math.round(perspective*100)));
    if(collection==='depth')url.searchParams.set('collection','depth');
    try{history.replaceState(null,'',url);}catch{/* file:// snapshots keep the selection in memory */}
  }
  persist();reconcile();
}
function step(delta){const current=modes.findIndex(m=>m.id===id);selectMode(modes[(current+delta+modes.length)%modes.length].id);}
function syncMotion(){
  pause.textContent=reduced.matches?'Motion off':paused?'Resume':'Pause';
  pause.setAttribute('aria-pressed',String(paused||reduced.matches));
  pause.disabled=reduced.matches||!context;
  reconcile();
}
modeSelect.addEventListener('change',()=>selectMode(modeSelect.value));
studio.querySelector('#studio-prev').addEventListener('click',()=>step(-1));
studio.querySelector('#studio-next').addEventListener('click',()=>step(1));
slider.value=String(Math.round(activeStrength()*100));
output.value=slider.value+'%';
slider.addEventListener('input',()=>{if(id==='dual-space')return;strength=Number(slider.value)/100;state.strength=strength;output.value=slider.value+'%';const url=new URL(location.href);if(url.searchParams.has('intensity')){url.searchParams.set('intensity',slider.value);try{history.replaceState(null,'',url);}catch{}}persist();paint();});
depthSlider.value=String(Math.round(perspective*100));depthOutput.value=depthSlider.value+'%';
depthSlider.addEventListener('input',()=>{
  perspective=Number(depthSlider.value)/100;state.perspective=perspective;depthOutput.value=depthSlider.value+'%';
  const url=new URL(location.href);url.searchParams.set('perspective',depthSlider.value);
  try{history.replaceState(null,'',url);}catch{}
  persist();paint();
});
pause.addEventListener('click',()=>{paused=!paused;persist();syncMotion();});
collapse.addEventListener('click',()=>{
  const hide=!content.hidden;content.hidden=hide;
  studio.toggleAttribute('data-minimized',hide);
  collapse.textContent=hide?'Show controls':'Hide controls';
  collapse.setAttribute('aria-expanded',String(!hide));
});

window.addEventListener('pointermove',event=>{
  if(!pointer.matches||event.pointerType!=='mouse'||paused||reduced.matches)return;
  if(!target.active){state.p.x=event.clientX;state.p.y=event.clientY;}
  target.x=event.clientX;target.y=event.clientY;target.active=1;
},{passive:true});
document.addEventListener('pointerleave',()=>{target.active=0;},{passive:true});
window.addEventListener('blur',()=>{target.active=0;});
window.addEventListener('resize',resize,{passive:true});
window.addEventListener('scroll',()=>{
  if(travels(id)){scheduleStaticPaint();return;}
  state.s=reduced.matches||paused?0:scrollY;invalidateLayout();
},{passive:true});
new MutationObserver(invalidateLayout).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
const main=document.querySelector('#main');
if(main)new ResizeObserver(invalidateLayout).observe(main);
reduced.addEventListener('change',syncMotion);
document.addEventListener('visibilitychange',reconcile);
window.addEventListener('pagehide',()=>{if(frame)cancelAnimationFrame(frame);if(idleFrame)cancelAnimationFrame(idleFrame);frame=idleFrame=0;});
window.addEventListener('pageshow',reconcile);

if(context){resize();}
selectMode(id,false);
syncMotion();



