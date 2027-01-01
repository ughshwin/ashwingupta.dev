// Observe the actual rendered layer positions, not just disclosure state.
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const origin = 'https://portfolio.test', dist = path.resolve('dist');
const groups = ['experience','stack','writing'];
const errors = [];

async function open(width, reducedMotion = 'no-preference', fallback = false, throttle = 1) {
  const page = await browser.newPage({ viewport: {width,height:900}, hasTouch: width===390,
    colorScheme: width===390?'light':'dark', reducedMotion });
  page.setDefaultTimeout(12000);
  page.on('pageerror', error=>errors.push(error.message));
  if(throttle>1){
    const client=await page.context().newCDPSession(page);
    await client.send('Emulation.setCPUThrottlingRate',{rate:throttle});
  }
  await page.addInitScript(({groups,fallback})=>{
    const frames = window.layerFrames = Object.fromEntries(groups.map(id=>[id,[]]));
    const model = canvas => canvas.closest('.viewer');
    function record(root,slides) {
      const history = frames[root?.id.replace(/-view$/,'')];
      if(!history)return;
      history.push({slides, separation:Number(root.querySelector('input').value), time:performance.now()});
      if(history.length>500)history.shift();
    }
    if(fallback){
      const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:original.call(this,type,...args)};
    }
    let places;
    const uniform = WebGL2RenderingContext.prototype.uniform4fv;
    WebGL2RenderingContext.prototype.uniform4fv = function(location,values,...args) {
      places=Array.from(values);
      return uniform.call(this,location,values,...args);
    };
    const ctx=CanvasRenderingContext2D.prototype, drawImage=ctx.drawImage, clearRect=ctx.clearRect, transform=ctx.transform;
    ctx.drawImage=function(...args){
      const root=model(this.canvas);
      if(root && places?.length===Number(root.dataset.count)*4)
        record(root,places.filter((_,i)=>i%4===2));
      return drawImage.apply(this,args);
    };
    // The CPU fallback draws each layer back-to-front in sixteen planes.
    // Its canvas transforms expose exactly the same horizontal displacement.
    const fallbackFrames=new WeakMap();
    ctx.clearRect=function(...args){
      const root=model(this.canvas);
      if(root && frames[root.id.replace(/-view$/,'')])fallbackFrames.set(this,{root,slides:[],steps:0});
      return clearRect.apply(this,args);
    };
    ctx.transform=function(a,b,c,d,x,y){
      const state=fallbackFrames.get(this);
      if(state && a===.75 && b===.35 && c===-.75 && d===.35){
        if(state.steps++%16===0)state.slides.unshift(x);
        if(state.steps===Number(state.root.dataset.count)*16)record(state.root,state.slides);
      }
      return transform.call(this,a,b,c,d,x,y);
    };
  },{groups,fallback});
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin)return route.abort();
    let file=path.resolve(dist,'.'+decodeURIComponent(url.pathname));
    if(file!==dist&&!file.startsWith(dist+path.sep))return route.abort();
    if(existsSync(file)&&statSync(file).isDirectory())file=path.join(file,'index.html');
    return existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404,body:'Missing'});
  });
  await page.goto(origin);
  await page.waitForSelector('#writing-view.ready');
  return page;
}

const activate = (page,group,index) => page.evaluate(({group,index})=>{
  if(group==='writing'){
    const links=document.querySelectorAll('#writing .essay');
    // Moving between essay previews must finish returning the previous card.
    links.forEach(link=>link.dispatchEvent(new PointerEvent('pointerleave')));
    if(index>=0)links[index].dispatchEvent(new PointerEvent('pointerenter'));
  }else{
    const rows=document.querySelectorAll(`details[name="${group}"]`);
    if(index>=0)rows[index].querySelector('summary').click();
    else for(const row of rows)if(row.open)row.querySelector('summary').click();
  }
},{group,index});

const settled = (page,group,index) => page.waitForFunction(({group,index})=>{
  const last=window.layerFrames[group].at(-1);
  return last?.separation===100 && (index<0?last.slides.every(x=>Math.abs(x)<.001):last.slides[index]>53.99);
},{group,index});

async function prepare(page,group){
  const view=page.locator('#'+group+'-view');
  await view.scrollIntoViewIfNeeded();
  await page.waitForFunction(group=>window.layerFrames[group].length>0,group);
  if(group==='writing')await view.locator('.toggle').evaluate(button=>button.click());
  await activate(page,group,0);
  await settled(page,group,0);
}

