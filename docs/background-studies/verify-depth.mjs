import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { response } from './serve.mjs';
import { depthStudies } from './depth.js';

const here=path.dirname(fileURLToPath(import.meta.url));
const renders=path.join(here,'depth-renders');
await mkdir(renders,{recursive:true});
const origin='https://depth-preview.test';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[];
const checks=[];
const contrasts=[];
const costs=[];
const network=[];
const timeout=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function makePage(width,height,theme='light',motion='no-preference',offline=false){
  const page=await browser.newPage({viewport:{width,height},colorScheme:theme,reducedMotion:motion,deviceScaleFactor:1,hasTouch:width<=390});
  page.on('pageerror',error=>errors.push(error.message));
  if(offline)page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  if(!offline)await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin)return route.abort();
    const r=response(url.href);
    return route.fulfill({status:r.status,contentType:r.type,body:r.body});
  });
  return page;
}
async function open(page,mode,route='/',controls=false){
  const url=new URL(route,origin);
  url.searchParams.set('collection','depth');url.searchParams.set('background',mode);
  if(!controls)url.searchParams.set('controls','0');
  await page.goto(url.href);
  await page.waitForSelector(`body[data-background-study="${mode}"]`,{state:'attached'});
  await page.waitForFunction(()=>document.fonts.status==='loaded');
  await page.waitForSelector('.viewer.ready',{timeout:10000});
}
const capture=(page,name)=>page.screenshot({path:path.join(renders,name),animations:'disabled'});
const digest=page=>page.locator('#background-study-canvas').evaluate(c=>c.toDataURL());
function escape(s){return s.replace(/[&<>]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[m]));}
async function sheet(theme){
  const w=600,h=384,pad=14,title=39,cols=2,rows=4;
  const sw=cols*(w+pad)+pad,sh=rows*(h+title+pad)+pad,layers=[];
  for(const [i,study] of depthStudies.entries()){
    const x=pad+(i%cols)*(w+pad),y=pad+Math.floor(i/cols)*(h+title+pad);
    const image=await sharp(path.join(renders,theme+'-'+study.id+'.png')).resize(w,h,{fit:'cover'}).png().toBuffer();
    const label=Buffer.from(`<svg width="${w}" height="${title}"><rect width="${w}" height="${title}" fill="#e8e6de"/><text x="12" y="26" font-family="Arial" font-size="18" font-weight="600" fill="#20231e">${escape(study.name)}</text></svg>`);
    layers.push({input:label,left:x,top:y},{input:image,left:x,top:y+title});
  }
  await sharp({create:{width:sw,height:sh,channels:3,background:'#d9d8d1'}}).composite(layers).png().toFile(path.join(here,`Depth-${theme}.png`));
}
// Conservative canvas-only contrast sample: area beneath each visible hero
// text box, including whitespace where no actual glyph is drawn.
async function measureContrast(page){
  return page.evaluate(()=>{
    const canvas=document.querySelector('#background-study-canvas'),ctx=canvas.getContext('2d');
    const linear=x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;};
    const luminance=([r,g,b])=>.2126*linear(r)+.7152*linear(g)+.0722*linear(b);
    const contrast=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    const result={};
    for(const selector of ['#hero h1','#hero .role','#hero .dek']){
      const el=document.querySelector(selector);if(!el)continue;
      const rect=el.getBoundingClientRect(),fg=getComputedStyle(el).color.match(/\d+(?:\.\d+)?/g).map(Number).slice(0,3);
      const fl=luminance(fg),sx=canvas.width/innerWidth,sy=canvas.height/innerHeight;
      const x=Math.max(0,Math.floor(rect.left*sx)),y=Math.max(0,Math.floor(rect.top*sy));
      const w=Math.min(canvas.width-x,Math.floor(rect.width*sx)),h=Math.min(canvas.height-y,Math.floor(rect.height*sy));
      if(w<1||h<1)continue;
      const pixels=ctx.getImageData(x,y,w,h).data;
      let min=Infinity;
      for(let i=0;i<pixels.length;i+=4)min=Math.min(min,contrast(fl,luminance([pixels[i],pixels[i+1],pixels[i+2]])));
      const size=parseFloat(getComputedStyle(el).fontSize);
      result[selector]={ratio:+min.toFixed(2),required:size>=24?3:4.5};
    }
    return result;
  });
}
try{
  for(const theme of ['light','dark']){
    const page=await makePage(1280,820,theme);
    await open(page,'baseline');
    const original=await page.locator('main').innerText(),before=await page.locator('#hero').boundingBox();
    for(const study of depthStudies){
      await open(page,study.id);
      await page.waitForTimeout(240);
      assert.equal(await page.locator('main').innerText(),original,study.id+' original content');
      assert.deepEqual(await page.locator('#hero').boundingBox(),before,study.id+' original dimensions');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),1280);
      await capture(page,theme+'-'+study.id+'.png');
      const beforePointer=await digest(page);
      await page.mouse.move(570,170);await page.waitForTimeout(300);
      assert.notEqual(await digest(page),beforePointer,study.id+' changes during interaction');
      if(theme==='light')await capture(page,'interactive-'+study.id+'.png');
      const contrast=await measureContrast(page);
      for(const [selector,value] of Object.entries(contrast))assert.ok(value.ratio>=value.required,`${theme} ${study.id} ${selector} contrast ${value.ratio} < ${value.required}`);
      contrasts.push({theme,study:study.id,...contrast});
      costs.push({theme,study:study.id,...await page.evaluate(async(id)=>{
        const {renderDepth}=await import('/__background-studio/depth.js');
        const c=document.createElement('canvas');c.width=1280;c.height=820;
        const ctx=c.getContext('2d');
        const state={w:1280,h:820,t:0,s:0,p:{x:570,y:170,dx:0,dy:0,active:1},mobile:false,strength:1};
        const style=getComputedStyle(document.documentElement);
        const palette={paper:style.getPropertyValue('--paper').trim(),ink:style.getPropertyValue('--ink').trim(),line:style.getPropertyValue('--strong').trim(),accent:style.getPropertyValue('--accent').trim(),dark:document.documentElement.dataset.theme==='dark'};
        const samples=[];
        for(let i=0;i<12;i++){
          state.t=i*.035;const start=performance.now();renderDepth(ctx,state,palette,id);samples.push(performance.now()-start);
        }
        samples.sort((a,b)=>a-b);
        return {median:+samples[6].toFixed(2),max:+samples.at(-1).toFixed(2)};
      },study.id)});
      checks.push({theme,mode:study.id,desktop:true});
    }
    await page.close();await sheet(theme);
  }
  const mobile=await makePage(390,844,'light','reduce');
  for(const study of depthStudies){
    await open(mobile,study.id);
    const still=await digest(mobile);await mobile.waitForTimeout(140);
    assert.equal(await digest(mobile),still,study.id+' reduced motion');
    assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth),390);
    await capture(mobile,'mobile-'+study.id+'.png');
    checks.push({mode:study.id,mobile:true,reduced:true});
  }
  await open(mobile,'terrain','/#stack');await mobile.locator('#stack').scrollIntoViewIfNeeded();
  await capture(mobile,'mobile-inked.png');await mobile.close();
  const studyPage=await makePage(1280,820,'dark','reduce');
  await open(studyPage,'mesh-relief','/work/hsbc/');
  await capture(studyPage,'case-mesh-relief.png');
  await studyPage.close();
  const offline=await makePage(1280,820,'light','no-preference',true);
  await offline.goto(pathToFileURL(path.join(here,'Depth-Studio.html')).href);
  await offline.waitForSelector('#home.ready');
  await offline.waitForSelector('body[data-background-study="terrain"]');
  await offline.locator('#studio-pause').click();
  for(const study of depthStudies){
    await offline.locator('#studio-mode').selectOption(study.id);
    assert.equal(await offline.locator('body').getAttribute('data-background-study'),study.id);
  }
  assert.equal(await offline.locator('#studio-mode option').count(),15);
  await offline.locator('#studio-mode').selectOption('mesh-relief');
  await offline.locator('#studio-intensity').focus();await offline.keyboard.press('ArrowRight');
  await offline.locator('#studio-collapse').click();
  assert.equal(await offline.locator('#studio-content').isVisible(),false);
  await offline.locator('#work input[type=search]').fill('Controla');
  assert.equal(await offline.locator('#count').innerText(),'1 project');
  assert.deepEqual(network,[],'portable file has no external requests');
  await offline.close();
  assert.deepEqual(errors,[]);
  const result={checks,contrasts,drawCostMs:costs,offline:{allEight:true,originalAlternatives:true,keyboard:true,search:true,externalRequests:network.length},errors};
  await writeFile(path.join(here,'depth-verification.json'),JSON.stringify(result,null,2)+'\n');
  console.log('All depth previews rendered; sampled hero contrast:',Math.min(...contrasts.flatMap(c=>Object.entries(c).filter(([k])=>k.startsWith('#')).map(([,v])=>v.ratio))));
  console.log('Canvas CPU submission median estimates:',costs.map(c=>({mode:c.study,theme:c.theme,ms:c.median})));
}finally{await browser.close();}
