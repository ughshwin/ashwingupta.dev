import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath,pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { response } from './serve.mjs';

const here=path.dirname(fileURLToPath(import.meta.url)),dir=path.join(here,'corridor-renders'),before=process.argv.includes('--before');
await mkdir(dir,{recursive:true});
const origin='https://corridor.test',errors=[],checks=[];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function make(theme,w=1280,h=820,reducedMotion='reduce',offline=false){
  const page=await browser.newPage({viewport:{width:w,height:h},colorScheme:theme,reducedMotion,deviceScaleFactor:1,hasTouch:w<=390});
  page.on('pageerror',e=>errors.push(e.message));
  if(!offline){
    await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin!==origin)return route.abort();const r=response(u.href);return route.fulfill({status:r.status,contentType:r.type,body:r.body});});
    if(before)await page.addInitScript(()=>sessionStorage.setItem('portfolio-background-study',JSON.stringify({strength:.6,collection:'original',paused:false})));
  }
  return page;
}
async function open(page,id='dual-space',route='/',controls=false){
  const u=new URL(route,origin);u.searchParams.set('background',id);u.searchParams.set('intensity','60');if(!controls)u.searchParams.set('controls','0');
  await page.goto(u.href);await page.waitForSelector(`body[data-background-study="${id}"]`);await page.waitForFunction(()=>document.fonts.status==='loaded');await page.waitForSelector('.viewer.ready');
  assert.equal(await page.locator('#studio-intensity').inputValue(),'60');
}
const capture=(page,name)=>page.screenshot({path:path.join(dir,name),animations:'disabled'});
const digest=page=>page.locator('#background-study-canvas').evaluate(c=>c.toDataURL());
async function contrast(page){return page.evaluate(()=>{
  const c=document.querySelector('#background-study-canvas'),ctx=c.getContext('2d'),result={};
  const lin=x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;},lum=(r,g,b)=>.2126*lin(r)+.7152*lin(g)+.0722*lin(b);
  for(const sel of ['#hero h1','#hero .role','#hero .dek']){
    const el=document.querySelector(sel);if(!el)continue;
    const r=el.getBoundingClientRect(),fg=getComputedStyle(el).color.match(/\d+(?:\.\d+)?/g).map(Number),l=lum(...fg);
    const x=Math.max(0,Math.floor(r.left)),y=Math.max(0,Math.floor(r.top)),w=Math.min(c.width-x,Math.floor(r.width)),h=Math.min(c.height-y,Math.floor(r.height));
    if(w<1||h<1)continue;
    const pixels=ctx.getImageData(x,y,w,h).data;let min=Infinity;
    for(let i=0;i<pixels.length;i+=4){const b=lum(pixels[i],pixels[i+1],pixels[i+2]);min=Math.min(min,(Math.max(l,b)+.05)/(Math.min(l,b)+.05));}
    result[sel]=+min.toFixed(2);
  }return result;
});}
function verifyContrast(c){for(const [k,v] of Object.entries(c))assert.ok(v>=(k.includes('h1')?3:4.5),k+' contrast '+v);}
try{
  for(const theme of ['dark','light']){
    const page=await make(theme);
    if(before){await open(page,'lattice');await capture(page,`isometric-${theme}.png`);await open(page);await capture(page,`before-${theme}.png`);await page.close();continue;}
    await open(page,'baseline');const text=await page.locator('main').innerText(),hero=await page.locator('#hero').boundingBox();
    await open(page);assert.equal(await page.locator('main').innerText(),text);assert.deepEqual(await page.locator('#hero').boundingBox(),hero);
    const c=await contrast(page);verifyContrast(c);await capture(page,`after-${theme}.png`);const a=await digest(page);await page.mouse.move(1160,670);await page.waitForTimeout(160);assert.equal(await digest(page),a,'static reduced motion');await page.close();
    const live=await make(theme,1280,820,'no-preference');await open(live,'dual-space','/',true);await live.locator('#studio-collapse').click();await live.mouse.move(1135,655);await live.waitForTimeout(300);const initial=await digest(live);await live.mouse.wheel(0,300);await live.waitForTimeout(600);assert.ok(await live.evaluate(()=>scrollY)>100);assert.notEqual(await digest(live),initial);await capture(live,`scroll-${theme}.png`);await live.mouse.wheel(0,-300);await live.waitForTimeout(400);assert.equal(await live.evaluate(()=>scrollY),0);await live.locator('#studio-collapse').click();await live.locator('#studio-pause').click();await live.waitForTimeout(100);const paused=await digest(live);await live.waitForTimeout(160);assert.equal(await digest(live),paused);await live.close();
    const phone=await make(theme,390,844);await open(phone);assert.equal(await phone.evaluate(()=>document.documentElement.scrollWidth),390);verifyContrast(await contrast(phone));await capture(phone,`mobile-${theme}.png`);await phone.close();
    const w=768,h=492,pad=12,bar=30,layers=[];for(const [i,[file,label]] of [['isometric','Original isometric — 60%'],['before','Previous corridor — 60%'],['after','Graph-paper corridor — 60%']].entries()){
      const x=pad+i*(w+pad);layers.push({input:Buffer.from(`<svg width="${w}" height="${bar}"><rect width="100%" height="100%" fill="#e7e5de"/><text x="10" y="21" font-family="Arial" font-size="17" fill="#20231e">${label}</text></svg>`),left:x,top:pad},{input:await sharp(path.join(dir,`${file}-${theme}.png`)).resize(w,h).png().toBuffer(),left:x,top:pad+bar});
    }await sharp({create:{width:3*(w+pad)+pad,height:h+bar+2*pad,channels:3,background:'#d7d7d1'}}).composite(layers).png().toFile(path.join(here,`Corridor-${theme}.png`));
    checks.push({theme,contrast:c,scroll:true,pause:true,reducedMotion:true,mobile:true,unchangedLayout:true});console.log(checks.at(-1));
  }
  if(!before){
    const wide=await make('dark',2560,1600);await open(wide);await capture(wide,'wide-dark.png');await open(wide,'dual-space','/work/hsbc/');await capture(wide,'case-dark.png');await wide.close();
    const offline=await make('dark',1280,820,'no-preference',true);await offline.goto(pathToFileURL(path.join(here,'Open-Corridor.html')).href);await offline.waitForSelector('body[data-background-study="dual-space"]');assert.equal(await offline.locator('#studio-intensity').inputValue(),'60');await offline.locator('#work input[type=search]').fill('Controla');assert.equal(await offline.locator('#count').innerText(),'1 project');await offline.close();
    await writeFile(path.join(dir,'verification.json'),JSON.stringify({checks,wide:true,case:true,offline:true,errors},null,2)+'\n');
  }
  assert.deepEqual(errors,[]);console.log(before?'Captured both original references at 60%.':'Revised corridor verified at 60%.');
}finally{await browser.close();}