async function handoff(page,group,instant=false){
  await prepare(page,group);
  await page.evaluate(group=>{window.layerFrames[group]=[window.layerFrames[group].at(-1)]},group);
  await activate(page,group,1);
  await settled(page,group,1);
  const frames=await page.evaluate(group=>window.layerFrames[group],group);
  const firstNew=frames.findIndex(frame=>frame.slides[1]>.05);
  assert.ok(firstNew>0,group+' selects the next layer');
  if(!instant){
    const returning=frames.slice(1,firstNew).filter(frame=>frame.slides[0]>0.1&&frame.slides[0]<53);
    const extending=frames.slice(firstNew).filter(frame=>frame.slides[1]>0.1&&frame.slides[1]<53);
    assert.ok(returning.length>=2,group+' returns the old layer across intermediate frames before extending the new one');
    assert.ok(extending.length>=2,group+' extends the new layer across intermediate frames');
    assert.ok(frames.slice(1,firstNew).some(frame=>frame.slides.every(x=>Math.abs(x)<.001)),group+' renders a neutral pose at the handoff');
    for(const frame of frames)assert.ok(!(frame.slides[0]>.05&&frame.slides[1]>.05),group+' never extends two layers simultaneously');
    for(let i=1;i<returning.length;i++)assert.ok(returning[i].slides[0]<=returning[i-1].slides[0]+.001,group+' returns monotonically');
    for(let i=1;i<extending.length;i++)assert.ok(extending[i].slides[1]>=extending[i-1].slides[1]-.001,group+' extends monotonically');
    console.log(`${group}: ${returning.length} return frames, ${extending.length} extension frames, ${Math.round(frames.at(-1).time-frames[0].time)}ms`);
  }else{
    assert.ok(frames.every(frame=>frame.slides.every(x=>[0,-12,54].includes(x))),group+' reduced motion has no intermediate poses');
  }
  assert.ok(frames.at(-1).slides.every((x,i)=>i===1?x>53.99:x<0),group+' settles on the latest selection');
  if(group!=='writing')assert.deepEqual(await page.locator(`details[name="${group}"]`).evaluateAll(rows=>rows.map(r=>r.open)),Array.from({length:frames[0].slides.length},(_,i)=>i===1));
}

const resetTrace=(page,group)=>page.evaluate(group=>{window.layerFrames[group]=[window.layerFrames[group].at(-1)]},group);
const trace=(page,group)=>page.evaluate(group=>window.layerFrames[group],group);
const partial=(page,group,index)=>page.waitForFunction(({group,index})=>{
  const x=window.layerFrames[group].at(-1)?.slides[index];
  return x>6&&x<46;
},{group,index});

async function interruptions(page,group){
  // A third selection supersedes the pending second selection without
  // ever pulling out that now-obsolete layer.
  await resetTrace(page,group);
  await activate(page,group,2);
  await partial(page,group,1);
  await activate(page,group,0);
  await settled(page,group,0);
  assert.ok((await trace(page,group)).every(f=>f.slides[2]<=0),group+' skips a superseded selection');

  // Selecting the returning layer itself reverses from its current pose.
  await resetTrace(page,group);
  await activate(page,group,1);
  await partial(page,group,0);
  await activate(page,group,0);
  await settled(page,group,0);
  assert.ok((await trace(page,group)).every(f=>f.slides[1]<=0),group+' reverses without pulling out the other layer');

  // Interrupt while the incoming layer is already moving out; it must
  // return in turn, rather than transferring displacement to its successor.
  await resetTrace(page,group);
  await activate(page,group,1);
  await partial(page,group,1);
  await activate(page,group,2);
  await settled(page,group,2);
  const frames=await trace(page,group);
  assert.ok(frames.every(f=>f.slides.filter(x=>x>.05).length<=1),group+' only one displaced layer during interrupted extension');
  assert.ok(frames.some(f=>f.slides[1]>.05),group+' interrupted a visible extension');

  // Closing mid-handoff must cancel both phases, not resume a stale target.
  await activate(page,group,0);
  await partial(page,group,2);
  await page.locator('#'+group+'-view .toggle').evaluate(button=>button.click());
  await page.waitForFunction(group=>{
    const last=window.layerFrames[group].at(-1);
    return last?.separation===0&&last.slides.every(x=>Math.abs(x)<.001);
  },group);
  const view=page.locator('#'+group+'-view');
  assert.equal(await view.getAttribute('data-expanded'),'false');
  if(group==='writing')assert.equal(await page.locator('#writing .essay p:visible').count(),0);
  else assert.equal(await page.locator(`details[name="${group}"][open]`).count(),0);
  console.log(`${group}: supersession, reversal, interrupted extension and collapse passed`);
}

try{
  for(const [width,reducedMotion,fallback,throttle] of [[1280,'no-preference',false,1],[390,'no-preference',true,4],[1280,'reduce',true,1]]){
    const page=await open(width,reducedMotion,fallback,throttle);
    for(const group of groups){
      await handoff(page,group,reducedMotion==='reduce');
      if(reducedMotion!=='reduce')await interruptions(page,group);
    }
    await page.close();
    console.log(`Handoffs verified at ${width}px, ${reducedMotion}${fallback?', CPU fallback':''}, ${throttle}x CPU throttle.`);
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
