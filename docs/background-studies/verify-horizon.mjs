import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath,pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { response } from './serve.mjs';

const here=path.dirname(fileURLToPath(import.meta.url)),dir=path.join(here,'horizon-renders');
await mkdir(dir,{recursive:true});
const origin='https://horizon.test';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[],network=[],results=[];
async function makePage(theme,width=1280,height=820,reducedMotion='no-preference',offline=false){
  const page=await browser.newPage({viewport:{width,height},colorScheme:theme,reducedMotion,deviceScaleFactor:1,hasTouch:width<=390});
  page.on('pageerror',e=>errors.push(e.message));
  if(offline)page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  else await page.route('**/*',async route=>{
    const u=new URL(route.request().url());if(u.origin!==origin)return route.abort();
    const r=response(u.href);return route.fulfill({status:r.status,contentType:r.type,body:r.body});
  });
  await page.addInitScript(()=>{
    const original=CanvasRenderingContext2D.prototype.fillRect;window.__horizonPaints=[];
    CanvasRenderingContext2D.prototype.fillRect=function(x,y,w,h){
      if(this.canvas.id==='background-study-canvas'&&x===0&&y===0&&w===innerWidth&&h===innerHeight){
        const t=performance.now(),p=window.__horizonPaints;if(!p.length||t-p.at(-1)>3)p.push(t);
      }return original.call(this,x,y,w,h);
    };
  });
  return page;
}
async function open(page,mode='horizon',route='/',controls=false){
  const u=new URL(route,origin);u.searchParams.set('background',mode);if(!controls)u.searchParams.set('controls','0');
  await page.goto(u.href);await page.waitForSelector(`body[data-background-study="${mode}"]`);await page.waitForFunction(()=>document.fonts.status==='loaded');await page.waitForSelector('.viewer.ready');
}
const capture=(page,name)=>page.screenshot({path:path.join(dir,name),animations:'disabled'});
const frame=page=>page.locator('#background-study-canvas').evaluate(c=>c.toDataURL());
async function contrast(page){return page.evaluate(()=>{
  const ctx=document.querySelector('#background-study-canvas').getContext('2d');
  const linear=x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;};
  const lum=(r,g,b)=>.2126*linear(r)+.7152*linear(g)+.0722*linear(b),result={};
  for(const selector of ['#hero h1','#hero .role','#hero .dek']){
    const el=document.querySelector(selector);if(!el)continue;
    const r=el.getBoundingClientRect(),fg=getComputedStyle(el).color.match(/\d+(?:\.\d+)?/g).map(Number),l=lum(...fg);
    const x=Math.max(0,Math.floor(r.left)),y=Math.max(0,Math.floor(r.top)),w=Math.min(ctx.canvas.width-x,Math.floor(r.width)),h=Math.min(ctx.canvas.height-y,Math.floor(r.height));
    if(w<1||h<1)continue;
    const pixels=ctx.getImageData(x,y,w,h).data;let min=Infinity;
    for(let i=0;i<pixels.length;i+=4){const b=lum(pixels[i],pixels[i+1],pixels[i+2]);min=Math.min(min,(Math.max(l,b)+.05)/(Math.min(l,b)+.05));}
    result[selector]=+min.toFixed(2);
  }return result;
});}
function checkContrast(c){for(const [k,v] of Object.entries(c))assert.ok(v>=(k.includes('h1')?3:4.5),k+' contrast '+v);}
try{
  for(const theme of ['dark','light']){
    const still=await makePage(theme,1280,820,'reduce');
    await open(still,'baseline');const original=await still.locator('main').innerText(),hero=await still.locator('#hero').boundingBox();
    await open(still);assert.equal(await still.locator('main').innerText(),original);assert.deepEqual(await still.locator('#hero').boundingBox(),hero);
    const c=await contrast(still);checkContrast(c);
    await capture(still,'initial-'+theme+'.png');const a=await frame(still);await still.mouse.move(1140,680);await still.waitForTimeout(200);assert.equal(await frame(still),a,'reduced motion ignores pointer');await still.close();
    const page=await makePage(theme);await open(page);
    await page.mouse.move(1130,680);await page.waitForTimeout(650);await capture(page,'pointer-'+theme+'.png');checkContrast(await contrast(page));
    const start=await frame(page);await page.evaluate(()=>window.__horizonPaints=[]);
    await page.mouse.wheel(0,240);await page.waitForTimeout(1100);
    assert.ok(await page.evaluate(()=>scrollY)>100);assert.notEqual(await frame(page),start);
    const timing=await page.evaluate(()=>{const p=window.__horizonPaints,intervals=p.slice(1).map((t,i)=>t-p[i]).sort((a,b)=>a-b);return {paintCount:p.length,medianIntervalMs:+intervals[Math.floor(intervals.length/2)].toFixed(2),scrollY};});
    assert.ok(timing.paintCount>5);await capture(page,'travel-'+theme+'.png');
    await page.mouse.wheel(0,-240);await page.waitForTimeout(1200);assert.equal(await page.evaluate(()=>scrollY),0);
    await page.goto(origin+'/?background=horizon&collection=depth');await page.waitForSelector('body[data-background-study="horizon"]');assert.equal(await page.locator('#studio-mode').inputValue(),'horizon');
    await page.locator('#studio-pause').click();await page.waitForTimeout(150);const frozen=await frame(page);await page.waitForTimeout(200);assert.equal(await frame(page),frozen,'pause freezes camera');
    await page.locator('#studio-mode').selectOption('lattice');await page.locator('#studio-mode').selectOption('horizon');assert.ok(await page.locator('#studio-depth-row').isHidden());
    await page.close();
    const phone=await makePage(theme,390,844,'reduce');await open(phone);assert.equal(await phone.evaluate(()=>document.documentElement.scrollWidth),390);checkContrast(await contrast(phone));await capture(phone,'mobile-'+theme+'.png');await phone.close();
    // Two genuine site frames, not a composite recreation of the site.
    const w=960,h=615,pad=14,bar=32,layers=[];
    for(const [i,name] of ['initial','travel'].entries()){
      const x=pad+i*(w+pad),label=i===0?'At rest - one-point horizon':'Travel - after native scroll';
      layers.push({input:Buffer.from(`<svg width="${w}" height="${bar}"><rect width="100%" height="100%" fill="#e7e5de"/><text x="10" y="22" font-family="Arial" font-size="17" fill="#20231e">${label}</text></svg>`),left:x,top:pad},{input:await sharp(path.join(dir,`${name}-${theme}.png`)).resize(w,h).png().toBuffer(),left:x,top:pad+bar});
    }
    await sharp({create:{width:2*(w+pad)+pad,height:h+bar+2*pad,channels:3,background:'#d7d7d1'}}).composite(layers).png().toFile(path.join(here,`Horizon-${theme}.png`));
    results.push({theme,contrast:c,timing,layout:true,reducedMotion:true,pause:true,mobile:true});console.log(results.at(-1));
  }
  const wide=await makePage('dark',2560,1600,'reduce');await open(wide);await capture(wide,'wide-dark.png');assert.equal(await wide.evaluate(()=>document.documentElement.scrollWidth),2560);await wide.close();
  const casePage=await makePage('dark',1280,820,'reduce');await open(casePage,'horizon','/work/hsbc/');await capture(casePage,'case-dark.png');await casePage.close();
  const offline=await makePage('dark',1280,820,'no-preference',true);
  await offline.goto(pathToFileURL(path.join(here,'Horizon-Studio.html')).href);await offline.waitForSelector('body[data-background-study="horizon"]');await offline.waitForSelector('.viewer.ready');
  await offline.locator('#studio-pause').click();await offline.locator('#work input[type=search]').fill('Controla');assert.equal(await offline.locator('#count').innerText(),'1 project');await offline.close();
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  await writeFile(path.join(dir,'verification.json'),JSON.stringify({results,wide:true,case:true,offline:true,network,errors},null,2)+'\n');
  console.log('Horizon site preview verified.');
}finally{await browser.close();}
