import { followScroll } from './geometry.js';
import { createReadingBlur } from './reading-blur.js';

// The renderer is intentionally separate from models and all foreground code.
// One camera and animation loop own both fixed canvases; the grid can be
// softened for reading without blurring particles or foreground content.
const canvas=document.getElementById('corridor-canvas');
const layer=document.getElementById('corridor-blur');
const particleCanvas=document.getElementById('corridor-particles');
if(canvas&&layer&&particleCanvas)connect(canvas,layer,particleCanvas);

function connect(canvas,layer,particleCanvas){
  // In browsers which cannot soften the background, retain the readable
  // theme surface rather than introducing an opaque mask or busy unblurred text.
  if(!CSS.supports('backdrop-filter','blur(1px)')&&!CSS.supports('-webkit-backdrop-filter','blur(1px)'))return;
  if(!CSS.supports('mask-composite','intersect'))return;

  let motion;
  let motionBinding;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let reducedState=reduced.matches;
  const pointer=matchMedia('(hover: hover) and (pointer: fine)');
  const key='portfolio-background-paused';
  let paused=false;
  try{paused=localStorage.getItem(key)==='true';}catch{}
  const active=()=>!reduced.matches&&!paused;
  const state={w:1,h:1,t:0,s:active()?scrollY:0,p:{x:-1000,y:-1000,dx:0,dy:0,active:0},mobile:false};
  const target={x:-1000,y:-1000,active:0};
  const {update:setBlur,clearNative,masks,zones:blurZones}=createReadingBlur(layer);
  let main;
  let frame=0,last=0,dirty=true,zoneScroll=NaN,ready=false,failed=false;
  let dpr=1,worker,renderer,rasterSurface,backendReady=false,inFlight=0,sequence=0,renderNeeded=true;
  let useRaster=false,rasterPresented=false,blurWorker,blurReady=false,blurInFlight=false,blurFailed=false,blurKey='',blurSequence=0;
  let lastFrameTime=0,lastScrollFrame=0,scheduledAt=0,misses=0,readyAt=0;
  let previousOrigin=NaN;
  // Backpressure: at most one rendering + one pending animation frame, and
  // one independent blur job. A slow blur can never block the sharp planes.
  // Geometry and particle density stay unchanged at every device tier.
  function setReady(){
    if(ready)return;
    canvas.hidden=particleCanvas.hidden=layer.hidden=false;
    document.body.dataset.corridorReady='';ready=true;readyAt=performance.now();misses=0;lastFrameTime=0;syncControl();
  }
  function replaceTransferred(surface){const replacement=surface.cloneNode(false);surface.replaceWith(replacement);return replacement;}
  function stopRaster(){
    blurWorker?.terminate();blurWorker=undefined;rasterSurface?.remove();rasterSurface=undefined;
    blurReady=blurInFlight=useRaster=rasterPresented=false;blurKey='';zoneScroll=NaN;
  }
  function startRaster(){
    if(useRaster||blurFailed||!worker)return;
    useRaster=true;renderNeeded=true;
    const reject=()=>{stopRaster();blurFailed=true;document.body.dataset.corridorComposite='native';invalidate();};
    try{
      rasterSurface=document.createElement('canvas');rasterSurface.className='corridor-raster-surface';rasterSurface.setAttribute('aria-hidden','true');rasterSurface.hidden=true;
      rasterSurface.width=rasterSurface.height=1;layer.append(rasterSurface);
      const surface=rasterSurface.transferControlToOffscreen();
      blurWorker=new Worker(new URL('./blur-worker.js',import.meta.url),{type:'module'});
      blurWorker.addEventListener('message',({data})=>{
        if(data.type==='blur-initialized'){blurReady=true;renderNeeded=true;schedule();}
        else if(data.type==='blur-presented'){
          blurInFlight=false;
          if(!rasterPresented){rasterPresented=true;rasterSurface.hidden=false;clearNative();document.body.dataset.corridorComposite='raster';zoneScroll=NaN;}
          // A paused/reduced-motion camera may have changed while the blur
          // was busy. Reconcile once with the newest geometry and then stop.
          if(!active())renderNeeded=true;
          schedule();
        }else if(data.type==='blur-error')reject();
      });
      blurWorker.addEventListener('error',reject,{once:true});
      blurWorker.postMessage({type:'init-blur',surface},[surface]);
    }catch{reject();}
  }
  async function fallback(transferred=false){
    worker?.terminate();worker=undefined;stopRaster();backendReady=false;inFlight=0;layer.hidden=!ready;zoneScroll=NaN;
    if(transferred){canvas=replaceTransferred(canvas);particleCanvas=replaceTransferred(particleCanvas);}
    try{
      const {createFrameRenderer}=await import('./frame-renderer.js');
      renderer=createFrameRenderer(canvas,particleCanvas,()=>document.createElement('canvas'));
      document.body.dataset.corridorBackend='main';document.body.dataset.corridorComposite='native';backendReady=true;invalidate();
    }catch(error){fail(error);}
  }
  function startBackend(){
    if(typeof Worker!=='function'||typeof canvas.transferControlToOffscreen!=='function'||typeof OffscreenCanvas!=='function'){fallback();return;}
    // Both placeholders have the correct intrinsic size before transfer.
    const width=Math.max(1,Math.round(state.w*dpr)),height=Math.max(1,Math.round(state.h*dpr));
    for(const surface of [canvas,particleCanvas]){surface.width=width;surface.height=height;}
    let transferred=false;
    try{
      worker=new Worker(new URL('./render-worker.js',import.meta.url),{type:'module'});
      const grid=canvas.transferControlToOffscreen();transferred=true;
      const dust=particleCanvas.transferControlToOffscreen();
      worker.addEventListener('message',({data})=>{
        if(data.type==='initialized'){
          backendReady=true;document.body.dataset.corridorBackend='worker';document.body.dataset.corridorComposite='native';invalidate();
        }else if(data.type==='presented'){
          inFlight=Math.max(0,inFlight-1);
          setReady();if(renderNeeded||active())schedule();
        }else if(data.type==='error')fallback(true);
      });
      worker.addEventListener('error',()=>fallback(transferred),{once:true});
      worker.postMessage({type:'init',grid,particles:dust},[grid,dust]);
    }catch{fallback(transferred);}
  }

  let regions=[],readingZones=[],palette;

  function colors(el){
    const style=getComputedStyle(el);
    return {paper:style.getPropertyValue('--paper').trim(),ink:style.getPropertyValue('--ink').trim(),dark:el.classList.contains('inked')||document.documentElement.dataset.theme==='dark'};
  }

  function updateRegions(){
    dirty=false;zoneScroll=NaN;
    const origin=scrollY;
    palette=colors(document.documentElement);
    // A focused diagram is still part of the corridor: isolate its foreground
    // and use the same untinted, feathered reading treatment behind it.
    const focused=main?.querySelector('dialog[data-corridor-focus][open]');
    if(focused){
      regions=[];
      readingZones=[{live:focused,focused:true,clipTop:-Infinity,clipBottom:Infinity}];
      return;
    }
    regions=[...document.querySelectorAll('#main .chapter.inked,body > footer.inked')].map(el=>{
      const r=el.getBoundingClientRect();
      return {top:r.top+origin,bottom:r.bottom+origin,palette:colors(el)};
    }).filter(r=>r.bottom>r.top);
    const columns=[...document.querySelectorAll('#main :is(.bio,.catalog,.copy,.document,.study-intro,.essays,.pick,.about-recognition,.collection-top h2,.collection-top label,.categories,.section-head h2,.section-head h3,.section-head > p,.section-head > small,.viewer .tools,.viewer .part-prompt,.study-index,.part-detail,.viewer .viewport,.wb-header,.wb-controls,.wb-figure,.wb-figure figcaption,.wb-detail,.wb-support,.wb-evidence),#main[data-corridor-reading],.masthead > .shell,footer.inked > .shell,footer.inked > .credit')];
    // On phones the reader rearranges its header and model with
    // display:contents. Those wrappers have no physical rectangle; descend
    // until we reach their actual reading blocks instead of masking a 0x0 box.
    const readingSelector='.bio,.catalog,.copy,.document,.study-intro,.essays,.pick,.about-recognition,[data-corridor-reading]';
    function boxes(el,kind){
      if(getComputedStyle(el).display==='contents')return [...el.children].flatMap(child=>boxes(child,kind));
      const r=el.getBoundingClientRect();
      return r.width>0&&r.height>0?[{el,kind}]:[];
    }
    const candidates=columns.flatMap(el=>boxes(el,el.matches('.viewer .viewport,.wb-figure')?'model':el.matches(readingSelector)?'reading':'compact'));
    const unique=[...new Map(candidates.map(item=>[item.el,item])).values()];
    const enclosing=new Set(unique.filter(item=>item.kind!=='model').map(item=>item.el));
    const enclosed=el=>{for(let parent=el.parentElement;parent;parent=parent.parentElement)if(enclosing.has(parent))return true;return false;};
    readingZones=unique.filter(({el})=>!enclosed(el)).map(({el,kind})=>{
      const r=el.getBoundingClientRect();
      // Only clip at a genuine palette transition. Regular chapter edges
      // are not background boundaries and should not truncate a soft fade.
      const darkSection=el.closest('.chapter.inked,footer.inked');
      let clipTop=-Infinity,clipBottom=Infinity;
      if(darkSection){
        const section=darkSection.getBoundingClientRect();
        clipTop=section.top+origin;clipBottom=section.bottom+origin;
      }else{
        const center=(r.top+r.bottom)/2+origin;
        for(const region of regions){
          if(region.bottom<=center)clipTop=Math.max(clipTop,region.bottom);
          if(region.top>=center)clipBottom=Math.min(clipBottom,region.top);
        }
      }
      // Sticky panes have live viewport bounds. All other content is recorded
      // in document space only when layout changes, not on every camera tick.
      let live=null;
      for(let parent=el;parent&&parent!==document.body;parent=parent.parentElement){
        if(['sticky','fixed'].includes(getComputedStyle(parent).position)){live=el;break;}
      }
      const compact=kind==='compact';
      return {left:r.left-5,right:r.right+5,top:r.top-5+origin,bottom:r.bottom+5+origin,
        clipTop,clipBottom,
        compact,model:kind==='model',hero:!!el.closest('#hero'),live};
    });
  }

  function updateBlur(){
    const origin=scrollY;
    if(zoneScroll===origin)return;
    zoneScroll=origin;
    const visible=[];
    for(const zone of readingZones){
      const live=zone.live?.getBoundingClientRect();
      const r={...zone,left:live?live.left-5:zone.left,right:live?live.right+5:zone.right,
        top:live?live.top-5:zone.top-origin,bottom:live?live.bottom+5:zone.bottom-origin,
        clipTop:zone.clipTop-origin,clipBottom:zone.clipBottom-origin};
      // The compositor culls the full feather bounds, not just the text
      // rectangle, so entering/leaving the viewport cannot cut off a fade.
      visible.push(r);
    }
    setBlur(state,visible,!rasterPresented);
  }

  function submit(){
    if(inFlight>=2||!backendReady||failed)return;
    if(dirty)updateRegions();
    const origin=scrollY;
    const visible=regions.map(r=>({...r,top:Math.max(0,r.top-origin),bottom:Math.min(state.h,r.bottom-origin)})).filter(r=>r.bottom>r.top);
    updateBlur();
    const snapshot={state:{...state,p:{...state.p}},palette,regions:visible,masks:masks(),dpr,paintClock:state.t};
    renderNeeded=false;
    if(worker){inFlight++;worker.postMessage({type:'frame',sequence:++sequence,frame:snapshot});}
    else if(renderer){renderer.draw(snapshot);setReady();}
    if(blurReady&&!blurInFlight){
      const {w,h,s,p}=state,zones=blurZones();
      const next=JSON.stringify([w,h,s,p.dx,p.dy,p.active,p.active?p.x:0,p.active?p.y:0,palette,visible,zones]);
      if(next!==blurKey){blurKey=next;blurInFlight=true;blurWorker.postMessage({type:'blur-frame',sequence:++blurSequence,frame:{state:snapshot.state,palette,regions:visible,blurZones:zones}});}
    }
  }
  function resize(){
    state.w=window.innerWidth;state.h=window.innerHeight;state.mobile=state.w<=680;
    dpr=Math.min(devicePixelRatio||1,state.mobile?1.25:1.5);
    invalidate();
  }
  function invalidate(){dirty=true;renderNeeded=true;schedule();}
  function schedule(){if(backendReady&&!frame&&!failed&&!document.hidden){scheduledAt=performance.now();frame=requestAnimationFrame(tick);}}
  function stop(){if(frame)cancelAnimationFrame(frame);frame=0;last=0;lastFrameTime=lastScrollFrame=0;}
  function fail(error){
    failed=true;stop();worker?.terminate();stopRaster();canvas.hidden=layer.hidden=particleCanvas.hidden=true;
    delete document.body.dataset.corridorReady;if(motion)motion.hidden=true;
    console.warn('Optional corridor background unavailable',error);
  }
  // Select the alternate compositor only for sustained display contention.
  // Rendering cadence itself follows the display; worker acknowledgement
  // supplies natural backpressure instead of arbitrary millisecond ceilings.
  function observePacing(now,scrollChanged){
    // A reduced-motion loop stops between scroll events. Consecutive changing
    // origins within a gesture still have a presentation deadline; isolated
    // jumps separated by intentional idle time do not.
    const scrollGap=scrollChanged&&lastScrollFrame?now-lastScrollFrame:0;
    if(scrollChanged)lastScrollFrame=now;
    const gap=lastFrameTime?now-lastFrameTime:scrollGap>0&&scrollGap<240?scrollGap:Math.max(0,now-scheduledAt);
    if(ready&&now-readyAt>400&&!useRaster&&gap){
      if(gap>28&&gap<1500&&(active()||renderNeeded||scrollChanged)){
        misses++;
        if(misses>=3&&worker&&!useRaster&&!blurFailed){startRaster();misses=0;}
      }else if(gap<23){
        // A temporary startup or navigation hiccup must not permanently
        // downgrade a capable display's compositor.
        misses=Math.max(0,misses-1);
      }
    }
    lastFrameTime=now;
  }
  function tick(now){
    frame=0;
    if(failed||document.hidden||!backendReady)return;
    // A display preference may change between the pending frame and the
    // MediaQueryList event (notably during mobile compositor/visibility swaps).
    if(reduced.matches!==reducedState){syncMotion();return;}
    try{
      const origin=scrollY,scrollChanged=origin!==previousOrigin;
      observePacing(now,scrollChanged);
      previousOrigin=origin;
      const p=state.p;
      if(active()){
        const dt=last?Math.min((now-last)/1000,.08):0;
        if(dt>0)state.s=followScroll(state.s,origin,dt).position;
        state.t+=dt;
        const smooth=1-Math.exp(-dt*11);
        p.active+=(target.active-p.active)*smooth;
        if(Math.abs(p.active-target.active)<.0001)p.active=target.active;
        if(target.active){p.x+=(target.x-p.x)*smooth;p.y+=(target.y-p.y)*smooth;if(Math.abs(p.x-target.x)<.025)p.x=target.x;if(Math.abs(p.y-target.y)<.025)p.y=target.y;}
        const dx=p.active*(p.x/state.w-.5),dy=p.active*(p.y/state.h-.5);
        p.dx+=(dx-p.dx)*smooth;p.dy+=(dy-p.dy)*smooth;
        if(Math.abs(dx-p.dx)<.00001)p.dx=dx;if(Math.abs(dy-p.dy)<.00001)p.dy=dy;
        renderNeeded=true;
      }
      last=now;
      if(scrollChanged||dirty||useRaster!==rasterPresented)renderNeeded=true;
      // Animate dust, pointer response and parallax on every display tick.
      // The grid is still cached at rest. Bounded in-flight frames avoid
      // starvation at high refresh without forcing 30/60Hz or introducing
      // a sawtooth multi-frame sleep under load.
      if(renderNeeded&&inFlight<2)submit();
      if(active()||renderNeeded)schedule();else lastFrameTime=0;
    }catch(error){fail(error);}
  }

  function syncControl(){
    if(!motion)return;
    motion.hidden=!ready||reduced.matches;
    motion.textContent=paused?'Resume background':'Pause background';
  }
  function syncMotion(){
    reducedState=reduced.matches;stop();target.active=0;
    if(reduced.matches){
      state.s=state.t=0;state.p.active=state.p.dx=state.p.dy=0;
    }
    syncControl();invalidate();
  }
  function bindMotion(){
    motionBinding?.abort();motionBinding=new AbortController();
    motion=document.querySelector('[data-corridor-motion]');
    motion?.addEventListener('click',()=>{
      paused=!paused;try{localStorage.setItem(key,String(paused));}catch{}
      syncMotion();
    },{signal:motionBinding.signal});
    syncControl();
  }
  reduced.addEventListener('change',syncMotion);
  window.addEventListener('storage',event=>{
    if(event.key===key||event.key===null){try{paused=localStorage.getItem(key)==='true';}catch{}syncMotion();}
  });
  window.addEventListener('pointermove',event=>{
    if(!pointer.matches||event.pointerType!=='mouse'||!active())return;
    if(!target.active){state.p.x=event.clientX;state.p.y=event.clientY;}
    target.x=event.clientX;target.y=event.clientY;target.active=1;
  },{passive:true});
  const releasePointer=()=>{target.active=0;};
  document.addEventListener('pointerleave',releasePointer,{passive:true});
  window.addEventListener('blur',releasePointer);
  window.addEventListener('resize',resize,{passive:true});
  window.addEventListener('scroll',schedule,{passive:true});
  document.addEventListener('toggle',invalidate,true);
  new MutationObserver(invalidate).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  const observer=new ResizeObserver(invalidate);
  const contentObserver=new MutationObserver(invalidate);
  function bindPage(){
    observer.disconnect();contentObserver.disconnect();
    main=document.querySelector('#main');
    if(main){observer.observe(main);contentObserver.observe(main,{subtree:true,attributes:true,attributeFilter:['hidden','open']});}
    const footer=document.querySelector('body > footer');if(footer)observer.observe(footer);
    readingZones=[];regions=[];bindMotion();document.fonts.ready.then(invalidate);dirty=true;zoneScroll=NaN;renderNeeded=true;
  }
  // Astro retains the two canvas elements and the pooled blur layer. Carry the
  // compositor-ready flag to the new body before its first paint; once swapped,
  // only measure and repaint for the new foreground. Camera, particles, cache,
  // animation clock and the existing loop are not recreated.
  document.addEventListener('astro:before-swap',event=>{
    if(ready&&!failed&&event.newDocument.getElementById('corridor-canvas')){
      event.newDocument.body.dataset.corridorReady='';
      event.newDocument.body.dataset.corridorBackend=worker?'worker':'main';
      event.newDocument.body.dataset.corridorComposite=rasterPresented?'raster':'native';
    }
  });
  document.addEventListener('astro:after-swap',()=>{
    if(!canvas.isConnected||failed)return;
    bindPage();
    invalidate();
  });
  bindPage();
  document.addEventListener('visibilitychange',()=>{stop();if(!document.hidden){if(reduced.matches!==reducedState)syncMotion();else invalidate();}});
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',()=>{if(!document.hidden)resize();});
  resize();startBackend();
}

