import { chromium } from '@playwright/test';
import { response } from './serve.mjs';
import { mkdir,writeFile,readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),dir=path.join(here,'corridor-parity-renders');
await mkdir(dir,{recursive:true});
const origin='https://corridor-parity.test';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const result={};
try{
 for(const theme of ['dark','light']){
  const page=await browser.newPage({viewport:{width:1280,height:820},colorScheme:theme,reducedMotion:'reduce',deviceScaleFactor:1});
  await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin!==origin)return route.abort();const r=response(u.href);if(u.pathname.endsWith('/space.js'))r.body=String(r.body).replace('for(const face of spaceFaces(camera,mode)){','if(window.__sampleLayer!==\'particles\')for(const face of spaceFaces(camera,mode)){').replace('for(const p of spaceParticles(camera,state,mode)){','if(window.__sampleLayer!==\'grid\')for(const p of spaceParticles(camera,state,mode)){');return route.fulfill({status:r.status,contentType:r.type,body:r.body});});
  await page.goto(origin+'/?background=dual-space&controls=0');await page.waitForSelector('body[data-background-study="dual-space"]');await page.waitForSelector('.viewer.ready');await page.waitForFunction(()=>document.fonts.status==='loaded');
  const stats=await page.evaluate(async()=>{
    const {renderSpace,spaceCamera,spaceParticles,CORRIDOR_STRENGTH}=await import('/__background-studio/space.js');
    const css=getComputedStyle(document.documentElement),palette={paper:css.getPropertyValue('--paper').trim(),ink:css.getPropertyValue('--ink').trim(),dark:document.documentElement.dataset.theme==='dark'};
    const lightness=(r,g,b)=>{const f=c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;};const y=.2126*f(r)+.7152*f(g)+.0722*f(b);return y>.008856?116*Math.cbrt(y)-16:903.3*y;};
    const paper=lightness(...palette.paper.slice(1).match(/../g).map(v=>parseInt(v,16)));
    const grid=[],normal=[],bright=[],halos=[]; let gridSq=0,gridCount=0;
    const c=document.createElement('canvas'),ctx=c.getContext('2d',{willReadFrequently:true});
    const render=(state,layer)=>{window.__sampleLayer=layer;ctx.globalAlpha=1;ctx.fillStyle=palette.paper;ctx.fillRect(0,0,c.width,c.height);renderSpace(ctx,state,palette,'dual-space');return ctx.getImageData(0,0,c.width,c.height).data;};
    for(const [w,h] of [[1280,820],[390,844]])for(const [s,t] of [[0,0],[430,1.2],[1370,4.1],[2890,7.3]]){
      const state={w,h,t,s,mobile:w<680,strength:CORRIDOR_STRENGTH,p:{x:-1000,y:-1000,dx:0,dy:0,active:0}};c.width=w;c.height=h;
      const data=render(state,'grid');for(let i=0;i<data.length;i+=4){const d=Math.abs(lightness(data[i],data[i+1],data[i+2])-paper);gridSq+=d*d;gridCount++;if(d>.75)grid.push(d);}
      const dust=render(state,'particles');
      for(const p of spaceParticles(spaceCamera(state),state,'dual-space')){
        if(p.opacity<.20||p.x<8||p.y<8||p.x>w-8||p.y>h-8)continue;
        let peak=0;const radius=Math.ceil(p.r*2.4);let energy=0;
        for(let y=Math.floor(p.y)-radius;y<=Math.floor(p.y)+radius;y++)for(let x=Math.floor(p.x)-radius;x<=Math.floor(p.x)+radius;x++){
          if(Math.hypot(x+.5-p.x,y+.5-p.y)>p.r*2.4)continue;
          const i=(y*w+x)*4,d=Math.abs(lightness(dust[i],dust[i+1],dust[i+2])-paper);peak=Math.max(d,peak);energy+=d;
        }
        (p.bright?bright:normal).push(peak);if(p.bright)halos.push(energy);
      }
    }
    window.__sampleLayer=undefined;
    const median=a=>{a.sort((a,b)=>a-b);return a[Math.floor(a.length/2)]};const round=x=>+x.toFixed(2);
    return {paper:palette.paper,paperLightness:round(paper),gridRms:round(Math.sqrt(gridSq/gridCount)),gridP95:round(grid.sort((a,b)=>a-b)[Math.floor(grid.length*.95)]),normalParticlePeak:round(median(normal)),brightParticlePeak:round(median(bright)),brightParticleEnergy:round(median(halos)),normalCount:normal.length,brightCount:bright.length};
  });
  result[theme]=stats;console.log(theme,stats);await page.screenshot({path:path.join(dir,`${process.argv.includes('--before')?'before':'after'}-${theme}.png`),animations:'disabled'});await page.close();
 }
 await writeFile(path.join(dir,`${process.argv.includes('--before')?'before':'after'}.json`),JSON.stringify(result,null,2)+'\n');
 if(!process.argv.includes('--before')){
  const before=JSON.parse(await readFile(path.join(dir,'before.json'),'utf8'));
  assert.deepEqual(result.dark,before.dark,'approved dark reference stays unchanged');
  for(const metric of ['gridRms','gridP95','normalParticlePeak','brightParticlePeak','brightParticleEnergy']){
    const gap=Math.abs(result.light[metric]/result.dark[metric]-1);
    assert.ok(gap<=(metric==='brightParticleEnergy'?.10:.05),`${metric} mismatch: ${gap}`);
  }
 }
}finally{await browser.close();}
