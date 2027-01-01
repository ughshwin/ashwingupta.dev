import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir,writeFile,copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath,pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { response } from './serve.mjs';

const perspectiveStudy=process.argv.includes('--perspective');
const here=path.dirname(fileURLToPath(import.meta.url)),dir=path.join(here,perspectiveStudy?'perspective-renders':'isometric-renders');
await mkdir(dir,{recursive:true});
if(perspectiveStudy)for(const theme of ['light','dark'])await copyFile(path.join(here,'isometric-renders','after-'+theme+'.png'),path.join(dir,'before-'+theme+'.png'));
const origin='https://iso.test';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[],results=[],network=[];
async function pageFor(theme,w=1280,h=820,motion='no-preference',offline=false){
  const page=await browser.newPage({viewport:{width:w,height:h},colorScheme:theme,reducedMotion:motion,deviceScaleFactor:1,hasTouch:w<=390});
  page.on('pageerror',e=>errors.push(e.message));
  if(!offline)await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin!==origin)return route.abort();const r=response(u.href);return route.fulfill({status:r.status,contentType:r.type,body:r.body})});
  else page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
  await page.addInitScript(()=>{
    const original=CanvasRenderingContext2D.prototype.fillRect;
    window.__isoPaints=[];
    CanvasRenderingContext2D.prototype.fillRect=function(x,y,w,h){
      if(this.canvas.id==='background-study-canvas'&&x===0&&y===0&&w===innerWidth&&h===innerHeight){
        const t=performance.now(),p=window.__isoPaints;if(!p.length||t-p.at(-1)>3)p.push(t);
      }
      return original.call(this,x,y,w,h);
    };
  });
  return page;
}
async function open(page,route='/',theme='light',controls=false,mode='lattice',collection='original'){
  const u=new URL(route,origin);u.searchParams.set('background',mode);u.searchParams.set('collection',collection);if(mode==='lattice')u.searchParams.set('perspective',perspectiveStudy?'90':'0');if(!controls)u.searchParams.set('controls','0');
  await page.goto(u.href);await page.waitForSelector(`body[data-background-study="${mode}"]`,{state:'attached'});await page.waitForFunction(()=>document.fonts.status==='loaded');await page.waitForSelector('.viewer.ready');
}
const capture=(page,name)=>page.screenshot({path:path.join(dir,name),animations:'disabled'});
const digest=page=>page.locator('#background-study-canvas').evaluate(c=>c.toDataURL());
async function contrast(page){
  return page.evaluate(()=>{
    const canvas=document.querySelector('#background-study-canvas'),ctx=canvas.getContext('2d');
    const linear=x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;};
    const lum=(r,g,b)=>.2126*linear(r)+.7152*linear(g)+.0722*linear(b),result={};
    for(const selector of ['#hero h1','#hero .role','#hero .dek']){
      const el=document.querySelector(selector);if(!el)continue;
      const r=el.getBoundingClientRect(),fg=getComputedStyle(el).color.match(/\d+(?:\.\d+)?/g).map(Number),l=lum(...fg);
      const x=Math.max(0,Math.floor(r.left)),y=Math.max(0,Math.floor(r.top)),w=Math.min(canvas.width-x,Math.floor(r.width)),h=Math.min(canvas.height-y,Math.floor(r.height));
      if(w<1||h<1)continue;
      const pixels=ctx.getImageData(x,y,w,h).data;let min=Infinity;
      for(let i=0;i<pixels.length;i+=4){const b=lum(pixels[i],pixels[i+1],pixels[i+2]);min=Math.min(min,(Math.max(l,b)+.05)/(Math.min(l,b)+.05));}
      result[selector]=+min.toFixed(2);
    }
    return result;
  });
}
function checkContrast(c){for(const [k,v] of Object.entries(c))assert.ok(v>=(k.includes('h1')?3:4.5),k+' contrast '+v)}
async function sheet(theme){
  const w=800,h=512,pad=16,bar=38,layers=[];
  for(const [i,name] of ['before','after','pointer'].entries()){
    const x=pad+i*(w+pad);
    const label=Buffer.from(`<svg width="${w}" height="${bar}"><rect width="100%" height="100%" fill="#e7e5de"/><text x="12" y="26" fill="#20231e" font-family="Arial" font-size="19" font-weight="600">${name==='before'?(perspectiveStudy?'Previous parallel projection':'Previous geometry'):name==='after'?(perspectiveStudy?'Perspective — 90% depth':'Revised geometry'):'Revised - pointer response'}</text></svg>`);
    layers.push({input:label,left:x,top:pad},{input:await sharp(path.join(dir,`${name}-${theme}.png`)).resize(w,h).png().toBuffer(),left:x,top:pad+bar});
  }
  await sharp({create:{width:3*(w+pad)+pad,height:h+bar+2*pad,channels:3,background:'#d7d7d1'}}).composite(layers).png().toFile(path.join(here,`${perspectiveStudy?'Perspective':'Isometric'}-${theme}.png`));
}
try{
  for(const theme of ['light','dark']){
    const still=await pageFor(theme,1280,820,'reduce');
    await open(still,'/',theme,false,'baseline');const original=await still.locator('main').innerText(),hero=await still.locator('#hero').boundingBox();
    await open(still,'/',theme);
    assert.equal(await still.locator('main').innerText(),original);assert.deepEqual(await still.locator('#hero').boundingBox(),hero);
    await capture(still,'after-'+theme+'.png');const staticContrast=await contrast(still);checkContrast(staticContrast);
    const a=await digest(still);await still.mouse.move(1120,663);await still.waitForTimeout(200);assert.ok(await digest(still)===a,'reduced motion frame');
    await still.close();
    const page=await pageFor(theme);
    await open(page,'/',theme);
    await page.mouse.move(1150,650);await page.waitForTimeout(450);
    await capture(page,'pointer-'+theme+'.png');const pointerContrast=await contrast(page);checkContrast(pointerContrast);
    const before=await digest(page);
    await page.evaluate(()=>window.__isoPaints=[]);
    await page.mouse.wheel(0,540);await page.waitForTimeout(700);
    assert.ok(await page.evaluate(()=>scrollY)>100,'native wheel scroll');
    assert.ok(await digest(page)!==before,'scroll background update');
    const timing=await page.evaluate(()=>{const p=window.__isoPaints;const intervals=p.slice(1).map((t,i)=>t-p[i]).sort((a,b)=>a-b);return {paintCount:p.length,medianIntervalMs:intervals.length?+intervals[Math.floor(intervals.length/2)].toFixed(2):0,spanMs:p.length?+(p.at(-1)-p[0]).toFixed(2):0,scrollY}});
    assert.ok(timing.paintCount>3,'renderer painted during scroll');
    await capture(page,'scroll-'+theme+'.png');
    await page.goto(origin+'/?collection=depth&background=lattice&perspective='+(perspectiveStudy?'90':'0'));await page.waitForSelector('body[data-background-study="lattice"]');
    assert.equal(await page.locator('#studio-mode option:checked').innerText(),'Isometric space');
    await page.locator('#studio-pause').click();await page.waitForTimeout(150);const pauseFrame=await digest(page);await page.waitForTimeout(180);assert.ok(await digest(page)===pauseFrame,'manual pause freezes current frame');
    if(perspectiveStudy){
      const control=page.locator('#studio-depth');assert.equal(await control.inputValue(),'90');
      await control.focus();await page.keyboard.press('Home');assert.equal(await control.inputValue(),'0');
      assert.ok(await digest(page)!==pauseFrame,'depth zero restores parallel projection');
      const flat=await digest(page);await page.keyboard.press('End');assert.equal(await control.inputValue(),'100');assert.ok(await digest(page)!==flat,'maximum depth changes projection');
      await page.locator('#studio-collapse').click();await capture(page,'max-'+theme+'.png');await page.locator('#studio-collapse').click();
    }
    await page.locator('#studio-mode').selectOption('voxel-relief');assert.equal(await page.locator('body').getAttribute('data-background-study'),'voxel-relief');
    assert.ok(await page.locator('#studio-depth-row').isHidden());
    await page.locator('#studio-mode').selectOption('lattice');assert.equal(await page.locator('body').getAttribute('data-background-study'),'lattice');
    await page.close();
    await sheet(theme);
    const phone=await pageFor(theme,390,844,'reduce');await open(phone,'/',theme);assert.equal(await phone.evaluate(()=>document.documentElement.scrollWidth),390);
    checkContrast(await contrast(phone));await capture(phone,'mobile-'+theme+'.png');
    await phone.locator('#stack').scrollIntoViewIfNeeded();await phone.waitForTimeout(150);await capture(phone,'mobile-inked-'+theme+'.png');
    await phone.close();
    results.push({theme,staticContrast,pointerContrast,timing,layout:true,phone:true,pause:true,depthSwitch:true});
  }
  const wide=await pageFor('light',2560,1600,'reduce');await open(wide);await capture(wide,'wide-light.png');assert.equal(await wide.evaluate(()=>document.documentElement.scrollWidth),2560);await wide.close();
  const casePage=await pageFor('dark',1280,820,'reduce');await open(casePage,'/work/hsbc/','dark');await capture(casePage,'case-dark.png');await casePage.close();
  const offline=await pageFor('light',1280,820,'no-preference',true);
  await offline.goto(pathToFileURL(path.join(here,'Isometric-Studio.html')).href);await offline.waitForSelector('body[data-background-study="lattice"]');await offline.waitForSelector('.viewer.ready');
  assert.equal(await offline.locator('#studio-depth').inputValue(),'90');
  await offline.locator('#studio-pause').click();await offline.locator('#studio-mode').selectOption('blueprint');await offline.locator('#studio-mode').selectOption('lattice');
  await offline.locator('#work input[type=search]').fill('Controla');assert.equal(await offline.locator('#count').innerText(),'1 project');assert.deepEqual(network,[]);
  await offline.close();assert.deepEqual(errors,[]);
  await writeFile(path.join(dir,'verification.json'),JSON.stringify({results,wide:true,case:true,offline:true,network,errors},null,2)+'\n');
  console.log(JSON.stringify({results,wide:true,case:true,offline:true},null,2));
}finally{await browser.close();}
