// Test the shipped build directly; do not decorate or inject the studio.
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { projects, articles } from './portfolio-data.mjs';

const dist=path.resolve('dist'),out=path.resolve('docs/whole-site/corridor-production');
await mkdir(out,{recursive:true});
const origin='https://corridor-production.test';
const sitemap=fs.readFileSync(path.join(dist,'sitemap-0.xml'),'utf8');
const canonical=Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g),m=>new URL(m[1]).pathname);
const documentRoutes=fs.readdirSync(dist,{recursive:true}).filter(f=>f.endsWith('index.html')&&fs.readFileSync(path.join(dist,f),'utf8').includes('id="corridor-canvas"')).map(f=>'/'+f.replaceAll('\\','/').replace(/(?:\/)?index\.html$/,''));
const aliases=documentRoutes.filter(r=>!canonical.includes(r));
const expectedCanonical=['/','/articles',...new Set(Object.values(projects.entries).filter(p=>p.href.startsWith('/')).map(p=>p.href)),...Object.values(articles).map(a=>a.href)];
assert.deepEqual([...canonical].sort(),expectedCanonical.sort());assert.equal(aliases.length,8);
const routes=[...canonical,...aliases,'/missing-page'];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const errors=[],checks=[],scrolled=[],sharpness=[],representative=new Set(['/','/work/hsbc','/research/controla','/articles','/articles/the-layer-nobody-talks-about','/missing-page']);

async function make(theme,width,height,motion='reduce',js=true,backend='reference'){
  const page=await browser.newPage({viewport:{width,height},colorScheme:theme,reducedMotion:motion,deviceScaleFactor:1,hasTouch:width<=390,javaScriptEnabled:js});
  // The existing direct Canvas2D readback assertions exercise the same-thread
  // reference renderer; a transferred worker canvas cannot expose getContext.
  // Production worker compositing is verified separately below and in the
  // before/after pixel and software frame-pacing regression harness.
  if(backend==='reference'&&js)await page.addInitScript(()=>{HTMLCanvasElement.prototype.transferControlToOffscreen=undefined;});
  page.setDefaultTimeout(8000);page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const u=new URL(route.request().url());if(u.origin!==origin)return route.abort();
    let file=path.resolve(dist,'.'+decodeURIComponent(u.pathname));
    if(file!==dist&&!file.startsWith(dist+path.sep))return route.abort();
    if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
    if(!fs.existsSync(file))return route.fulfill({status:404,path:path.join(dist,'404.html')});
    return route.fulfill({path:file});
  });
  return page;
}
async function open(page,route){
  const response=await page.goto(origin+route);assert.equal(response.status(),route==='/missing-page'?404:200);
  await page.waitForSelector('body[data-corridor-ready]');await page.evaluate(()=>document.fonts.ready);
  if(await page.locator('.viewer').count())await page.waitForSelector('.viewer.ready');
  if(await page.locator('body').getAttribute('data-corridor-composite')==='raster')assert.equal(await page.locator('#corridor-blur .corridor-blur-zone:not([hidden])').count(),0);
  else await page.waitForSelector('#corridor-blur .corridor-blur-zone:not([hidden])',{state:'attached'});
  assert.equal(await page.locator('#corridor-canvas').count(),1);assert.equal(await page.locator('#background-studio').count(),0);
  assert.ok(await page.locator('#corridor-particles').isVisible(),'particle layer is ready');
  assert.ok(await page.evaluate(()=>{const g=document.querySelector('#corridor-canvas'),b=document.querySelector('#corridor-blur'),p=document.querySelector('#corridor-particles');return g.width===p.width&&g.height===p.height&&!!(g.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING)&&!!(b.compareDocumentPosition(p)&Node.DOCUMENT_POSITION_FOLLOWING)&&getComputedStyle(p).pointerEvents==='none';}),'separate particle plane follows grid blur and shares the camera resolution');
}

