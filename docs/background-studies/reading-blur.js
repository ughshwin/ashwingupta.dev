// Each feathered filter samples only the canvas below the page. The element
// pool is reused and styles change only when reading regions move.
let layer;
const pool=[];
function getLayer(canvas){
  if(!layer){layer=document.createElement('div');layer.id='background-study-blur';layer.setAttribute('aria-hidden','true');canvas.after(layer);}
  return layer;
}
export function softenWithBlur(canvas,state,zones){
  const root=getLayer(canvas),{w,h,mobile}=state;
  let used=0;
  for(const zone of zones){
    const feather=zone.model?36:zone.compact?18:mobile?24:32;
    const left=Math.max(0,zone.left-feather),top=Math.max(0,zone.clipTop,zone.top-feather);
    const right=Math.min(w,zone.right+feather),bottom=Math.min(h,zone.clipBottom,zone.bottom+feather);
    if(right-left<2||bottom-top<2)continue;
    const i=used++;
    if(!pool[i]){pool[i]=document.createElement('div');pool[i].className='background-blur-zone';root.append(pool[i]);}
    const el=pool[i],fx=Math.min(feather,(right-left)/2),fy=Math.min(feather,(bottom-top)/2);
    const blend=zone.model?.53:zone.compact?.88:mobile?.96:.91;
    const style=`left:${left}px;top:${top}px;width:${right-left}px;height:${bottom-top}px;--feather-x:${fx}px;--feather-y:${fy}px;--blur-radius:${mobile?2.25:1.55}px;opacity:${blend}`;
    if(el.__blurStyle!==style){el.style.cssText=style;el.__blurStyle=style;}if(el.hidden)el.hidden=false;
  }
  for(let i=used;i<pool.length;i++)if(!pool[i].hidden)pool[i].hidden=true;
}
