import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const dist=path.resolve('dist'),origin='https://url-pinning.test';
const aliases=new Set(Object.keys(JSON.parse(fs.readFileSync('src/content/portfolio/section-titles.json','utf8'))).map(x=>'/'+x));
const articles=[...fs.readFileSync(path.join(dist,'sitemap-0.xml'),'utf8').matchAll(/<loc>https:\/\/www\.ashwingupta\.dev(\/articles\/[^<]+)<\/loc>/g)].map(m=>m[1]);
const homeSections=[['hero','/'],['about','/about'],['experience','/experience'],['work','/projects'],['impact','/impact'],['stack','/stack'],['writing','/#writing'],['recommendations','/recommendations'],['contact','/contact']];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
async function open(width,height,rewrites=true){
 const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,isMobile:width===390,colorScheme:'light',reducedMotion:'reduce'});
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();const pathname=rewrites&&aliases.has(u.pathname)?'/':u.pathname;let f=path.resolve(dist,'.'+decodeURIComponent(pathname));if(f!==dist&&!f.startsWith(dist+path.sep))return r.abort();if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');return fs.existsSync(f)?r.fulfill({path:f}):r.abort()});
 return page;
}
const sectionUrl=page=>page.evaluate(()=>location.pathname+location.hash);
async function waitPin(page,expected,label){
 await page.waitForFunction(expected=>location.pathname+location.hash===expected,expected,{timeout:4000}).catch(async()=>assert.fail(label+' expected '+expected+'; got '+await sectionUrl(page)));
}
async function scrollToId(page,id){
 await page.evaluate(id=>{const el=document.getElementById(id);assertElement(el);function assertElement(el){if(!el)throw Error('Missing '+id)};window.scrollTo({top:id==='hero'?0:Math.max(0,scrollY+el.getBoundingClientRect().top-105),behavior:'instant'})},id);
}
async function go(page,url){await page.goto(origin+url,{waitUntil:'domcontentloaded'});await page.waitForSelector('html.enhanced');await page.evaluate(()=>document.fonts.ready);}
try{
 for(const [width,height] of [[1280,820],[390,844]]){
  const page=await open(width,height);let navigationRequests=0;page.on('request',r=>{if(r.isNavigationRequest()&&r.frame()===page.mainFrame())navigationRequests++});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await go(page,'/?area=Research');await page.waitForSelector('#inspect.ready',{state:'attached'});
  const length=await page.evaluate(()=>history.length);
  for(const [id,expected] of homeSections.concat(homeSections.slice(0,-1).reverse())){
   await scrollToId(page,id);
   await waitPin(page,expected,width+' scroll '+id);
   assert.equal(new URL(page.url()).searchParams.get('area'),'Research','Passive scrolling preserves the query');
   if(id!=='hero')assert.equal(await page.locator('.masthead .menu-links a[aria-current=location]').getAttribute('href'),'#'+id,'Navigation and URL reflect the same section');
  }
  assert.equal(await page.evaluate(()=>history.length),length,'Passive scroll must not inflate history');
  assert.equal(navigationRequests,1,'No document navigation on scroll');
  // Simulated hosting rewrite must honor location.pathname instead of body data-route.
  for(const [id,expected] of homeSections.filter(([id,url])=>id!=='hero'&&id!=='writing')){
   await go(page,expected);
   await page.waitForFunction(id=>Math.abs(document.getElementById(id).getBoundingClientRect().top)<=innerHeight*.4||scrollY+innerHeight>=document.documentElement.scrollHeight-5,id);
   await waitPin(page,expected,width+' direct entry '+id);
  }
  // A real wheel/touch gesture on the chapter boundary should trigger the same pin.
  await go(page,'/');
  await page.evaluate(()=>scrollTo({top:scrollY+document.getElementById('about').getBoundingClientRect().top-innerHeight*.55,behavior:'instant'}));
  await waitPin(page,'/',width+' before About boundary');
  if(width===390){
   const cdp=await page.context().newCDPSession(page);
   const touch=async(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:12,y,id:1}]});
   await touch('touchStart',700);
   for(let y=660;y>=360;y-=40){await touch('touchMove',y);await page.waitForTimeout(32)}
   await touch('touchEnd',0);
   await cdp.detach();
  }else{await page.mouse.move(width/2,height/2);await page.mouse.wheel(0,Math.ceil(height*.4));}
  await waitPin(page,'/about',width+' physical scroll gesture');

  // Explicit native link, browser history, and navigation across canonical documents.
  await go(page,'/');await page.locator('#hero .primary').click();
  await waitPin(page,'/projects',width+' hero projects link');
  await page.goBack();await waitPin(page,'/',width+' history back from projects');
  await page.goForward();await waitPin(page,'/projects',width+' history forward to projects');
  await go(page,'/projects?find=HSBC');
  await page.waitForSelector('#inspect.ready',{state:'attached'});
  assert.equal(await page.locator('#work input[type=search]').inputValue(),'HSBC');
  await page.locator('#project-hsbc-voice').scrollIntoViewIfNeeded();const returnY=await page.evaluate(()=>scrollY);
  await page.locator('#project-hsbc-voice').click();await page.waitForSelector('#case-view.ready');
  await waitPin(page,'/work/hsbc',width+' sitemap project route');
  await page.goBack();await page.waitForSelector('#inspect.ready',{state:'attached'});
  await waitPin(page,'/projects',width+' history back to filtered projects');
  assert.ok(Math.abs(await page.evaluate(()=>scrollY)-returnY)<100,width+' browser history restores the project-list reading position');
  assert.equal(await page.locator('#work input[type=search]').inputValue(),'HSBC');
  await page.goForward();await page.waitForSelector('#case-view.ready');await waitPin(page,'/work/hsbc',width+' forward to project');

  await go(page,'/#project-hsbc-voice');await waitPin(page,'/#project-hsbc-voice',width+' project deep link');
  await scrollToId(page,'impact');await waitPin(page,'/impact',width+' leave project deep link');
  await go(page,'/#paper-ncisct-2022');await page.waitForSelector('#publication[open]');
  await waitPin(page,'/#paper-ncisct-2022',width+' publication modal retains its published URL');
  await page.locator('[data-close-paper]').click();
  await waitPin(page,'/#project-ncisct-2022',width+' publication close restores catalogue entry');
    await go(page,'/#writing');await waitPin(page,'/#writing','Explicit writing link');
  await go(page,'/work/hsbc?find=HSBC');await page.waitForSelector('#case-view.ready');
  const headings=await page.locator('.study-reader [data-study-target]').evaluateAll(es=>es.map(e=>e.dataset.studyTarget));
  const visible=await page.evaluate(ids=>ids.filter(id=>document.getElementById(id)?.getClientRects().length),headings);
  for(const id of visible.slice(1,3)){
   await scrollToId(page,id);await waitPin(page,'/work/hsbc#'+id,width+' project scroll '+id);
   assert.equal(await page.locator('[data-study-target][aria-current=location]').getAttribute('data-study-target'),id);
  }
  await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await waitPin(page,'/work/hsbc',width+' project overview');
  assert.equal(new URL(page.url()).searchParams.get('find'),'HSBC');
  for(const article of articles){
   await go(page,article);
   const articleId=await page.locator('.writing-page .document h2[id]').first().getAttribute('id');
   await scrollToId(page,articleId);await waitPin(page,article+'#'+articleId,width+' article scroll');
   await page.reload();await page.waitForFunction(id=>document.getElementById(id).getBoundingClientRect().top<=innerHeight*.28,articleId);
   await waitPin(page,article+'#'+articleId,width+' article deep-link reload');
   await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await waitPin(page,article,width+' article return to title');
  }
  assert.deepEqual(errors,[]);await page.close();
  // Also verify the local static section files, not just the live hosting rewrite.
  const staticPage=await open(width,height,false);
  await go(staticPage,'/about');await waitPin(staticPage,'/about',width+' static about route');
  await staticPage.waitForFunction(()=>document.getElementById('about').getBoundingClientRect().top<=innerHeight*.35);
  await go(staticPage,'/featured');await waitPin(staticPage,'/projects',width+' legacy featured alias');
  await staticPage.close();
  console.log(width+'px home, direct rewrite, project and article scroll pinning passed');
 }
}finally{await browser.close()}
