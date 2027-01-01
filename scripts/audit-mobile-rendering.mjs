import {chromium} from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import assert from 'node:assert/strict';
const dist=path.resolve('dist'),origin='https://mobile-review.test';
const stage=process.argv[2]||'baseline',width=Number(process.argv[3]||390),theme=process.argv[4]||'dark',height=Number(process.env.AUDIT_HEIGHT)||(width>680?900:844);
const mode=process.argv[5]||'full';
const selected=process.argv.slice(6);
const prefix=path.resolve('playground/mobile-audit',stage+'-'+width+'-'+theme);
fs.mkdirSync(prefix,{recursive:true});
const canonical=[...fs.readFileSync(path.join(dist,'sitemap-0.xml'),'utf8').matchAll(/<loc>https:\/\/www\.ashwingupta\.dev([^<]*)<\/loc>/g)].map(m=>m[1]||'/');
const all=canonical.concat('/404.html','/#paper-ncisct-2022');
const aliases=['/about/','/experience/','/featured/','/projects/','/impact/','/stack/','/recommendations/','/contact/'];
const paper=route=>route.includes('#paper-');
const name=route=>route==='/'?'home':route.replace(/^\//,'').replace(/\/$/,'').replace(/[^a-zA-Z0-9-]+/g,'-');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-crash-reporter','--disable-breakpad']});
const page=await browser.newPage({viewport:{width,height},colorScheme:theme,deviceScaleFactor:1,reducedMotion:'reduce',hasTouch:width<=680});
const errors=[],records=[];
page.on('pageerror',e=>errors.push({url:page.url(),message:e.message}));
await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();let f=path.resolve(dist,'.'+decodeURIComponent(u.pathname));if(f!==dist&&!f.startsWith(dist+path.sep))return r.abort();if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');return fs.existsSync(f)?r.fulfill({path:f}):r.abort()});
const frame=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
async function measure(route){
 return page.evaluate(({route,paper})=>{
  const root=paper?document.querySelector('#publication'):document;
  const visible=e=>e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0&&!e.closest('[aria-hidden="true"],[inert]');
  const rect=e=>e?.getBoundingClientRect().toJSON();
  const entry=q=>{const e=[...root.querySelectorAll(q)].find(visible);if(!e)return null;const s=getComputedStyle(e);return {box:rect(e),font:s.fontSize,lineHeight:s.lineHeight,padding:s.padding,margin:s.margin,display:s.display}};
  const metrics={route,overflow:document.documentElement.scrollWidth-innerWidth,scrollHeight:paper?root.scrollHeight:document.documentElement.scrollHeight,heading:entry('h1,h2'),hero:entry('#hero'),bio:entry('.bio'),heroTools:entry('#home .tools'),reader:entry('.study-reader'),readerNav:entry('.readnav'),intro:entry('.study-intro'),workbench:entry('.project-workbench'),wbHeader:entry('.wb-header'),wbControls:entry('.wb-controls'),wbFigure:entry('.wb-figure'),wbCanvas:entry('.wb-figure canvas'),wbDetail:entry('.wb-detail'),wbEvidence:entry('.wb-evidence'),index:entry('.study-index'),article:entry('.writing-page'),sections:[...root.querySelectorAll('main .chapter,.collection,.study-reader .document :is(.cs-section,.th-section),.writing-page .th-section')].filter(visible).map(e=>({id:e.id||e.querySelector('h2,h3')?.textContent?.trim().slice(0,50)||e.className,box:rect(e)})),badText:[],smallTargets:[],readerControls:[...root.querySelectorAll('.readnav :is(.arrow,.site-theme-toggle,#back,[data-close-paper])')].filter(visible).map(e=>rect(e)),workbenchControls:[...root.querySelectorAll('.project-workbench .wb-options button')].filter(visible).map(e=>rect(e)),inertFocus:document.activeElement?.className};
  for(const e of root.querySelectorAll('main :is(h1,h2,h3,h4,p,li,a,button,summary,small,td,th),#publication[open] :is(h1,h2,h3,h4,p,li,a,button,summary,small,td,th)')){
   if(!visible(e)||e.closest('.awards-scroll,.wb-zoom,.mermaid,.pins'))continue;const b=e.getBoundingClientRect(),s=getComputedStyle(e);
   if(b.left<-2||b.right>innerWidth+2||e.clientWidth>0&&e.scrollWidth>e.clientWidth+2&&/^(hidden|clip)$/.test(s.overflowX))metrics.badText.push({tag:e.tagName,text:e.textContent.trim().slice(0,64),left:b.left,right:b.right,cls:e.className});
   if(e.matches('button,summary')&&b.height<40)metrics.smallTargets.push({text:e.textContent.trim().slice(0,64),height:b.height,cls:e.className});
  }
  return metrics;
 },{route,paper:paper(route)});
}
async function sheet(files,slug){
 const tileWidth=260,tileHeight=Math.round(height*tileWidth/width),cols=5,max=15;
 for(let start=0;start<files.length;start+=max){
  const group=files.slice(start,start+max);
  const placements=await Promise.all(group.map(async(f,i)=>({input:await sharp(f).resize(tileWidth,tileHeight).jpeg({quality:83}).toBuffer(),left:(i%cols)*tileWidth,top:Math.floor(i/cols)*tileHeight})));
  await sharp({create:{width:Math.min(cols,group.length)*tileWidth,height:Math.ceil(group.length/cols)*tileHeight,channels:3,background:'#777'}}).composite(placements).jpeg({quality:90}).toFile(path.join(prefix,slug+'-sheet-'+Math.floor(start/max)+'.jpg'));
 }
}
async function capture(route,onlyTop=false){
 await page.goto(origin+route,{waitUntil:'domcontentloaded'});await page.evaluate(()=>document.fonts.ready);
 if(paper(route))await page.waitForSelector('#publication[open]');
 const ready=paper(route)?'#paper-view.ready':route==='/'||aliases.includes(route)?'#home.ready':route.startsWith('/work/')||route.startsWith('/research/')?'#case-view.ready':null;
 if(ready)await page.waitForSelector(ready,{state:'attached'});
 await frame();
 const root=paper(route)?'#publication':null;
 const reset=()=>page.evaluate(s=>{if(s)document.querySelector(s).scrollTo({top:0,behavior:'instant'});else window.scrollTo({top:0,behavior:'instant'})},root);
 // Compact drawings are lazy: measure the actual backing store once visible,
 // then return to the first screen before capturing the continuous scroll.
 const canvas=ready==='#case-view.ready'||ready==='#paper-view.ready'?page.locator(ready+' .wb-figure canvas'):null;
 let rendered=null;
 if(canvas){await canvas.scrollIntoViewIfNeeded();await frame();rendered=await canvas.evaluate(e=>({width:e.width,height:e.height,box:e.getBoundingClientRect().toJSON()}));}
 if(!aliases.includes(route))await reset();
 await frame();
 const m=await measure(route);m.renderedCanvas=rendered;records.push(m);
 assert.ok(m.overflow<=1,route+' horizontal overflow');
 assert.deepEqual(m.badText,[],route+' clipped text');
 if(width<=680){
  assert.deepEqual(m.smallTargets,[],route+' undersized visible buttons or disclosures');
  if(route==='/'){const before=m.bio.box.top-m.hero.box.top,after=m.hero.box.bottom-m.heroTools.box.bottom;assert.ok(before>=28&&after>=28&&Math.abs(before-after)<=3,'Hero vertically balanced: '+before+' / '+after);}
  if(rendered){assert.ok(Math.abs(rendered.width/rendered.height-1.2)<.015,route+' compact backing-store aspect');assert.ok(Math.abs(rendered.box.width/rendered.box.height-1.2)<.015,route+' compact display aspect');}
  if(rendered){assert.ok(m.readerControls.length>=4&&m.readerControls.every(c=>c.height>=43),route+' reader controls at least 44px');assert.ok(m.workbenchControls.length&&m.workbenchControls.every(c=>c.height>=47),route+' workbench controls at least 48px');}
 }else if(rendered){assert.ok(Math.abs(rendered.width/rendered.height-900/390)<.01,route+' wide backing-store aspect');}
 const files=[],slug=name(route);
 const n=onlyTop||mode==='top'||mode==='states'?1:Math.max(1,Math.ceil((m.scrollHeight-height)/(height-106))+1);
 for(let i=0;i<n;i++){
  if(i)await page.evaluate(({s,y})=>{(s?document.querySelector(s):window).scrollTo({top:y,behavior:'instant'})},{s:root,y:Math.min(i*(height-106),m.scrollHeight-height)});
  await frame();
  const filename=path.join(prefix,slug+'-'+String(i).padStart(2,'0')+'.jpg');await page.screenshot({path:filename,type:'jpeg',quality:84,animations:'disabled',timeout:15000});files.push(filename);
 }
 await sheet(files,slug);
 // Optional interactive review: capture every combination of workbench controls,
 // not just the default drawing. Use the same native controls as a visitor.
 if(mode==='states'&&canvas){
  const groups=await page.locator(ready+' .wb-options').evaluateAll(groups=>groups.map(g=>[...g.querySelectorAll('button')].map(b=>({control:b.dataset.control,value:b.dataset.value}))));
  const combinations=groups.reduce((all,options)=>all.flatMap(previous=>options.map(o=>[...previous,o])),[[]]);
  const stateDir=path.join(prefix,'states');fs.mkdirSync(stateDir,{recursive:true});
  for(const choices of combinations){
   for(const {control,value} of choices)await page.locator(ready+' [data-control="'+control+'"][data-value="'+value+'"]').click();
   await canvas.scrollIntoViewIfNeeded();await frame();
   await canvas.screenshot({path:path.join(stateDir,slug+'-'+choices.map(o=>o.value).join('-')+'.jpg'),type:'jpeg',quality:90});
  }
  console.log(route,combinations.length+' interactive visual states');
 }
 console.log(route,files.length+' screens',m.overflow+' overflow',m.badText.length+' suspect');
}
try{
 for(const route of all.filter(r=>!selected.length||selected.includes(r)))await capture(route);
 for(const route of aliases.filter(r=>!selected.length||selected.includes(r)))await capture(route,true);
 fs.writeFileSync(path.join(prefix,'measurements.json'),JSON.stringify({width,height,theme,records,errors},null,2));
 assert.deepEqual(errors,[],'Browser runtime errors');
}finally{await browser.close()}

