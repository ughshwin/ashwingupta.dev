import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath,pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { response } from './serve.mjs';

const parity=process.argv.includes('--parity');
const here=path.dirname(fileURLToPath(import.meta.url)),dir=path.join(here,parity?'corridor-parity-renders':'corridor-70-renders');
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:process.env.CORRIDOR_SOFTWARE==='1'?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]});
const origin='https://corridor-70.test',errors=[],checks=[],network=[];
async function make(theme,w=1280,h=820,reducedMotion='reduce',offline=false){
  const page=await browser.newPage({viewport:{width:w,height:h},colorScheme:theme,reducedMotion,deviceScaleFactor:1,hasTouch:w<=390});
  page.on('pageerror',e=>errors.push(e.message));
  if(offline)page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  else await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin!==origin)return route.abort();const r=response(u.href);return route.fulfill({status:r.status,contentType:r.type,body:r.body});});
  return page;
}
async function open(page,id='dual-space',route='/',controls=false){
  const u=new URL(route,origin);u.searchParams.set('background',id);u.searchParams.set('intensity','60');if(!controls)u.searchParams.set('controls','0');
  await page.goto(u.href);await page.waitForSelector(`body[data-background-study="${id}"]`);await page.waitForFunction(()=>document.fonts.status==='loaded');await page.waitForSelector('.viewer.ready');
  if(id==='dual-space'){assert.equal(await page.locator('#studio-intensity').inputValue(),'70','locked at 70% even from old 60% URL');assert.ok(await page.locator('#studio-intensity').isDisabled());}
}
const capture=(page,name)=>page.screenshot({path:path.join(dir,name),animations:'disabled'});
const digest=page=>page.locator('#background-study-canvas').evaluate(c=>c.toDataURL());
const paper=page=>page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--paper').trim());
async function waitPaper(page,expected){
  await page.waitForFunction(expected=>{
    const c=document.querySelector('#background-study-canvas');
    if(getComputedStyle(document.documentElement).getPropertyValue('--paper').trim()!==expected||!c)return false;
    // At the vanishing horizon, the unmarked edge is the canvas surface.
    const rgb=c.getContext('2d').getImageData(1,Math.round(c.height*.47),1,1).data;
    // Chromium's canvas color conversion can round a channel by one byte.
    return [...rgb.slice(0,3)].every((v,i)=>Math.abs(v-parseInt(expected.slice(1+i*2,3+i*2),16))<=2);
  },expected,{timeout:5000});
}
// Sample actual composited backdrop pixels with the foreground temporarily
// invisible in the static test only. Compare the same frame with/without blur.
async function backdropEvidence(page,compare=false){
  const info=await page.evaluate(()=>{
    const rect=(sel,small)=>{const el=document.querySelector(sel),r=el.getBoundingClientRect();const x=Math.max(0,Math.ceil(r.left+(small?20:0))),y=Math.max(0,Math.ceil(r.top+(small?12:0)));return {sel,x,y,w:Math.min(innerWidth-x,small?220:Math.floor(r.width),Math.floor(r.width-(small?40:0))),h:Math.min(innerHeight-y,small?150:Math.floor(r.height),Math.floor(r.height-(small?24:0))),fg:getComputedStyle(el).color.match(/\d+(?:\.\d+)?/g).map(Number)};};
    return {text:['#hero h1','#hero .role','#hero .dek'].map(s=>rect(s,false)),zones:['#hero .bio','#hero .viewer .viewport'].map(s=>rect(s,true)),paper:getComputedStyle(document.documentElement).getPropertyValue('--paper').trim().slice(1).match(/../g).map(x=>parseInt(x,16))};
  });
  const conceal=await page.addStyleTag({content:'#main{opacity:0!important}'});
  const raw=async()=>sharp(await page.screenshot({animations:'disabled'})).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const blurred=await raw(),result={},blur=[];
  const lin=x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;},lum=(r,g,b)=>.2126*lin(r)+.7152*lin(g)+.0722*lin(b);
  for(const r of info.text){const l=lum(...r.fg);let min=Infinity;for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++){const i=(y*blurred.info.width+x)*4,b=lum(...blurred.data.subarray(i,i+3));min=Math.min(min,(Math.max(l,b)+.05)/(Math.min(l,b)+.05));}result[r.sel]=+min.toFixed(2);}
  if(compare){
    const hide=await page.addStyleTag({content:'#background-study-blur{display:none!important}'});const sharpFrame=await raw();await hide.evaluate(el=>el.remove());
    const metric=({data,info:im},{x,y,w,h})=>{let energy=0,edges=0;for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){const p=(j*im.width+i)*4;energy+=Math.abs(data[p]-info.paper[0])+Math.abs(data[p+1]-info.paper[1])+Math.abs(data[p+2]-info.paper[2]);if(i>x)edges+=Math.abs(data[p]-data[p-4])+Math.abs(data[p+1]-data[p-3])+Math.abs(data[p+2]-data[p-2]);}return {energy,edges};};
    for(const r of info.zones){const a=metric(sharpFrame,r),b=metric(blurred,r);blur.push({selector:r.sel,energyBefore:a.energy,energyRatio:b.energy/(a.energy||1),edgeRatio:b.edges/(a.edges||1)});}
  }
  await conceal.evaluate(el=>el.remove());return {contrast:result,blur};
}
function verifyContrast(c){for(const [k,v] of Object.entries(c))assert.ok(v>=(k.includes('h1')?3:4.5),k+' contrast '+v);}
try{
  for(const theme of ['dark','light']){
    const page=await make(theme);await open(page,'baseline');const text=await page.locator('main').innerText(),hero=await page.locator('#hero').boundingBox(),basePaper=await paper(page);
    await open(page);assert.equal(await page.locator('main').innerText(),text);assert.deepEqual(await page.locator('#hero').boundingBox(),hero);
    const evidence=await backdropEvidence(page,true),c=evidence.contrast,blur=evidence.blur;console.log(theme,evidence);verifyContrast(c);assert.ok(blur?.length===2,'both background zones sampled');
    for(const item of blur){assert.ok(item.energyBefore>0);assert.ok(item.energyRatio>.70&&item.energyRatio<1.3,'grid energy preserved');assert.ok(item.edgeRatio<.95,'local edge contrast softened');}
    assert.equal(await page.locator('#hero .main-view .pins a').first().evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
    assert.equal(await page.locator('#hero .floor').evaluate(el=>getComputedStyle(el).backgroundImage),'none');
    await capture(page,`after-${theme}.png`);const a=await digest(page);await page.mouse.move(1160,670);await page.waitForTimeout(160);assert.equal(await digest(page),a);
    if(parity){
      const desired=theme==='light'?'#e5e6e4':'#171917';
      await waitPaper(page,desired);
      await page.locator('[data-theme-toggle]').click();await waitPaper(page,theme==='light'?'#171917':'#e5e6e4');
      await page.locator('[data-theme-toggle]').click();await waitPaper(page,desired);
      await page.locator('#studio-mode').selectOption('lattice',{force:true});assert.equal(await paper(page),basePaper);
      await page.locator('#studio-mode').selectOption('dual-space',{force:true});await waitPaper(page,desired);
    }
    await page.close();
    const live=await make(theme,1280,820,'no-preference');await open(live,'dual-space','/',true);await live.locator('#studio-collapse').click();await live.mouse.move(1130,650);await live.waitForTimeout(300);const initial=await digest(live);
    await live.evaluate(()=>{window.__intervals=[];let last=performance.now();function f(now){window.__intervals.push(now-last);last=now;if(window.__intervals.length<65)requestAnimationFrame(f);}requestAnimationFrame(f);});
    await live.mouse.wheel(0,300);await live.waitForFunction(()=>scrollY>100,undefined,{timeout:12000});await live.waitForTimeout(650);assert.notEqual(await digest(live),initial);await capture(live,`scroll-${theme}.png`);
    const duration=await live.evaluate(()=>{const a=window.__intervals.slice(1).sort((a,b)=>a-b);return {count:a.length,medianMs:+a[Math.floor(a.length/2)].toFixed(2)};});console.log(theme,'frame timing',duration);
    await live.mouse.wheel(0,-300);await live.waitForFunction(()=>scrollY===0,undefined,{timeout:12000});await live.locator('#studio-collapse').click();await live.locator('#studio-pause').click();await live.waitForTimeout(150);const paused=await digest(live);await live.waitForTimeout(160);assert.equal(await digest(live),paused);await live.locator('#studio-mode').selectOption('lattice');assert.ok(await live.locator('#studio-intensity').isEnabled());await live.locator('#studio-mode').selectOption('dual-space');assert.equal(await live.locator('#studio-intensity').inputValue(),'70');await live.close();
    const phone=await make(theme,390,844);await open(phone);assert.equal(await phone.evaluate(()=>document.documentElement.scrollWidth),390);await capture(phone,`mobile-${theme}.png`);const mobileContrast=(await backdropEvidence(phone)).contrast;console.log(theme,'mobile contrast',mobileContrast);verifyContrast(mobileContrast);await phone.close();
    const w=960,h=615,pad=12,bar=30,layers=[];
    for(const [i,[file,label]] of [[path.join(here,parity?'corridor-70-renders':'corridor-renders',`after-${theme}.png`),parity?'Prior 70% - theme mismatch':'Previous 60% - paper mask'],[path.join(dir,`after-${theme}.png`),parity?'Matched 70% - graphite surface and particles':'Locked 70% - background blur']].entries()){
      const x=pad+i*(w+pad);layers.push({input:Buffer.from(`<svg width="${w}" height="${bar}"><rect width="100%" height="100%" fill="#e7e5de"/><text x="10" y="21" font-family="Arial" font-size="17" fill="#20231e">${label}</text></svg>`),left:x,top:pad},{input:await sharp(file).resize(w,h).png().toBuffer(),left:x,top:pad+bar});
    }await sharp({create:{width:2*(w+pad)+pad,height:h+bar+2*pad,channels:3,background:'#d7d7d1'}}).composite(layers).png().toFile(path.join(here,`Corridor-${parity?'Parity':'70'}-${theme}.png`));
    checks.push({theme,contrast:c,mobileContrast,blur,duration,scroll:true,pause:true,reducedMotion:true,mobile:true,unchangedLayout:true,...(parity?{themeToggle:true,paletteIsolation:true}:{})});console.log(checks.at(-1));
  }
  const wide=await make('dark',2560,1600);await open(wide);await capture(wide,'wide-dark.png');await open(wide,'dual-space','/work/hsbc/');await capture(wide,'case-dark.png');await wide.close();
  if(parity){
    const lightWide=await make('light',2560,1600);await open(lightWide);await waitPaper(lightWide,'#e5e6e4');await capture(lightWide,'wide-light.png');await open(lightWide,'dual-space','/work/hsbc/');assert.equal(await paper(lightWide),'#e5e6e4');await capture(lightWide,'case-light.png');await lightWide.close();
    const w=960,h=615,pad=12,bar=30,layers=[];
    for(const [i,theme] of ['dark','light'].entries()){
      const x=pad+i*(w+pad),label=theme==='dark'?'Dark theme - unchanged':'Light theme - matched contrast';
      layers.push({input:Buffer.from(`<svg width="${w}" height="${bar}"><rect width="100%" height="100%" fill="#e7e5de"/><text x="10" y="21" font-family="Arial" font-size="17" fill="#20231e">${label}</text></svg>`),left:x,top:pad},{input:await sharp(path.join(dir,`after-${theme}.png`)).resize(w,h).png().toBuffer(),left:x,top:pad+bar});
    }
    await sharp({create:{width:2*(w+pad)+pad,height:h+bar+2*pad,channels:3,background:'#d7d7d1'}}).composite(layers).png().toFile(path.join(here,'Corridor-Parity.png'));
  }
  const offline=await make('dark',1280,820,'no-preference',true);await offline.goto(pathToFileURL(path.join(here,'Open-Corridor.html')).href);await offline.waitForSelector('body[data-background-study="dual-space"]');assert.equal(await offline.locator('#studio-intensity').inputValue(),'70');assert.ok(await offline.locator('#studio-intensity').isDisabled());await offline.locator('#work input[type=search]').fill('Controla');assert.equal(await offline.locator('#count').innerText(),'1 project');await offline.close();
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);await writeFile(path.join(dir,'verification.json'),JSON.stringify({checks,wide:true,case:true,offline:true,network,errors},null,2)+'\n');console.log('Locked corridor verified.');
}finally{await browser.close();}