// Compare the actual composited raster against the unfiltered particle canvas.
// An opaque or blurred particle plane cannot satisfy the source-over equation.
async function crispParticles(page,width,height,theme){
  const conceal=await page.addStyleTag({content:'#main,.masthead,footer,#awwwards{opacity:0!important}'});
  const {samples,footprint}=await page.evaluate(()=>{
    const c=document.getElementById('corridor-particles'),data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    const zones=[...document.querySelectorAll('.corridor-blur-zone:not([hidden])')].map(el=>({r:el.getBoundingClientRect(),f:parseFloat(el.style.getPropertyValue('--feather-radius')),a:parseFloat(el.style.opacity)}));
    const result=[];let occupied=0,faint=0,strong=0,nearBlack=0;
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
      const i=(y*c.width+x)*4,a=data[i+3];
      if(a){occupied++;if(a<=8)faint++;}
      if(a>=24){strong++;if(Math.max(data[i],data[i+1],data[i+2])<=18)nearBlack++;}
      if(a<(c.width<=680?10:20))continue;
      if(!zones.some(({r,f,a})=>a>.8&&x>r.left+f+2&&x<r.right-f-2&&y>r.top+f+2&&y<r.bottom-f-2))continue;
      result.push({x,y,rgba:[...data.slice(i,i+4)]});
    }
    return {samples:result,footprint:{occupied,faint,strong,nearBlack}};
  });
  assert.ok(footprint.occupied>0&&footprint.faint/footprint.occupied<.70,'compact particle footprints must not be dominated by faint halo pixels '+JSON.stringify(footprint));
  if(theme==='light')assert.ok(footprint.strong>0&&footprint.nearBlack/footprint.strong>.95,'visible light-theme cores are near-black '+JSON.stringify(footprint));
  assert.ok(samples.length>0,'visible particles inside reading blur');
  const composed=await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({resolveWithObject:true});
  await page.locator('#corridor-particles').evaluate(c=>c.style.visibility='hidden');
  const backdrop=await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({resolveWithObject:true});
  await page.locator('#corridor-particles').evaluate(c=>c.style.removeProperty('visibility'));await conceal.evaluate(e=>e.remove());
  let maxError=0,maxDelta=0;
  for(const {x,y,rgba} of samples){
    const offset=(y*composed.info.width+x)*3,alpha=rgba[3]/255;
    for(let i=0;i<3;i++){
      const base=backdrop.data[offset+i],actual=composed.data[offset+i];
      maxError=Math.max(maxError,Math.abs(actual-Math.round(base*(1-alpha)+rgba[i]*alpha)));
      maxDelta=Math.max(maxDelta,Math.abs(actual-base));
    }
  }
  assert.ok(maxError<=2,'particles must composite sharply through reading zones: '+JSON.stringify({theme,width,maxError}));
  assert.ok(maxDelta>=(width<=680?12:20),'particle cores are visibly distinct');
  sharpness.push({width,height,theme,samples:samples.length,maxError,maxDelta,footprint});
}
async function surface(page,theme){
  const evidence=await page.evaluate(()=>{
    const c=document.getElementById('corridor-canvas'),ctx=c.getContext('2d'),y=Math.floor(innerHeight*.47);
    const active=[...document.querySelectorAll('#main .chapter.inked,body > footer.inked')].find(e=>{const r=e.getBoundingClientRect();return r.top<=y&&r.bottom>y;});
    const color=getComputedStyle(active||document.documentElement).getPropertyValue('--paper').trim();
    const expected=color.slice(1).match(/../g).map(v=>parseInt(v,16));
    const row=ctx.getImageData(0,y,Math.min(100,c.width),1).data;
    let pixels=0;for(let i=0;i<row.length;i+=4)if(expected.every((v,j)=>Math.abs(row[i+j]-v)<=2))pixels++;
    return {paper:getComputedStyle(document.documentElement).getPropertyValue('--paper').trim(),surface:color,matching:pixels/(row.length/4),overflow:document.documentElement.scrollWidth-innerWidth};
  });
  assert.equal(evidence.paper,theme==='dark'?'#101210':'#d6d9d6');assert.ok(evidence.matching>.65,'canvas palette matches the active chapter '+JSON.stringify(evidence));
  assert.ok(evidence.overflow<=0,'no horizontal layout overflow');return evidence;
}
const lum=([r,g,b])=>{const lin=x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;};return .2126*lin(r)+.7152*lin(g)+.0722*lin(b);};
// Compare text against the actual composited backdrop on transparent regions.
// Opaque data panels and model surfaces retain their existing contrast check
// in test-instruments. Sample only visible text ranges, not whole columns.
async function renderedContrast(page,required=true){
  const boxes=await page.evaluate(()=>{
    const main=document.getElementById('main'),found=[];
    const header=document.querySelector('.masthead,.readnav');
    const top=Math.max(0,header?.getBoundingClientRect().bottom||0);
    const walk=document.createTreeWalker(main,NodeFilter.SHOW_TEXT);
    for(let n=walk.nextNode();n;n=walk.nextNode()){
      const e=n.parentElement;
      if(!(e instanceof HTMLElement)||!n.textContent.trim()||e.closest('script,style,.viewer,.mermaid,svg,[hidden],dialog,select,option,optgroup'))continue;
      const closed=e.closest('details:not([open])');if(closed&&!e.closest('summary'))continue;
      if(e.checkVisibility&&!e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true,contentVisibilityAuto:true}))continue;
      const style=getComputedStyle(e);
      if(style.visibility!=='visible'||style.display==='none'||!style.color.startsWith('rgb('))continue;
      let transparent=true;
      for(let p=e;p&&p!==main;p=p.parentElement){const s=getComputedStyle(p);if(s.backgroundColor!=='rgba(0, 0, 0, 0)'||s.display==='none'||s.opacity==='0'){transparent=false;break;}}
      if(!transparent)continue;
      const range=document.createRange();range.selectNodeContents(n);
      const horizontalClip=e.closest('.awards-scroll')?.getBoundingClientRect();
      for(const r of range.getClientRects()){
        const x=Math.max(0,Math.ceil(r.left),Math.ceil(horizontalClip?.left??0)),y=Math.max(Math.ceil(top),Math.ceil(r.top)),right=Math.min(innerWidth,Math.floor(r.right),Math.floor(horizontalClip?.right??innerWidth)),bottom=Math.min(innerHeight,Math.floor(r.bottom));
        if(right-x<3||bottom-y<3)continue;
        const size=parseFloat(style.fontSize),bold=parseInt(style.fontWeight)>=700;
        found.push({text:n.textContent.trim().slice(0,55),fg:style.color.match(/\d+(?:\.\d+)?/g).map(Number),x,y,right,bottom,min:size>=24||bold&&size>=18.66?3:4.5});
      }
    }
    return found;
  });
  if(!boxes.length){assert.ok(!required,'visible reading text must be sampled');return {minimum:null,samples:0,violations:[]};}
  const conceal=await page.addStyleTag({content:'#main{opacity:0!important}'});
  const {data,info}=await sharp(await page.screenshot({animations:'disabled'})).removeAlpha().raw().toBuffer({resolveWithObject:true});
  await conceal.evaluate(el=>el.remove());
  let minimum=21,worst='',violations=[];
  for(const box of boxes){
    const fg=lum(box.fg);let min=21;
    for(let y=box.y;y<box.bottom;y++)for(let x=box.x;x<box.right;x++){
      const i=(y*info.width+x)*3,bg=lum(data.subarray(i,i+3));
      min=Math.min(min,(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05));
    }
    if(min<minimum){minimum=min;worst=box.text;}
    if(min<box.min)violations.push({text:box.text,contrast:+min.toFixed(2),required:box.min});
  }
  return {minimum:+minimum.toFixed(2),worst,samples:boxes.length,violations};
}
const name=r=>r==='/'?'home':r.slice(1).replaceAll('/','-');
async function contactSheet(entries,width,height,theme){
  const cellW=width===390?180:440,cellH=Math.round(cellW*height/width),columns=width===390?6:4,pad=10,bar=25;
  const layers=[];
  for(const [i,{route,png}] of entries.entries()){
    const x=pad+(i%columns)*(cellW+pad),y=pad+Math.floor(i/columns)*(cellH+bar+pad);
    const label=route.replaceAll('&','&amp;').slice(0,width===390?24:54);
    layers.push({input:Buffer.from(`<svg width="${cellW}" height="${bar}"><rect width="100%" height="100%" fill="#d6d9d6"/><text x="5" y="18" font-size="12" font-family="Arial" fill="#101210">${label}</text></svg>`),left:x,top:y},{input:await sharp(png).resize(cellW,cellH).png().toBuffer(),left:x,top:y+bar});
  }
  await sharp({create:{width:columns*(cellW+pad)+pad,height:Math.ceil(entries.length/columns)*(cellH+bar+pad)+pad,channels:3,background:'#bfc2bd'}}).composite(layers).png().toFile(path.join(out,`routes-${theme}-${width}.png`));
}

