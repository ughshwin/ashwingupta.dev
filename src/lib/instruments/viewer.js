import {renderer,blueprints,curve,clamp,sin,cos,prop,pickSketch,locateHit} from './geometry.js';
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let render3D;
try{render3D=renderer()}catch(e){console.warn('3D unavailable',e)}

function move(ms,fn,done=()=>{}){
 if(reduce.matches||ms<1){fn(1);done();return ()=>{}}
 let start=performance.now(),id;
 function loop(t){const u=reduce.matches?1:clamp((t-start)/ms);fn(u);if(u<1)id=requestAnimationFrame(loop);else done()}
 id=requestAnimationFrame(loop);return ()=>cancelAnimationFrame(id)
}
export function initViewer(root){
 let i=Number(root.dataset.model),home=i===-1,groups=i< -1;
 const q=s=>root.querySelector(s),canvas=q('canvas'),vp=q('.viewport'),btn=q('.toggle'),input=q('input'),floor=q('.floor'),pins=Array.from(q('.pins').children),paths=q('.leaders')?.children,axes=q('.axes path'),line=q('.part-line');
 let reveal=0,marker,points=[],hovered=-1;
 function highlight(id){
  if(id===hovered)return;
  hovered=id;
  pins.forEach((pin,n)=>{
   pin.classList.toggle('targeted',n===id);
   line.children[n+1].classList.toggle('hovered',n===id);
  });
 }
 // Keep the SVG transparent to input. A drag that starts on a ring still
 // rotates the model, and a tap in its centre always picks that exact piece.
 function nearest(e,radius){
  let id=-1;
  points.forEach(([x,y],n)=>{
   const distance=Math.hypot(e.offsetX-x,e.offsetY-y);
   if(distance<=radius){id=n;radius=distance}
  });
  return id
 }
 // Start at the server-rendered mode, not an assumed exploded group.
 // The first canvas frame and the native disclosure state must agree.
 let expanded=btn.getAttribute('aria-expanded')==='true';
 let switching=false,x=expanded?1:0,yaw=.69,tilt=.448,selected=-1,aim=-1,k=0,frame=null,visible=false,turnOff=()=>{},halt=()=>{},endFocus=()=>{},startPointer;
 const count=Number(root.dataset.count)|| (home?4:3);
 if(i>=0){yaw=blueprints[i][1];tilt=blueprints[i][2]}
 if(!render3D&&i<0)q('.rotate').hidden=true;
 function showControls(){
  input.value=Math.round(x*100);
  input.setAttribute('aria-valuetext',Math.round(x*100)+'% separated, '+(expanded?'detail':'overview'))
 }
 // A fly-in or model swap may pass through every separation value. Only
 // deliberate actions and content selections change the reading mode.
 function present(open){
  expanded=open;
  root.dataset.expanded=String(open);
  btn.setAttribute('aria-expanded',String(open));
  const action=open?btn.dataset.collapse:btn.dataset.expand;
  btn.querySelector('span').textContent=action;
  btn.title=(open?'Assemble':'Disassemble')+' — '+action;
  if(home) q('.pins').hidden=!open;
 }
 function mode(open, amount=open?1:0, instant=false){
  present(open);
  if(!open)choose(-1);
  separate(amount,instant);
 }
 function interact(amount, slider=false){
  const open=amount>=.5,changed=open!==expanded;
  mode(open,amount,slider);
  if(changed)self.onMode?.(open,slider);
 }
 function draw(force=false){
  frame=null;if(!visible&&!force)return;
  const w=vp.clientWidth,h=vp.clientHeight;if(w<2||h<2)return;
  const d=Math.min(2.15,devicePixelRatio*1.45,1540/w);
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
  if(i>=0){
   const frame=prop(render3D,vp,canvas,i,x,selected,k,yaw,tilt,d,floor,line,reveal,marker);
   self.picking=frame.args;
   points=frame.points;
   return
  }
  const packed=groups?(i===-3?18:21):home?34:38;
  const gap=i===-2?42:i===-3?131:i===-4?47:home?109:121;
  const f=x;
  const height=home?544:Math.max(492,192+(count-1)*gap);
  // The assembled group has far less vertical extent than its exploded
  // arrangement. Give the compact phone object a little more of the slot,
  // but keep the fully separated fit and all desktop frames unchanged.
  const compactGroupFit=groups && matchMedia('(max-width:680px)').matches ? .28 : .07;
  const scale=Math.min(w/(home?525:460),h/height)*(1+(1-f)*(groups?compactGroupFit:.16));
  const shift=home?-14:0;
  const parts=Array.from({length:count},(_,j)=>{
   let u=clamp(f+.14*sin(Math.PI*f)*((count-1)/2-j)/Math.max(1,count-1));
   let z=((count-1)/2-j)*(packed+(gap-packed)*u);
   const pick=selected===j;
   const lift=k*(pick?0:Math.sign(selected-j))*f*(groups?12:9);
   const slide=k*(pick?groups?54:12:groups?-12:-4)*f;
   let twist=.072*sin(Math.PI*f)*(j-(count-1)/2);
   return [z+lift,twist,slide,clamp((j?1-u:0)*.71+(selected!==-1&&!pick?k*.6:0))]
  });
  if(home)parts.push([parts[0][0]+32*curve((f-.54)/.46),parts[0][1],parts[0][2],parts[0][3]]);
  const projection=(z)=>h/2-(z*cos(tilt)+shift)*scale;
  floor.style.top=projection(parts[count-1][0]-31)+'px';floor.style.width=(scale*448)+'px';
  const r=scale*(home?145:groups?115:109);
  axes.setAttribute('d',[-r,r].map(delta=>'M'+(w/2+delta)+' '+projection(parts[0][0])+' V'+projection(parts[count-1][0])).join(' '));
  axes.style.opacity=clamp(f*1.5-.36);
  let args=[canvas,i,yaw,tilt,scale*d,parts,shift];
  if(render3D)render3D(...args);else drawFallback(canvas,parts,scale*d,shift,i);
  self.picking=args;
  const spacing=Math.min(h*.256,Math.max(45,(gap-11)*scale*.8));
  // Read the entire label geometry before writing any label position or SVG path.
  const pinWidths=pins.map(pin=>pin.offsetWidth);
  pins.forEach((pin,j)=>{
   const sign=j%2===0?1:-1;
   const y=projection(parts[j][0]),anchor=(count-1)/2-j;
   const labelY=clamp(h/2-(shift*scale)-spacing*anchor*1.18,20,h-20);
   const tip=w*.5+sign*(home?133:115)*scale+parts[j][2]*scale;
   const end=sign===1?w-pinWidths[j]:pinWidths[j];
   const plus=sign*5,el=paths[j];
   pin.style.top=labelY+'px';pin.style[sign===1?'right':'left']='0px';
   el.firstElementChild.setAttribute('d','M'+tip+' '+y+' L'+(end-plus*2)+' '+labelY+' H'+end);
   const dot=el.lastElementChild;dot.setAttribute('cx',tip);dot.setAttribute('cy',y);
   pin.classList.toggle('on',selected===j&&k>.05);
  });
 }
 function request(){if(root.isConnected&&!frame&&visible)frame=requestAnimationFrame(()=>draw())}
 function separate(to,instant=false,cb,speed=1060){
  halt();switching=!!cb;const from=x;
  showControls();halt=move(instant?0:speed*Math.abs(to-from),u=>{x=from+(to-from)*curve(u);showControls();draw()},()=>{switching=false;cb?.()})
 }
 function choose(j){
  if(j===aim||j>=count)return;
  if(marker?.id!==j)marker=undefined;
  aim=j;endFocus();
  const from=reveal;
  if(i>=0)pins.forEach((p,id)=>{
   p.classList.toggle('on',id===j);
   p.setAttribute('aria-pressed',String(id===j));
  });
  if(j<0){let strength=k;endFocus=move(260,u=>{k=strength*(1-curve(u));reveal=from*(1-curve(u));if(u===1)selected=-1;draw()});return}
  // The rendered selection owns its displacement until it reaches zero.
  // Keep the latest intent (aim) separate from that outgoing layer so a
  // handoff, including a rapid reversal, always starts at the visible pose.
  function extend(){
   const start=k,shown=reveal;
   selected=j;
   endFocus=move(390*Math.max(1-start,1-shown),u=>{k=start+(1-start)*curve(u);reveal=shown+(1-shown)*curve(u);draw()});
  }
  if(selected!==j){
   const strength=k,duration=260*strength;
   if(!reduce.matches&&duration>=1){
    // Draw the neutral pose before scheduling the next extension; never
    // transfer nonzero displacement from one disc to another.
    endFocus=move(duration,u=>{k=strength*(1-curve(u));draw()},extend);
    return
   }
   k=0;
  }
  extend();
 }
 function turn(a){
  turnOff();let from=yaw;turnOff=move(680,u=>{yaw=from+curve(u)*a;draw()})
 }
 function setIndex(j,parts,animate=true){
  if(parts){
   root.dataset.parts=JSON.stringify(parts);
   pins.forEach((el,id)=>{
    el.textContent=parts[id].topic;
    el.title=parts[id].name;
   });
  }
  if(i===j){request();return}
  highlight(-1);
  i=j;root.dataset.model=i;turnOff();yaw=blueprints[i][1];tilt=blueprints[i][2];
  halt();switching=false;endFocus();selected=aim=-1;k=reveal=0;present(false);showControls();
  if(animate&&visible&&!reduce.matches){x=.9;separate(0)}
  else{x=0;showControls();request()}
 }
 const self={draw,choose,separate,mode,turn,setIndex,get expanded(){return expanded},get switching(){return switching},get index(){return i},get x(){return x},get selected(){return aim},pins};

 btn.onclick=()=>interact(expanded?0:1);
 input.oninput=()=>interact(Number(input.value)/100,true);
 q('.rotate').onclick=()=>turn(Math.PI/2);
 const point=e=>{let b=canvas.getBoundingClientRect();return [(e.clientX-b.x)/b.width,(e.clientY-b.y)/b.height]};
 function hit(scene,xy){
  if(!scene)return -1;
  if(!render3D)return i>=0?pickSketch(scene,xy):-1;
  return render3D(...scene.slice(0,7),xy,scene[8]);
 }
 canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  if(self.picking?.[1]!==i)draw(true);
  highlight(-1);
  // Preserve the geometry under the pointer even during a running transition.
  // Wait for release to hit-test so a drag never selects a part.
  startPointer={x:e.clientX,y:e.clientY,yaw,tilt,moved:false,scene:self.picking,xy:point(e),
   ring:nearest(e,7),nearby:nearest(e,e.pointerType==='touch'?17:12)};
  turnOff();canvas.setPointerCapture(e.pointerId)
 };
 canvas.onpointermove=e=>{
  if(!startPointer&&i>=0&&e.pointerType==='mouse')highlight(nearest(e,10));
  if(!startPointer||!e.isPrimary||(!render3D&&i<0))return;
  const dx=e.clientX-startPointer.x,dy=e.clientY-startPointer.y;
  if(!startPointer.moved&&Math.hypot(dx,dy)<5)return;
  startPointer.moved=true;yaw=startPointer.yaw+dx*.012;tilt=clamp(startPointer.tilt-dy*.003,.18,home?.57:1.14);request()
 };
 canvas.onpointerleave=()=>highlight(-1);
 canvas.onpointercancel=()=>startPointer=null;
 canvas.onpointerup=e=>{
  if(!startPointer||!e.isPrimary)return;
  if(!startPointer.moved){
   if(i>=0){
    const {scene,xy,ring,nearby}=startPointer;
    const surface=ring<0?hit(scene,xy):-1;
    const j=ring>=0?ring:surface>=0?surface:nearby;
    if(j>=0){
     if(surface>=0)marker=locateHit(scene,xy,j);
     pins[j].click();
     request();
    }
   }else if(!expanded)interact(1);
   else{
    const j=hit(startPointer.scene,startPointer.xy);
    if(j<0)interact(0);else if(pins.length)pins[home&&j===4?0:j]?.click();else self.select?.(j)
   }
  }
  startPointer=null
 };
 if(i>=0)for(const [j,pin] of pins.entries()){
  pin.onpointerenter=pin.onfocus=()=>highlight(j);
  pin.onpointerleave=pin.onblur=()=>highlight(-1);
 }
 if(home)for(let [j,pin] of pins.entries()){
  pin.onpointerenter=pin.onfocus=()=>choose(j);
  pin.onpointerleave=pin.onblur=()=>choose(-1)
 }
 const intersection=new IntersectionObserver(([v])=>{visible=v.isIntersecting;if(visible)request()},{rootMargin:'130px'});intersection.observe(vp);
 const resize=new ResizeObserver(request);resize.observe(vp);
 self.destroy=()=>{visible=false;intersection.disconnect();resize.disconnect();halt();turnOff();endFocus();if(frame)cancelAnimationFrame(frame);frame=null;};document.fonts.ready.then(request);
 present(expanded);
 showControls();
 // First visible frame is ready before the caller marks the viewer ready.
 const bounds=vp.getBoundingClientRect();
 if(bounds.height>0&&bounds.bottom>0&&bounds.top<innerHeight)draw(true);
 return self;
}
function drawFallback(canvas,parts,scale,shift,i){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 c.clearRect(0,0,w,h);c.save();c.translate(w/2,h/2-shift*scale);c.scale(scale,scale);
 for(let j=parts.length-1;j>=0;j--){
  if(j===4&&i===-1)continue;
  const [z,,x]=parts[j];
  for(let k=15;k>=0;k--){
   c.save();c.transform(.75,.35,-.75,.35,x,k-z*.9);
   c.fillStyle=j%3===0?k?'#858782':'#e5e5df':j%3===1?k?'#ad3e0c':'#fe5d11':k?'#111':'#3d423e';
   c.beginPath();c.roundRect(-106,-106,212,212,15);c.fill();
   if(!k){c.strokeStyle=j%3===0?'#585b57':'#faf8e5';c.lineWidth=1.5;for(let m=0;m<16;m++)c.strokeRect(-81+m*10,-77,3,154)}
   c.restore()
  }
 }c.restore()
}
