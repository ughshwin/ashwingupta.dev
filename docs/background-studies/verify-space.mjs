import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath,pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { response } from './serve.mjs';
import { spaceStudies } from './space.js';
const here=path.dirname(fileURLToPath(import.meta.url)),dir=path.join(here,'space-renders');
await mkdir(dir,{recursive:true});
const origin='https://space.test',errors=[],network=[],checks=[];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function make(theme,w=1280,h=820,motion='no-preference',offline=false){
  const page=await browser.newPage({viewport:{width:w,height:h},colorScheme:theme,reducedMotion:motion,deviceScaleFactor:1,hasTouch:w<=390});
  page.on('pageerror',e=>errors.push(e.message));
  if(offline)page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  else await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin!==origin)return route.abort();const r=response(u.href);return route.fulfill({status:r.status,contentType:r.type,body:r.body});});
  return page;
}
async function open(page,id,route='/',controls=false){const u=new URL(route,origin);u.searchParams.set('background',id);if(!controls)u.searchParams.set('controls','0');await page.goto(u.href);await page.waitForSelector(`body[data-background-study="${id}"]`);await page.waitForFunction(()=>document.fonts.status==='loaded');await page.waitForSelector('.viewer.ready');}
const digest=page=>page.locator('#background-study-canvas').evaluate(c=>c.toDataURL());
const screenshot=(page,file)=>page.screenshot({path:path.join(dir,file),animations:'disabled'});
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
function checkContrast(c){for(const [k,v] of Object.entries(c))assert.ok(v>=(k.includes('h1')?3:4.5),k+' contrast '+v);}
try{
  for(const theme of ['dark','light']){
    const page=await make(theme,1280,820,'reduce');await open(page,'baseline');const original=await page.locator('main').innerText(),hero=await page.locator('#hero').boundingBox();
    for(const {id} of spaceStudies){await open(page,id);assert.equal(await page.locator('main').innerText(),original);assert.deepEqual(await page.locator('#hero').boundingBox(),hero);const c=await contrast(page);checkContrast(c);await screenshot(page,`${id}-${theme}.png`);const a=await digest(page);await page.mouse.move(1200,160);await page.waitForTimeout(100);assert.equal(await digest(page),a,'reduced motion static');checks.push({theme,id,contrast:c});}
    await page.close();
    const live=await make(theme);for(const {id} of spaceStudies){await open(live,id,'/',true);await live.locator('#studio-collapse').click();await live.mouse.move(1100,620);await live.waitForTimeout(220);const a=await digest(live);await live.mouse.wheel(0,300);await live.waitForTimeout(480);assert.ok(await live.evaluate(()=>scrollY)>100);assert.notEqual(await digest(live),a);await screenshot(live,`${id}-${theme}-travel.png`);await live.mouse.wheel(0,-300);await live.waitForTimeout(350);assert.equal(await live.evaluate(()=>scrollY),0);}
    await live.close();
    const phone=await make(theme,390,844,'reduce');for(const {id} of spaceStudies){await open(phone,id);assert.equal(await phone.evaluate(()=>document.documentElement.scrollWidth),390);checkContrast(await contrast(phone));await screenshot(phone,`${id}-${theme}-mobile.png`);}await phone.close();
    const w=640,h=410,pad=12,bar=30,layers=[];for(const [i,{id,name}] of spaceStudies.entries()){
      const x=pad+i*(w+pad);layers.push({input:Buffer.from(`<svg width="${w}" height="${bar}"><rect width="100%" height="100%" fill="#e7e5de"/><text x="10" y="21" font-family="Arial" font-size="17" fill="#20231e">${name}</text></svg>`),left:x,top:pad},{input:await sharp(path.join(dir,`${id}-${theme}.png`)).resize(w,h).png().toBuffer(),left:x,top:pad+bar});
    }await sharp({create:{width:3*(w+pad)+pad,height:h+bar+2*pad,channels:3,background:'#d7d7d1'}}).composite(layers).png().toFile(path.join(here,`Space-${theme}.png`));
    console.log(theme+' desktop, scroll and phone variants passed');
  }
  const wide=await make('dark',2560,1600,'reduce');await open(wide,'enclosed-space');await screenshot(wide,'enclosed-wide-dark.png');await open(wide,'dual-space','/work/hsbc/');await screenshot(wide,'dual-case-dark.png');await wide.close();
  for(const [file,id] of [['Diamond-Field.html','diamond-space'],['Open-Corridor.html','dual-space'],['Spatial-Tunnel.html','enclosed-space']]){
    const offline=await make('dark',1280,820,'no-preference',true);await offline.goto(pathToFileURL(path.join(here,file)).href);await offline.waitForSelector(`body[data-background-study="${id}"]`);await offline.waitForSelector('.viewer.ready');await offline.locator('#studio-pause').click();await offline.waitForTimeout(120);const a=await digest(offline);await offline.waitForTimeout(160);assert.equal(await digest(offline),a);await offline.locator('#work input[type=search]').fill('Controla');assert.equal(await offline.locator('#count').innerText(),'1 project');await offline.close();
  }
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);await writeFile(path.join(dir,'verification.json'),JSON.stringify({checks,scroll:true,mobile:true,wide:true,case:true,standalone:true,network,errors},null,2)+'\n');console.log('Three complete spatial preview variants verified.');
}finally{await browser.close();}
