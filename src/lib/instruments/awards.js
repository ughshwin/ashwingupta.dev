// The first list is the actual content. The inert repeat exists only to
// continue the loop; native scrolling remains usable without enhancement.
export function connectAwards(root,signal){
  const viewport=root.querySelector('.awards-scroll');
  const list=viewport.querySelector('.achievements-list');
  const repeat=viewport.querySelector('[data-awards-repeat]');
  const button=root.querySelector('[data-awards-motion]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=false,hovered=false,focused=false,visible=false,frame=0,last=0,position=0,cycle=0,viewportWidth=0;
  const running=()=>!reduced.matches&&!paused&&!hovered&&!focused&&visible&&!document.hidden&&cycle>viewportWidth;
  function tick(time){
    frame=0;
    if(!running()){last=0;return;}
    if(last)position=(position+Math.min(64,time-last)*cycle/45000)%cycle;
    last=time;
    viewport.scrollLeft=position;
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    button.hidden=reduced.matches;
    button.textContent=paused?'Play':'Pause';
    button.setAttribute('aria-label',paused?'Play awards':'Pause awards');
    repeat.hidden=reduced.matches;
    if(!running()){
      if(frame)cancelAnimationFrame(frame);
      frame=last=0;
    }else if(!frame){
      position=viewport.scrollLeft%cycle;
      last=0;frame=requestAnimationFrame(tick);
    }
  }
  function stop(){paused=true;sync();}
  button.addEventListener('click',()=>{paused=!paused;sync();});
  viewport.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hovered=true;sync();}});
  viewport.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hovered=false;sync();}});
  viewport.addEventListener('focusin',()=>{focused=true;sync();});
  viewport.addEventListener('focusout',()=>{focused=false;sync();});
  viewport.addEventListener('pointerdown',stop,{passive:true});
  viewport.addEventListener('wheel',e=>{if(e.deltaX||e.shiftKey)stop();},{passive:true});
  viewport.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End','PageUp','PageDown'].includes(e.key))stop();});
  reduced.addEventListener('change',sync,{signal});
  document.addEventListener('visibilitychange',sync,{signal});
  const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});intersection.observe(viewport);
  const resize=new ResizeObserver(()=>{cycle=list.getBoundingClientRect().width;viewportWidth=viewport.clientWidth;sync();});resize.observe(list);resize.observe(viewport);
  signal.addEventListener('abort',()=>{intersection.disconnect();resize.disconnect();visible=false;if(frame)cancelAnimationFrame(frame);frame=last=0;},{once:true});
  cycle=list.getBoundingClientRect().width;viewportWidth=viewport.clientWidth;sync();
}
