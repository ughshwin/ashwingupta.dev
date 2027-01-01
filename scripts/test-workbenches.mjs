import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {workbenches,readState,initialState} from '../src/lib/instruments/workbench-data.js';
import {projects} from './portfolio-data.mjs';
const dist=path.resolve('dist'),origin='https://workbench.test';
const out=path.resolve('docs/instruments/workbench-renders');
fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe'});
const errors=[],records=[];
async function open(width,theme='dark',js=true){
 const page=await browser.newPage({viewport:{width,height:900},colorScheme:theme,hasTouch:width===390,reducedMotion:'reduce',javaScriptEnabled:js});
 page.setDefaultTimeout(5000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  let f=path.resolve(dist,'.'+decodeURIComponent(u.pathname));
  if(f!==dist&&!f.startsWith(dist+path.sep))return r.abort();
  if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
  return fs.existsSync(f)?r.fulfill({path:f}):r.abort();
 });return page;
}
const screenshot=async(page,root,name)=>{await root.scrollIntoViewIfNeeded();await root.screenshot({path:path.join(out,name+'.png')});};
// Lazy surfaces do not paint offscreen. Bring the actual illustration into
// view, then read its backing store after its visibility/resize callbacks.
const digest=async root=>{const canvas=root.locator('canvas');await canvas.scrollIntoViewIfNeeded();await canvas.evaluate(c=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));return canvas.evaluate(c=>c.toDataURL());};
async function exercise(root,entry){
 const initial=initialState(workbenches[entry.id]);
 const result=async state=>{
   const detail=readState(entry,state);
   assert.equal(await root.locator('[data-wb-result]').textContent(),detail.result);
   assert.deepEqual(await root.locator('[data-wb-metrics] dd').allTextContents(),detail.metrics.map(x=>x.value));
   assert.deepEqual(await root.locator('[data-wb-metrics] dt').allTextContents(),detail.metrics.map(x=>x.label));
   if(detail.section)assert.ok((await root.locator('[data-wb-section]').getAttribute('href')).endsWith('#'+detail.section));
 };
 const state={...initial};await result(state);
 for(const group of workbenches[entry.id].controls){
  for(const opt of group.options){
   if(state[group.key]===opt.value)continue;
   const before=await digest(root);
   await root.locator('[data-control="'+group.key+'"][data-value="'+opt.value+'"]').press('Enter');
   state[group.key]=opt.value;
   await result(state);
   assert.notEqual(await digest(root),before,entry.id+' changed diagram: '+group.key+' '+opt.value);
   assert.equal(await root.locator('[data-control="'+group.key+'"][aria-pressed=true]').count(),1);
  }
 }
 for(const group of workbenches[entry.id].controls){
  await root.locator('[data-control="'+group.key+'"][data-value="'+group.initial+'"]').click();
 }
 await result(initial);
}
try{
 for(const width of [1280,390]){
  const page=await open(width);
  await page.goto(origin+'/');await page.waitForSelector('#inspect.ready',{state:'attached'});await page.evaluate(()=>document.fonts.ready);
  await page.locator('#work').evaluate(e=>e.scrollIntoView({block:'start'}));
  if(width===1280)await page.screenshot({path:path.join(out,'collection-dark-1280.png')});
  const entries=JSON.parse(await page.locator('#inspect').getAttribute('data-entries'));
  const ids=Object.keys(projects.entries).sort();
  assert.deepEqual(entries.map(entry=>entry.id).sort(),ids);assert.deepEqual(Object.keys(workbenches).sort(),ids);
  for(const entry of entries){
   const row=page.locator('.entry[data-project-id="'+entry.id+'"]');
   if(width===390){await row.locator('[data-inspect-project]').click();assert.equal(await row.locator('#inspect').count(),1);}
   else{await row.locator('.project').focus();}
   const root=page.locator('#inspect');
   assert.equal(await root.getAttribute('data-workbench'),entry.id);
   assert.equal(await root.locator('[data-wb-title]').textContent(),workbenches[entry.id].title);
   assert.ok(await root.isVisible());
   await exercise(root,entry);
   if(width===390&&entry.id==='hsbc-voice')await root.screenshot({path:path.join(out,'collection-inline-dark-390.png')});
   if(width===390)await row.locator('[data-inspect-project]').click();
  }
  await page.locator('#work input[type=search]').fill('Controla');assert.equal(await page.locator('.entry:visible').count(),1);
  await page.locator('#work input[type=search]').fill('no such project');assert.ok(await page.locator('#inspect').isHidden());
  await page.locator('#empty button').click();assert.equal(await page.locator('.entry:visible').count(),ids.length);
  for(const entry of entries){
   const href=entry.href.startsWith('/')?entry.href:'/#paper-'+entry.id;
   await page.goto(origin+href);
   const root=page.locator(entry.href.startsWith('/')?'#case-view':'#paper-view');
   if(!entry.href.startsWith('/'))await page.waitForSelector('#publication[open]');
   await root.waitFor({state:'visible'});await page.evaluate(()=>document.fonts.ready);
   assert.equal(await root.getAttribute('data-workbench'),entry.id);
   await exercise(root,entry);
   await screenshot(page,root,entry.id+'-dark-'+width);
   if(entry.id==='hsbc-voice'){await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(out,'hsbc-reader-dark-'+width+'.png')});}
   const zoom=root.locator('.wb-zoom');
   await root.locator('[data-wb-enlarge]').click();
   assert.ok(await zoom.evaluate(d=>d.open));
   assert.equal(await zoom.locator('canvas').count(),1);
   assert.ok(await zoom.locator('canvas').evaluate(c=>c.getBoundingClientRect().width>=900),'Zoom preserves intrinsic diagram width');
   await zoom.locator('.wb-labels summary').click();
   assert.ok(await zoom.locator('[data-wb-labels] li').count()>0,'Rendered diagram labels have a readable text equivalent');
   if(width===390)assert.ok(await zoom.locator('.wb-zoom-space').evaluate(e=>e.scrollWidth>e.clientWidth));
   await page.keyboard.press('Escape');
   await zoom.waitFor({state:'hidden'});
   // The native close event restores the canvas and focus after the dialog stops being visible.
   await root.locator('.wb-figure canvas').waitFor({state:'attached'});
   assert.equal(await root.locator('.wb-figure canvas').count(),1);
   assert.ok(await root.locator('[data-wb-enlarge]').evaluate(b=>document.activeElement===b));
   const darkDigest=await digest(root);
   await page.locator('[data-theme-toggle]:visible').click();
   assert.notEqual(await digest(root),darkDigest,entry.id+' theme redraw');
   await screenshot(page,root,entry.id+'-light-'+width);
   const check=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth-innerWidth}));
   assert.ok(check.overflow<=1,entry.id+' overflow '+check.overflow);
   if(entry.href.startsWith('/')){
    const link=root.locator('[data-wb-section]');const hash=await link.getAttribute('href');
    if(hash){await link.click();await page.waitForFunction(hash=>document.activeElement?.id===hash.slice(1),hash);assert.equal(new URL(page.url()).hash,hash)}
    await page.locator('[data-theme-toggle]:visible').click();
   }
   records.push({id:entry.id,width,states:'pass',themes:'pass'});
  }
  await page.close();console.log('Verified all '+ids.length+' homepage and reader workbenches at '+width+'px.');
 }
 const plain=await open(390,'light',false);await plain.goto(origin+'/work/hsbc');assert.ok(await plain.locator('#case-view [data-wb-detail]').isVisible());assert.ok(await plain.locator('#case-view canvas').isHidden());await plain.close();
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify({records,errors},null,2)+'\n');
}finally{await browser.close();}


