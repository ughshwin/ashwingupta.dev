import { chromium } from '@playwright/test';
import { response } from './serve.mjs';
const origin='https://corridor-perf.test';
const exe=process.env.CHROMIUM_PATH;
for(const software of (process.argv.includes('--software')?[false,true]:[false])){
 const browser=await chromium.launch({executablePath:exe,args:software?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]});
 for(const blur of [false,true]){
  const page=await browser.newPage({viewport:{width:1280,height:820},colorScheme:'dark',reducedMotion:'no-preference'});
  await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin!==origin)return route.abort();const r=response(u.href);if(!blur&&u.pathname.endsWith('/studio.js'))r.body=String(r.body).replace('if(id===\'dual-space\')softenWithBlur(canvas,state,visibleZones);','');return route.fulfill({status:r.status,contentType:r.type,body:r.body});});
  await page.goto(origin+'/?background=dual-space&controls=0');await page.waitForSelector('.viewer.ready');
  await page.waitForTimeout(250);
  const ms=await page.evaluate(()=>new Promise(resolve=>{let last=performance.now(),start=last;const a=[];function f(now){a.push(now-last);last=now;if(now-start>1600)resolve(a.slice(1));else requestAnimationFrame(f)}requestAnimationFrame(f)}));
  const sort=ms.sort((a,b)=>a-b);console.log({software,blur,frames:ms.length,median:sort[Math.floor(sort.length/2)]});await page.close();
 }
 await browser.close();
}

