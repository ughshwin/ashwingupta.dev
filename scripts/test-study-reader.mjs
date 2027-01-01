import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { projects } from './portfolio-data.mjs';
const origin='https://study.test',dist=path.resolve('dist'),out=path.resolve('docs/whole-site/study-overview-renders');
fs.mkdirSync(out,{recursive:true});
const entries=JSON.parse(fs.readFileSync('src/content/portfolio/instruments.json','utf8')).map(i=>({id:i.id,...projects.entries[i.id]}));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const errors=[];
async function open(width,theme,js=true,motion='reduce'){
 const page=await browser.newPage({viewport:{width,height:900},colorScheme:theme,deviceScaleFactor:1,javaScriptEnabled:js,reducedMotion:motion,hasTouch:width<=390});
 page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push({route:page.url(),message:e.message,stack:e.stack}));page.on('console',m=>{if(m.type()==='error'&&m.text().includes('HSBC diagram rendering failed'))errors.push({route:page.url(),message:m.text()});});
 // Particle pixel readback and native-layer persistence exercise the reference backend;
 // the worker backend is independently exercised across SPA swaps in release/performance tests.
 if(js)await page.addInitScript(()=>{HTMLCanvasElement.prototype.transferControlToOffscreen=undefined;});
 await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();let file=path.resolve(dist,'.'+decodeURIComponent(u.pathname));if(file!==dist&&!file.startsWith(dist+path.sep))return r.abort();if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');if(!fs.existsSync(file))return r.fulfill({status:404,path:path.join(dist,'404.html')});if(r.request().resourceType()==='fetch'&&file.endsWith('.html'))await new Promise(resolve=>setTimeout(resolve,85));return r.fulfill({path:file});});
 return page;
}
async function initProbe(page){
 await page.evaluate(()=>{const ids=['corridor-canvas','corridor-blur','corridor-particles'];const nodes=ids.map(id=>document.getElementById(id));const widths=nodes.map(n=>n.width);window.__studyProbe={nodes,frames:0,failures:[],swaps:0};document.addEventListener('astro:after-swap',()=>window.__studyProbe.swaps++);
 const frame=()=>{const probe=window.__studyProbe;probe.frames++;if(!document.body.hasAttribute('data-corridor-ready')||nodes.some((n,i)=>!n.isConnected||n!==document.getElementById(ids[i])||n.hidden||n.width!==widths[i]||getComputedStyle(n).display==='none'))probe.failures.push(location.href);requestAnimationFrame(frame)};requestAnimationFrame(frame);});
}
async function verifyProbe(page){const result=await page.evaluate(()=>({frames:window.__studyProbe?.frames,swaps:window.__studyProbe?.swaps,failures:window.__studyProbe?.failures}));assert.ok(result.frames>0,'same browser document and persistent corridor');assert.deepEqual(result.failures,[],'no frame loses the persistent background');return result;}
async function readyStudy(page,entry){const paper=!entry.href.startsWith('/');const reader=page.locator(paper?'#publication[open] .study-reader':'.study-reader').first();await reader.waitFor({state:'visible'});await reader.locator(`[data-workbench="${entry.id}"].ready`).waitFor({state:'visible'});return reader;}
async function layout(reader,width,id){const info=await reader.evaluate(el=>{const box=s=>el.querySelector(s).getBoundingClientRect().toJSON();return {rail:box('.study-index'),intro:box('.study-intro'),visual:box('.wb-figure'),copy:box('.wb-copy'),metrics:box('.wb-evidence'),body:box('.document'),pane:box('.model-pane'),position:getComputedStyle(el.querySelector('.study-index')).position,overflow:document.documentElement.scrollWidth-innerWidth,captions:[...el.querySelectorAll('.document table>caption')].filter(c=>c.getBoundingClientRect().width>0).map(c=>({width:c.getBoundingClientRect().width,tableWidth:c.parentElement.getBoundingClientRect().width,text:c.textContent}))};});
 assert.equal(info.overflow,0,id+' no horizontal overflow');assert.ok(info.body.top>=info.metrics.bottom,id+' full write-up follows evidence');assert.ok(Math.abs(info.body.width-info.pane.width)<1,id+' full-width write-up');
 if(width>=1200){assert.ok(info.rail.right<info.intro.left&&info.position==='sticky',id+' left sticky index');assert.ok(info.visual.right<info.copy.left&&info.copy.top<info.visual.bottom,id+' visual and explanation beside each other');}
 else {assert.ok(info.visual.bottom<=info.copy.top+1,id+' mobile overview stacks');assert.ok(info.rail.top>=info.metrics.bottom,id+' mobile index before write-up');}
 assert.ok(info.metrics.width>=info.pane.width-1,id+' evidence spans main reading width');
 for(const caption of info.captions)assert.ok(caption.width>=caption.tableWidth-1,id+' table caption spans its table: '+JSON.stringify(caption));
 return info;
}
async function links(page,reader,entry){const links=reader.locator('[data-study-target]');const all=await links.evaluateAll(es=>es.map(e=>({id:e.dataset.studyTarget,label:e.textContent})));assert.ok(all.length>=2,entry.id+' has contents');assert.equal(new Set(all.map(x=>x.id)).size,all.length);
 // Every heading has a native destination. Click the last local section,
 // including hidden tab headings, then confirm focus and active rail item.
 for(const item of all)assert.equal(await page.locator('#'+item.id).count(),1,item.id+' target');
 const target=all.at(-1).id;await links.last().click();await page.waitForFunction(id=>document.activeElement?.id===id,target);assert.equal(await links.last().getAttribute('aria-current'),'location');
 if(entry.href.startsWith('/'))assert.equal(new URL(page.url()).hash,'#'+target,entry.id+' clicked section URL');
 // An ordinary scroll, not a click, updates the active section.
 const paper=!entry.href.startsWith('/');await page.evaluate(paper=>{(paper?document.getElementById('publication'):window).scrollTo({top:0,behavior:'instant'});},paper);await page.waitForFunction(id=>document.querySelector(`[data-study-target="${id}"]`)?.getAttribute('aria-current')==='location',all[0].id);
 if(!paper){
  await page.waitForFunction(()=>location.hash==='');
  const first=await page.evaluate(ids=>ids.find(id=>document.getElementById(id)?.getClientRects().length),all.slice(1).map(x=>x.id));
  await page.evaluate(id=>scrollTo({top:Math.max(0,scrollY+document.getElementById(id).getBoundingClientRect().top-105),behavior:'instant'}),first);
  await page.waitForFunction(()=>{const active=document.querySelector('[data-study-target][aria-current=location]')?.dataset.studyTarget;return active!=='study-overview'&&location.hash==='#'+active;});
  const next=all[1].id;await links.nth(1).click();await page.waitForFunction(id=>document.activeElement?.id===id,next);await links.first().click();assert.equal(new URL(page.url()).hash,'');}
 else await links.first().click();
}
async function particleStats(page){return page.evaluate(()=>{
 const c=document.querySelector('#corridor-particles'),g=document.querySelector('#corridor-canvas'),p=c.getContext('2d').getImageData(0,0,c.width,c.height).data,b=g.getContext('2d').getImageData(0,0,g.width,g.height).data;
 const lum=rgb=>rgb.reduce((v,n,i)=>v+[.2126,.7152,.0722][i]*(n/255<=.04045?n/255/12.92:((n/255+.055)/1.055)**2.4),0);const ratios=[];
 for(let i=0;i<p.length;i+=4){if(p[i+3]<10||Math.floor(i/4/c.width)>innerHeight*.9)continue;const a=p[i+3]/255,bg=[b[i],b[i+1],b[i+2]],fg=[p[i],p[i+1],p[i+2]].map((v,j)=>v*a+bg[j]*(1-a)),l1=lum(bg),l2=lum(fg);ratios.push((Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05));}
 ratios.sort((a,b)=>a-b);return {count:ratios.length,median:ratios[Math.floor(ratios.length*.5)],p90:ratios[Math.floor(ratios.length*.9)],max:ratios.at(-1)};
 });}
