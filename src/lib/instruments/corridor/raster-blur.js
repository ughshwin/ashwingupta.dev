/** Software-only compositor for the same feathered blur treatment. The sharp
 * grid stays at its original backing resolution. A separate low-resolution
 * rendering supplies the defocused overlay, avoiding any display readback.
 * Blur once per radius and reuse the filtered image for every reading zone. */
const steps=8;
const pixel=n=>Math.round(n*1000)/1000;
const ease=t=>t*t*t*(t*(t*6-15)+10);
function mask(c,horizontal,outerStart,innerStart,innerEnd,outerEnd,origin,scale){
  const a=outerStart*scale-origin,b=outerEnd*scale-origin;
  const gradient=horizontal?c.createLinearGradient(a,0,b,0):c.createLinearGradient(0,a,0,b);
  const span=Math.max(.000001,outerEnd-outerStart);
  const add=(start,end,inward)=>{for(let i=0;i<=steps;i++){
    const t=i/steps,alpha=pixel(ease(inward?t:1-t));
    const pos=Math.max(0,Math.min(1,(pixel(start+(end-start)*t)-outerStart)/span));
    gradient.addColorStop(pos,`rgba(0,0,0,${alpha})`);
  }};
  add(outerStart,innerStart,true);add(innerEnd,outerEnd,false);return gradient;
}
export function createRasterBlur(makeCanvas,overlay){
  const scratch=makeCanvas(),context=scratch.getContext('2d');
  const overlayContext=overlay.getContext('2d');
  const filtered=new Map();let version=0;
  function blurred(source,radius,scale){
    let item=filtered.get(radius);
    if(!item){const canvas=makeCanvas();item={canvas,c:canvas.getContext('2d'),version:-1};filtered.set(radius,item);}
    if(item.version!==version){
      const {canvas,c}=item;
      if(canvas.width!==source.width)canvas.width=source.width;
      if(canvas.height!==source.height)canvas.height=source.height;
      c.clearRect(0,0,canvas.width,canvas.height);
      c.filter=`blur(${radius*scale}px)`;c.drawImage(source,0,0);c.filter='none';
      item.version=version;
    }
    return item.canvas;
  }
  return function composite(source,zones,w,h,sourceChanged){
    if(sourceChanged)version++;
    const kx=source.width/w,ky=source.height/h;
    if(overlay.width!==source.width)overlay.width=source.width;
    if(overlay.height!==source.height)overlay.height=source.height;
    overlayContext.clearRect(0,0,overlay.width,overlay.height);
    for(const z of zones){
      const left=Math.max(0,Math.floor(z.left)),top=Math.max(0,Math.floor(z.top));
      const right=Math.min(w,Math.ceil(z.right)),bottom=Math.min(h,Math.ceil(z.bottom));
      if(right<=left||bottom<=top)continue;
      const sw=(right-left)*kx,sh=(bottom-top)*ky,tw=Math.max(1,Math.ceil(sw)),th=Math.max(1,Math.ceil(sh));
      if(scratch.width<tw)scratch.width=Math.min(source.width,Math.ceil(tw/64)*64);
      if(scratch.height<th)scratch.height=Math.min(source.height,Math.ceil(th/64)*64);
      const sx=tw/(right-left),sy=th/(bottom-top);
      const c=context;
      c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;c.filter='none';c.clearRect(0,0,tw,th);
      c.drawImage(blurred(source,z.radius,Math.sqrt(kx*ky)),left*kx,top*ky,sw,sh,0,0,tw,th);
      c.globalCompositeOperation='destination-in';
      c.fillStyle=mask(c,true,z.x0,z.innerLeft,z.innerRight,z.x1,left*sx,sx);c.fillRect(0,0,tw,th);
      c.fillStyle=mask(c,false,z.y0,z.innerTop,z.innerBottom,z.y1,top*sy,sy);c.fillRect(0,0,tw,th);c.restore();
      overlayContext.globalAlpha=z.blend;
      overlayContext.drawImage(scratch,0,0,tw,th,left*kx,top*ky,sw,sh);
    }
    // The independent display plane is scaled by the browser compositor.
    // No full-resolution drawing or readback is needed for this overlay.
  };
}