try{
  for(const [width,height] of [[390,844],[1280,820]])for(const theme of ['dark','light']){
    const page=await make(theme,width,height),entries=[];
    for(const route of routes){
      await open(page,route);const bg=await surface(page,theme);
      const underlined=await page.evaluate(()=>[...document.querySelectorAll('a,button,summary,[role=button],a *,button *,summary *')].filter(e=>e instanceof HTMLElement&&e.checkVisibility()&&getComputedStyle(e).textDecorationLine.includes('underline')).map(e=>e.outerHTML.slice(0,150)));
      assert.deepEqual(underlined,[],'No underlined interactive text on '+route);
      if(route==='/')await crispParticles(page,width,height,theme);
      const png=await page.screenshot({animations:'disabled'});
      if(representative.has(route))await writeFile(path.join(out,`${name(route)}-${theme}-${width}.png`),png);
      entries.push({route,png});
      const contrast=await renderedContrast(page);
      checks.push({route,theme,width,bg,contrast});
      if(contrast.violations.length)console.log('Contrast finding:',route,theme,width,JSON.stringify(contrast.violations.slice(0,3)));
      // The canonical routes are also checked beyond their initial folds;
      // aliases exercise the shared home sections at their native anchors.
      if(canonical.includes(route))for(const fraction of [.33,.72]){
        await page.evaluate(f=>scrollTo({top:(document.documentElement.scrollHeight-innerHeight)*f,behavior:'instant'}),fraction);
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        const bg=await surface(page,theme),contrast=await renderedContrast(page,false);
        scrolled.push({route,theme,width,fraction,bg,contrast});
        if(contrast.violations.length)console.log('Scrolled contrast finding:',route,theme,width,fraction,JSON.stringify(contrast.violations.slice(0,3)));
      }
    }
    await contactSheet(entries,width,height,theme);await page.close();
    console.log(`${routes.length} rendered documents checked at ${width}px ${theme}.`);
  }
  // Live scrolling and pause are exercised without any preview controls.
  const live=await make('light',1280,820,'no-preference');await open(live,'/');
  const digest=()=>live.evaluate(()=>[document.getElementById('corridor-canvas').toDataURL(),document.getElementById('corridor-particles').toDataURL()]);
  const first=await digest();await live.mouse.move(1170,640);await live.mouse.wheel(0,450);
  await live.waitForFunction(()=>scrollY>100);await live.waitForTimeout(250);assert.notEqual((await digest())[0],first[0]);assert.notEqual((await digest())[1],first[1]);
  await live.locator('[data-corridor-motion]').click();await live.waitForTimeout(160);const frozen=await digest();await live.waitForTimeout(200);assert.deepEqual(await digest(),frozen);
  await open(live,'/work/hsbc');assert.equal(await live.locator('[data-corridor-motion]').innerText(),'Resume background');
  await live.locator('[data-corridor-motion]').click();await live.waitForTimeout(150);const moving=await digest();await live.waitForTimeout(220);const later=await digest();assert.notEqual(later[1],moving[1]);
  await live.emulateMedia({reducedMotion:'reduce'});await live.locator('[data-corridor-motion]').waitFor({state:'hidden'});const reduced=await digest();await live.waitForTimeout(200);assert.deepEqual(await digest(),reduced);
  await live.emulateMedia({media:'print'});assert.ok(await live.locator('#corridor-canvas').isHidden());assert.ok(await live.locator('#corridor-particles').isHidden());await live.close();
  for(const failedId of ['corridor-canvas','corridor-particles']){
    const fallback=await make('light',1280,820);await fallback.addInitScript(failedId=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...args){return this.id===failedId?null:get.apply(this,args);};},failedId);
    await fallback.goto(origin+'/work/hsbc');assert.ok(await fallback.locator('#corridor-canvas').isHidden());assert.ok(await fallback.locator('#corridor-particles').isHidden());assert.ok(await fallback.locator('#main').isVisible());await fallback.close();
  }
  // Exercise the actual transferred production backend, not just the reference.
  const worker=await make('light',1280,820,'reduce',true,'worker');
  for(const route of ['/','/work/hsbc','/research/pinns','/articles/the-layer-nobody-talks-about']){
    await open(worker,route);assert.equal(await worker.locator('body').getAttribute('data-corridor-backend'),'worker');
    const contrast=await renderedContrast(worker);assert.deepEqual(contrast.violations,[],route+' worker contrast');
  }
  await worker.close();
  // The mobile reading route must reconcile reduced motion after active scroll,
  // even if the media-change event arrives after a scheduled worker frame.
  const mobileMotion=await make('dark',390,844,'no-preference',true,'worker');
  await open(mobileMotion,'/articles/the-layer-nobody-talks-about');
  await mobileMotion.evaluate(()=>scrollTo(0,600));await mobileMotion.waitForTimeout(180);
  await mobileMotion.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
  await mobileMotion.waitForFunction(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
  await mobileMotion.locator('[data-corridor-motion]').waitFor({state:'hidden'});
  await mobileMotion.waitForTimeout(300);const still=await mobileMotion.screenshot({animations:'disabled'});await mobileMotion.waitForTimeout(250);assert.deepEqual(await mobileMotion.screenshot({animations:'disabled'}),still,'mobile worker background honors reduced motion');
  await mobileMotion.close();
  const nojs=await make('light',390,844,'reduce',false);await nojs.goto(origin+'/');assert.ok(await nojs.locator('#corridor-canvas').isHidden());assert.ok(await nojs.locator('#corridor-particles').isHidden());assert.ok(await nojs.locator('#hero h1').isVisible());await nojs.close();
  assert.deepEqual(errors,[]);
  const violations=[...checks,...scrolled].filter(c=>c.contrast.violations.length);
  await writeFile(path.join(out,'verification.json'),JSON.stringify({canonical:canonical.length,aliases:aliases.length,notFound:1,screens:checks.length,scrolledScreens:scrolled.length,checks,scrolled,sharpness,violations,liveScroll:true,pauseAcrossRoutes:true,reducedMotion:true,print:true,fallback:true,nojs:true,errors},null,2)+'\n');
  assert.equal(violations.length,0,`${violations.length} rendered pages have contrast findings; see verification.json`);
  console.log('Production corridor verified on all canonical pages, section aliases and 404.');
}finally{await browser.close();}