try{
 const measurements=[];
 for(const width of [1280,390])for(const theme of ['light','dark']){
  const page=await open(width,theme);let documentRequests=0;page.on('request',r=>{if(r.isNavigationRequest()&&r.frame()===page.mainFrame())documentRequests++;});
  await page.goto(origin+'/');await page.waitForSelector('body[data-corridor-ready]');await page.waitForSelector('#inspect.ready',{state:'attached'});await page.evaluate(()=>document.fonts.ready);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const contrast=await particleStats(page);measurements.push({width,theme,...contrast});await initProbe(page);
  await page.locator('#project-'+entries[0].id).click();
  for(const [i,entry] of entries.entries()){
   const reader=await readyStudy(page,entry);await page.evaluate(()=>document.fonts.ready);const result=await layout(reader,width,entry.id);assert.ok(result.visual.width>0);
   if(['hsbc-voice','ncisct-2022','controla'].includes(entry.id))await page.screenshot({path:path.join(out,`${entry.id}-${theme}-${width}.png`)});
   await links(page,reader,entry);await verifyProbe(page);
   const nav=page.locator(entry.href.startsWith('/')?'.readnav[data-current]':'#publication[open] .readnav');await nav.locator('[rel=next]').click();
  }
  await readyStudy(page,entries[0]);const result=await verifyProbe(page);assert.equal(documentRequests,1,'one top-level document across all '+entries.length+' projects');
  assert.ok(result.swaps>=entries.length-1,'all reader transitions are content swaps');
  await page.locator('#back').click();await page.waitForSelector('#inspect.ready',{state:'attached'});await verifyProbe(page);
  await page.goBack();await readyStudy(page,entries[0]);await verifyProbe(page);
  await page.goForward();await page.waitForSelector('#inspect.ready',{state:'attached'});await verifyProbe(page);
  console.log(`${width}px ${theme}: all ${entries.length} overview layouts and index anchors, active scrolling, one background (${result.frames} sampled frames, ${result.swaps} swaps) and browser history passed.`);await page.close();
 }
 console.log('Actual particle layer contrast:',JSON.stringify(measurements));
 for(const width of [1280,390]){const light=measurements.find(m=>m.width===width&&m.theme==='light'),dark=measurements.find(m=>m.width===width&&m.theme==='dark');assert.ok(light.p90>=dark.p90,'light particle high-visibility contrast at least matches dark');assert.ok(light.median>=dark.median-.02,'light particle median contrast matches dark');}
 // No-JavaScript anchors still expose every section and native navigation.
 const plain=await open(1280,'light',false);await plain.goto(origin+'/work/hsbc');assert.ok(await plain.locator('[data-study-index]').isVisible());const anchor=plain.locator('[data-study-index] a').nth(1);const href=await anchor.getAttribute('href');await anchor.click();assert.equal(new URL(plain.url()).hash,href);await plain.close();
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
