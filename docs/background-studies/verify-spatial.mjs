import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { response } from './serve.mjs';

const here=path.dirname(fileURLToPath(import.meta.url)),dir=path.join(here,'spatial-renders');
const before=process.argv.includes('--before');
const names={'voxel-relief':'Terraced grid','routing-space':'Spatial signal routing'};
const origin='https://spatial-preview.test';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[],results=[];
async function metrics(page){
  return page.evaluate(()=>{
    const canvas=document.querySelector('#background-study-canvas'),ctx=canvas.getContext('2d');
    const css=getComputedStyle(document.documentElement);
    const rgb=s=>s.trim().match(/[0-9a-f]{2}/gi).map(n=>parseInt(n,16));
    const paper=rgb(css.getPropertyValue('--paper')),ink=rgb(css.getPropertyValue('--ink'));
    const vector=ink.map((v,i)=>v-paper[i]),norm=vector.reduce((s,v)=>s+v*v,0);
    const {data}=ctx.getImageData(Math.round(canvas.width*.43),100,Math.round(canvas.width*.55),Math.round(canvas.height*.78));
    let sum=0,count=0,strong=0,off=0;
    for(let i=0;i<data.length;i+=4){
      const d=[data[i]-paper[0],data[i+1]-paper[1],data[i+2]-paper[2]];
      const a=d.reduce((s,v,j)=>s+v*vector[j],0)/norm;
      const error=Math.max(...d.map((v,j)=>Math.abs(v-a*vector[j])));
      const delta=(Math.abs(d[0])*.2126+Math.abs(d[1])*.7152+Math.abs(d[2])*.0722);
      sum+=delta;count++;if(delta>=22)strong++;if(error>4)off++;
    }
    const linear=x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;};
    const lum=(r,g,b)=>.2126*linear(r)+.7152*linear(g)+.0722*linear(b);
    const contrasts={};
    for(const selector of ['#hero h1','#hero .role','#hero .dek']){
      const el=document.querySelector(selector);if(!el)continue;
      const r=el.getBoundingClientRect(),color=getComputedStyle(el).color.match(/\d+(?:\.\d+)?/g).map(Number);
      const l=lum(...color),x=Math.max(0,Math.floor(r.left)),y=Math.max(0,Math.floor(r.top));
      const w=Math.min(canvas.width-x,Math.floor(r.width)),h=Math.min(canvas.height-y,Math.floor(r.height));
      if(w<=0||h<=0)continue;
      const pixels=ctx.getImageData(x,y,w,h).data;let min=Infinity;
      for(let n=0;n<pixels.length;n+=4){const v=lum(pixels[n],pixels[n+1],pixels[n+2]);min=Math.min(min,(Math.max(l,v)+.05)/(Math.min(l,v)+.05));}
      contrasts[selector]=+min.toFixed(2);
    }
    return {meanInkDelta:+(sum/count).toFixed(3),strongPixelPercent:+(100*strong/count).toFixed(3),offNeutralAxisPercent:+(100*off/count).toFixed(3),contrasts};
  });
}
async function open(page,id,theme,route='/',controls=false){
  await page.goto(origin+route+'?collection=depth&background='+id+(controls?'':'&controls=0'));
  await page.waitForSelector('body[data-background-study="'+id+'"]',{state:'attached'});
  await page.waitForFunction(()=>document.fonts.status==='loaded');
  await page.waitForSelector('.viewer.ready');
}
async function pageFor(theme,width=1280,height=820,motion='reduce'){
  const page=await browser.newPage({viewport:{width,height},colorScheme:theme,reducedMotion:motion,deviceScaleFactor:1,hasTouch:width<500});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
    if(new URL(route.request().url()).origin!==origin)return route.abort();
    const r=response(route.request().url());return route.fulfill({status:r.status,contentType:r.type,body:r.body});
  });
  return page;
}
async function sheet(theme){
  const w=800,h=512,pad=16,bar=38,cols=2;
  const layers=[];
  for(const [i,id] of Object.keys(names).entries())for(const [j,phase] of ['before','after'].entries()){
    const left=pad+j*(w+pad),top=pad+i*(h+bar+pad);
    const title=Buffer.from(`<svg width="${w}" height="${bar}"><rect width="100%" height="100%" fill="#e7e5de"/><text x="12" y="26" fill="#20231e" font-family="Arial" font-size="19" font-weight="600">${names[id]} — ${phase==='before'?'Previous':'Revised'}</text></svg>`);
    const image=await sharp(path.join(dir,`${phase}-${theme}-${id}.png`)).resize(w,h).png().toBuffer();
    layers.push({input:title,left,top},{input:image,left,top:top+bar});
  }
  await sharp({create:{width:cols*(w+pad)+pad,height:2*(h+bar+pad)+pad,channels:3,background:'#d7d7d1'}}).composite(layers).png().toFile(path.join(here,`Spatial-${theme}.png`));
}
try{
  const baseline=before?[]:JSON.parse(await readFile(path.join(dir,'before.json'),'utf8'));
  for(const theme of ['light','dark']){
    const page=await pageFor(theme);
    for(const id of Object.keys(names)){
      await open(page,id,theme);
      const r={theme,id,...await metrics(page)};
      await page.screenshot({path:path.join(dir,`${before?'before':'after'}-${theme}-${id}.png`)});
      if(!before){
        const previous=baseline.find(b=>b.id===id&&b.theme===theme);
        assert.ok(r.meanInkDelta>previous.meanInkDelta*1.25,`${id} ${theme} ink visibility: ${r.meanInkDelta} vs ${previous.meanInkDelta}`);
        assert.ok(r.strongPixelPercent>previous.strongPixelPercent,`${id} ${theme} stronger lines`);
        assert.ok(r.offNeutralAxisPercent<.1,`${id} ${theme} chromatic drift ${r.offNeutralAxisPercent}`);
        for(const [key,value] of Object.entries(r.contrasts))assert.ok(value>=(key.includes('h1')?3:4.5),`${theme} ${id} ${key} ${value}`);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),1280);
        const still=await page.locator('#background-study-canvas').evaluate(c=>c.toDataURL());
        await page.waitForTimeout(150);
        assert.ok(await page.locator('#background-study-canvas').evaluate(c=>c.toDataURL())===still,'reduced motion stops drawing');
        const animated=await pageFor(theme,1280,820,'no-preference');
        await open(animated,id,theme);
        await animated.mouse.move(1170,535);await animated.waitForTimeout(600);
        await animated.screenshot({path:path.join(dir,`pointer-${theme}-${id}.png`)});
        const active=await metrics(animated);
        assert.ok(active.offNeutralAxisPercent<.1,`pointer chromatic drift ${active.offNeutralAxisPercent}`);
        for(const [key,value] of Object.entries(active.contrasts))assert.ok(value>=(key.includes('h1')?3:4.5),`${theme} ${id} pointer ${key} ${value}`);
        await animated.close();
      }
      results.push(r);
    }
    if(!before)await sheet(theme);
    await page.close();
    if(!before){
      const phone=await pageFor(theme,390,844);
      for(const id of Object.keys(names)){
        await open(phone,id,theme);
        assert.equal(await phone.evaluate(()=>document.documentElement.scrollWidth),390);
        await phone.screenshot({path:path.join(dir,`mobile-${theme}-${id}.png`)});
      }
      await phone.close();
    }
  }
  if(!before){
    const page=await pageFor('light');
    for(const id of Object.keys(names)){
      await open(page,id,'light','/work/hsbc/');
      await page.screenshot({path:path.join(dir,`case-light-${id}.png`)});
    }
    await page.close();
  }
  assert.deepEqual(errors,[]);
  await writeFile(path.join(dir,before?'before.json':'after.json'),JSON.stringify(results,null,2)+'\n');
  console.log(JSON.stringify(results,null,2));
}finally{await browser.close();}
