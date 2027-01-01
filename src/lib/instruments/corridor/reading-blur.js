// The mask covers only the background. All foreground text remains untouched.
// Each axis samples a smootherstep curve, including the part of the fade that
// extends off screen. Clipping must not compress that fade against the viewport.
const steps=8;
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const ease=t=>t*t*t*(t*(t*6-15)+10);
const pixel=n=>Math.round(n*1000)/1000;
export function featherAxis(direction,outerStart,innerStart,innerEnd,outerEnd,visibleStart){
  const stops=[];
  function ramp(start,end,inward){
    for(let i=0;i<=steps;i++){
      const t=i/steps,alpha=ease(inward?t:1-t);
      stops.push(`rgba(0,0,0,${pixel(alpha)}) ${pixel(start+(end-start)*t-visibleStart)}px`);
    }
  }
  ramp(outerStart,innerStart,true);
  ramp(innerEnd,outerEnd,false);
  return `linear-gradient(${direction},${stops.join(',')})`;
}

// Viewport-clipped, feathered compositor filters sample only the grid below
// the foreground. Keep the same pooled layers and avoid a tinted surface.
export function createReadingBlur(root){
  const pool=[];
  let particleMasks=[],blurZones=[];
  function update(state,zones,native=true){
    const {w,h,mobile}=state;
    let used=0;
    particleMasks=[];blurZones=[];
    for(const zone of zones){
      // A long, low-slope transition is essential: a 32px linear feather
      // reads as a rectangular panel when the corridor grid is dense.
      const feather=zone.model?clamp(w*.04,48,82):zone.compact?clamp(w*.055,48,112):clamp(w*.075,64,154);
      const x0=zone.left-feather,x1=zone.right+feather;
      const y0=Math.max(zone.clipTop,zone.top-feather),y1=Math.min(zone.clipBottom,zone.bottom+feather);
      const left=Math.max(0,x0),top=Math.max(0,y0);
      const right=Math.min(w,x1),bottom=Math.min(h,y1);
      if(right-left<2||bottom-top<2)continue;
      const startY=clamp(zone.top,y0,y1),endY=clamp(zone.bottom,y0,y1);
      const blend=zone.model?.53:zone.hero?(zone.compact?.88:mobile?.96:.91):zone.compact?.96:.99;
      // Grid blur and particle attenuation share the same feather and clip.
      // Reduce particle contrast under content, but never diffuse its edges.
      // Crisp, darker light-theme cores need stronger attenuation beneath
      // reading columns to meet text contrast thresholds. Preserve the dark
      // theme and all open-corridor particles; neither layer is defocused.
      particleMasks.push({left,top,right,bottom,x0,x1,y0,y1,innerLeft:zone.left,innerRight:zone.right,innerTop:startY,innerBottom:endY,strength:blend*(mobile?.78:.40),lightStrength:blend*(mobile?.97:.92)});
      // Preserve the proven reading strength underneath the text and the
      // existing lighter hero/model treatment. Only the falloff changes.
      const radius=zone.hero||zone.model?(mobile?2.25:1.55):3.1;
      blurZones.push({left,top,right,bottom,x0,x1,y0,y1,innerLeft:zone.left,innerRight:zone.right,innerTop:startY,innerBottom:endY,blend,radius});
      if(!native)continue;
      const horizontal=featherAxis('90deg',x0,zone.left,zone.right,x1,left);
      const vertical=featherAxis('180deg',y0,startY,endY,y1,top);
      const i=used++;
      if(!pool[i]){const el=document.createElement('div');el.className='corridor-blur-zone';root.append(el);pool[i]={el,style:''};}
      const item=pool[i],{el}=item;
      const style=`left:${left}px;top:${top}px;width:${right-left}px;height:${bottom-top}px;--feather-radius:${feather}px;--reading-mask-x:${horizontal};--reading-mask-y:${vertical};--blur-radius:${radius}px;opacity:${blend}`;
      if(item.style!==style){el.style.cssText=style;item.style=style;}
      const kind=zone.focused?'focused':zone.model?'model':zone.compact?'compact':'reading';
      if(el.dataset.kind!==kind)el.dataset.kind=kind;
      if(el.hidden)el.hidden=false;
    }
    for(let i=used;i<pool.length;i++)pool[i].el.hidden=true;
  }
  return {update,clearNative:()=>{for(const item of pool)item.el.remove();pool.length=0;},masks:()=>particleMasks,zones:()=>blurZones,particleVisibility:(x,y,palette)=>particleVisibility(particleMasks,x,y,palette)};
}

// Shared by the same-thread fallback and off-main-thread renderer. This is the
// exact original smootherstep attenuation; no approximate visual mask.
const axis=(x,outerStart,innerStart,innerEnd,outerEnd)=>x<innerStart?ease(clamp((x-outerStart)/Math.max(1e-6,innerStart-outerStart),0,1)):x>innerEnd?ease(clamp((outerEnd-x)/Math.max(1e-6,outerEnd-innerEnd),0,1)):1;
export function particleVisibility(masks,x,y,palette){
  let attenuation=0;
  for(const m of masks){
    if(x<m.left||x>m.right||y<m.top||y>m.bottom)continue;
    const coverage=axis(x,m.x0,m.innerLeft,m.innerRight,m.x1)*axis(y,m.y0,m.innerTop,m.innerBottom,m.y1);
    attenuation=Math.max(attenuation,coverage*(palette.dark?m.strength:m.lightStrength));
  }
  return 1-attenuation;
}
