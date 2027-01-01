import {pinLocation} from './navigation.js';
// A static list of native anchors, enhanced with scroll tracking and scoped
// navigation for both full-page studies and the publication's scroll container.
export function connectStudyIndex(root,{signal,scroller=window,activate=()=>{},syncModel=()=>{},writeHash=true}={}){
  const nav=root.querySelector('[data-study-index]');
  if(!nav)return;
  const links=[...nav.querySelectorAll('[data-study-target]')];
  const items=links.map(link=>({link,id:link.dataset.studyTarget,target:document.getElementById(link.dataset.studyTarget)})).filter(item=>item.target&&root.contains(item.target));
  if(!items.length)return;
  const overview=items[0];
  const visible=item=>item.target.getClientRects().length&&getComputedStyle(item.target).visibility!=='hidden'&&!item.target.closest('[data-panel]:not(.active)');
  const isWindow=scroller===window;
  const basePath=location.pathname;
  const pin=item=>{if(writeHash&&location.pathname===basePath)pinLocation(basePath+(item===overview?'':'#'+item.id));};
  const readnav=(isWindow?document:scroller).querySelector('.readnav');
  let current,requested,expectedScroll,expectedHeight;
  const scrollTop=()=>isWindow?window.scrollY:scroller.scrollTop;
  const release=()=>{requested=null;};
  function mark(item){
    if(!item||current===item)return;
    current=item;
    for(const {link} of items){if(link===item.link)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');}
    // Keep the highlighted row visible without moving the document or focus.
    if(nav.scrollHeight>nav.clientHeight+1){
      const r=item.link.getBoundingClientRect(),n=nav.getBoundingClientRect();
      if(r.bottom>n.bottom)nav.scrollTop+=r.bottom-n.bottom;
      else if(r.top<n.top)nav.scrollTop-=n.top-r.top;
    }
  }
  function show(id,{history=true,focus=true}={}){
    const item=items.find(x=>x.id===id)||(!id?overview:null);
    if(!item)return false;
    activate(item.target);
    if(item!==overview&&!visible(item))return false;
    syncModel(item===overview?'':item.id);
    if(focus){item.target.tabIndex=-1;item.target.focus({preventScroll:true});}
    requested=item;
    align(item);
    mark(item);
    if(history)pin(item);
    return true;
  }
  function align(item){
    if(!item||!root.isConnected||(!isWindow&&!scroller.open)||!visible(item))return;
    const origin=isWindow?0:scroller.getBoundingClientRect().top;
    const offset=(readnav?.offsetHeight||70)+18;
    const destination=item===overview?0:Math.max(0,scrollTop()+item.target.getBoundingClientRect().top-origin-offset);
    scroller.scrollTo({top:destination,behavior:'instant'});
    expectedScroll=scrollTop();expectedHeight=isWindow?document.documentElement.scrollHeight:scroller.scrollHeight;
  }
  function track(){
    if(!root.isConnected||(!isWindow&&!scroller.open)||(isWindow&&location.pathname!==basePath))return;
    const height=isWindow?innerHeight:scroller.clientHeight;
    const origin=isWindow?0:scroller.getBoundingClientRect().top;
    const threshold=origin+Math.max((readnav?.offsetHeight||70)+34,height*.28);
    const offset=scrollTop();
    // A click can activate a lazy diagram tab. Keep its heading anchored
    // while the tab's layout settles, but relinquish the anchor on scroll.
    const scrollHeight=isWindow?document.documentElement.scrollHeight:scroller.scrollHeight;
    if(requested&&(Math.abs(offset-expectedScroll)<=64||scrollHeight!==expectedHeight)){
      if(requested!==overview&&requested.target.getBoundingClientRect().top>threshold)align(requested);
      mark(requested);return;
    }
    if(requested)release();
    const shown=items.filter(visible);
    // A top-layer diagram deliberately hides the reading surface. There is no
    // visible section to pin until it closes; retain the last valid location.
    if(!shown.length)return;
    const bottom=scrollHeight>height+2&&offset+height>=scrollHeight-3;
    const active=bottom?shown.at(-1):shown.findLast(item=>item.target.getBoundingClientRect().top<=threshold)||overview;
    mark(active);pin(active);
  }
  nav.addEventListener('click',event=>{
    const link=event.target.closest('[data-study-target]');
    if(!link||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
    event.preventDefault();event.stopPropagation();show(link.dataset.studyTarget);
  });
  const resize=new ResizeObserver(()=>{if(requested)align(requested);else track();});
  resize.observe(root);
  signal?.addEventListener('abort',()=>resize.disconnect(),{once:true});
  scroller.addEventListener('wheel',release,{passive:true,signal});
  document.addEventListener('pointerdown',event=>{if(!nav.contains(event.target))release();},{passive:true,signal});
  scroller.addEventListener('touchstart',release,{passive:true,signal});
  document.addEventListener('keydown',event=>{if(['PageUp','PageDown','Home','End','ArrowUp','ArrowDown',' '].includes(event.key)&&!event.target.closest('button,input,select,textarea'))release();},{signal});
  scroller.addEventListener('scroll',track,{passive:true,signal});
  window.addEventListener('resize',track,{passive:true,signal});
  mark(overview);
  return {show,track};
}
