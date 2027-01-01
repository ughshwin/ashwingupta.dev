import {corridorCamera,corridorParticles,renderCorridorGrid} from './geometry.js';
import {particleVisibility} from './reading-blur.js';
import {createParticlePainter} from './particle-paint.js';
import {createRasterBlur} from './raster-blur.js';

const themeKey=theme=>[theme.paper,theme.ink,theme.dark];
function frameBands(state,palette,regions){
  const whole=regions.find(r=>r.top===0&&r.bottom===state.h);
  return whole?[whole]:[{top:0,bottom:state.h,palette},...regions];
}
function cameraKey({w,h,s,p},bands){return JSON.stringify([w,h,s,p.dx,p.dy,p.active,p.active?p.x:0,p.active?p.y:0,bands.map(b=>[b.top,b.bottom,...themeKey(b.palette)])]);}
function clip(c,top,bottom,w,h){if(top>0||bottom<h){c.beginPath();c.rect(0,top,w,bottom-top);c.clip();}}
function paintGrid(c,state,bands){for(const band of bands){const {palette:theme,top,bottom}=band;c.save();clip(c,top,bottom,state.w,state.h);c.globalAlpha=1;c.fillStyle=theme.paper;c.fillRect(0,top,state.w,bottom-top);renderCorridorGrid(c,state,theme);c.restore();}}

/* The visible full-resolution grid and dust planes render together, and never
   wait for an optional software blur. Idle grids are still immutable. */
export function createFrameRenderer(grid,particles,makeCanvas){
  const context=grid.getContext('2d',{alpha:false}),particleContext=particles.getContext('2d');
  if(!context||!particleContext)throw new Error('Corridor canvas context unavailable');
  const paintParticles=createParticlePainter(makeCanvas);
  let gridKey='',particleKey='',sizeKey='';
  function draw({state,palette,regions,masks,dpr,paintClock,force=false,measure=false}){
    const {w,h}=state;
    const size=[Math.max(1,Math.round(w*dpr)),Math.max(1,Math.round(h*dpr)),dpr].join(':');
    if(size!==sizeKey){
      sizeKey=size;gridKey=particleKey='';
      const width=Math.max(1,Math.round(w*dpr)),height=Math.max(1,Math.round(h*dpr));
      for(const surface of [grid,particles]){if(surface.width!==width)surface.width=width;if(surface.height!==height)surface.height=height;}
      context.setTransform(dpr,0,0,dpr,0,0);particleContext.setTransform(dpr,0,0,dpr,0,0);
    }
    const bands=frameBands(state,palette,regions),geometryKey=cameraKey(state,bands);
    const paintKey=geometryKey+':'+paintClock+':'+JSON.stringify(masks);
    const drawGrid=force||geometryKey!==gridKey,drawDust=force||paintKey!==particleKey;
    const started=measure?performance.now():0;
    if(drawGrid){gridKey=geometryKey;paintGrid(context,state,bands);}
    const gridTime=measure?performance.now():0;
    if(drawDust){
      particleKey=paintKey;
      const projected=corridorParticles(corridorCamera(state),state);
      const visibility=(x,y,theme)=>particleVisibility(masks,x,y,theme);
      for(const {palette:theme,top,bottom} of bands){particleContext.save();clip(particleContext,top,bottom,w,h);particleContext.clearRect(0,top,w,bottom-top);paintParticles(particleContext,projected,theme,visibility);particleContext.restore();}
    }
    return {grid:drawGrid,particles:drawDust,...(measure?{drawTimes:{grid:gridTime-started,composite:0,particles:performance.now()-gridTime}}:{})};
  }
  return {draw};
}

/** Only created after persistent native backdrop contention. The blur worker
 * owns the defocused layer and an independent, half-CSS-pixel source. Its
 * slower work cannot block the sharp grid or particles on the other worker. */
export function createBlurRenderer(surface,makeCanvas){
  const raw=makeCanvas(),context=raw.getContext('2d',{alpha:false});
  if(!context)throw new Error('Corridor blur source unavailable');
  const composite=createRasterBlur(makeCanvas,surface);
  let sizeKey='',geometryKey='',compositeKey='';
  return function draw({state,palette,regions,blurZones,force=false}){
    const {w,h}=state,size=`${w}:${h}`;
    if(size!==sizeKey){sizeKey=size;geometryKey=compositeKey='';raw.width=Math.max(1,Math.ceil(w/2));raw.height=Math.max(1,Math.ceil(h/2));context.setTransform(raw.width/w,0,0,raw.height/h,0,0);}
    const bands=frameBands(state,palette,regions),key=cameraKey(state,bands),nextComposite=key+':'+JSON.stringify(blurZones);
    const drawGrid=force||key!==geometryKey,drawComposite=force||nextComposite!==compositeKey;
    if(drawGrid){geometryKey=key;paintGrid(context,state,bands);}
    if(drawComposite){compositeKey=nextComposite;composite(raw,blurZones,w,h,drawGrid);}
    return drawComposite;
  };
}
