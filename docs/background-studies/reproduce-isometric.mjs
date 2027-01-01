import { renderScene } from './studies.js';
import { chromium } from '@playwright/test';
import { mkdir,writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { response } from './serve.mjs';
const here=path.dirname(fileURLToPath(import.meta.url)),dir=path.join(here,'isometric-renders');
await mkdir(dir,{recursive:true});
if(existsSync(path.join(dir,'before.json')))throw new Error('The original renderer evidence is archived. This reproduction must only be run against the unrefined renderer.');
function trace(state){
  const lines=[];let points=[];
  const c={globalAlpha:1,lineWidth:0,strokeStyle:'',beginPath(){points=[]},moveTo(x,y){points.push([x,y])},lineTo(x,y){points.push([x,y])},stroke(){if(points.length===2)lines.push({points,width:this.lineWidth,color:this.strokeStyle,alpha:this.globalAlpha})},arc(){},fill(){},save(){},restore(){}};
  renderScene(c,state,{ink:'#1b1c1a',line:'#73756d',accent:'#ac3306',paper:'#f6f5ef',dark:false},'lattice');
  return lines.filter(({points:[a,b],width})=>Math.abs(Math.abs((b[1]-a[1])/(b[0]-a[0]))-.48)<.0001&&Math.abs(b[0]-a[0])>=state.w&&width>=.8);
}
const cases=[];
for(const [w,h] of [[390,844],[1280,820],[2560,1600],[3440,1440]])for(const s of [0,185,374,1200,3500]){
 const state={w,h,t:0,s,p:{x:-1000,y:-1000,dx:.43,dy:.43,active:0},mobile:w<=680,strength:1};
 const lines=trace(state);let max=0,bySign={};
 for(const sign of [-1,1]){
  const ys=lines.filter(({points:[a,b]})=>Math.sign((b[1]-a[1])/(b[0]-a[0]))===sign).map(({points:[a,b]})=>a[1]+(w-1-a[0])*(b[1]-a[1])/(b[0]-a[0])).filter(y=>y>0&&y<h).sort((a,b)=>a-b);
  const q=[0,...ys,h];bySign[sign]=+Math.max(...q.slice(1).map((y,i)=>y-q[i])).toFixed(2); max=Math.max(max,bySign[sign]);
 }
 cases.push({w,h,s,maxGap:max,bySign});
}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 for(const theme of ['light','dark']){
  const page=await browser.newPage({viewport:{width:1280,height:820},colorScheme:theme,reducedMotion:'reduce',deviceScaleFactor:1});
  await page.route('**/*',async route=>{const r=new URL(route.request().url());if(r.origin!=='https://iso.test')return route.abort();const v=response(r.href);return route.fulfill({status:v.status,contentType:v.type,body:v.body})});
  await page.goto('https://iso.test/?background=lattice&controls=0');await page.waitForSelector('body[data-background-study="lattice"]');await page.waitForFunction(()=>document.fonts.status==='loaded');await page.waitForSelector('.viewer.ready');
  await page.screenshot({path:path.join(dir,'before-'+theme+'.png')});
  await page.close();
 }
}finally{await browser.close()}
await writeFile(path.join(dir,'before.json'),JSON.stringify(cases,null,2)+'\n');
console.log(cases.filter(c=>c.s===0));
