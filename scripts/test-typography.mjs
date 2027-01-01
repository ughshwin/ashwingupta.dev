import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const dist=path.resolve('dist'), origin='https://typography.test';
const routes=[...fs.readFileSync(path.join(dist,'sitemap-0.xml'),'utf8').matchAll(/<loc>https:\/\/www\.ashwingupta\.dev([^<]*)<\/loc>/g)].map(m=>m[1]||'/').concat('/404.html');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const combinations=[[390,'light'],[768,'light'],[1280,'light'],[1920,'light'],[390,'dark'],[1280,'dark']];
let checks=0;
async function measure(page){
 return page.evaluate(()=>{
  const visible=e=>e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0&&!e.closest('[aria-hidden="true"],[inert]');
  const styles=e=>{const s=getComputedStyle(e);return {size:parseFloat(s.fontSize),leading:parseFloat(s.lineHeight),weight:Number(s.fontWeight),width:e.getBoundingClientRect().width,tag:e.tagName,decoration:s.textDecorationLine,font:s.fontFamily,color:s.color,section:e.closest('.chapter')?.id,text:e.textContent.trim().slice(0,80)}};
  const all=q=>[...document.querySelectorAll(q)].filter(visible).map(styles);
  const one=q=>all(q)[0];
  return {
   overflow:document.documentElement.scrollWidth-innerWidth,
   clipped:[...document.querySelectorAll('main :is(h1,h2,h3,h4,p,li,a,button,summary,small,td,th)')].filter(e=>visible(e)&&e.clientWidth>0&&e.scrollWidth>e.clientWidth+2&&/^(hidden|clip)$/.test(getComputedStyle(e).overflowX)).map(e=>e.textContent.trim().slice(0,80)),
   underlined:all('header a,main a,footer a').filter(e=>e.decoration.includes('underline')),
   rootSize:parseFloat(getComputedStyle(document.documentElement).fontSize),font:getComputedStyle(document.body).fontFamily,
   hero:one('#hero h1'),surname:one('#hero .name-family'),homeBody:all('#about .about-story>p'),sections:all('.chapter .section-head h2'),
   editorial:all('.about-intro h3,.essay h3,#recommendations blockquote,.writing-page .article-title,.writing-page .th-section h2'),
   technical:all('.essay small,#count,#position,.study-intro :is(.cs-context-badge,.th-badge),.writing-page :is(.th-badge,.th-byline,.article-date)'),
   loadedFonts:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family.replaceAll('"','')),
   title:one('.study-intro h1,.writing-page h1,main.shell h1'),
   studyContent:one('.study-reader .document'),
   studyIntro:one('.study-reader .study-intro'),
   studyIntroProse:all('.study-reader .study-intro p'),
   study:all('.study-reader .document :is(p,ul,ol):not(:where(.rv-protected-diagram *,table *, .outcomes-list,.pipeline-list,.phase-list,.metrics-grid *))'),
   articleContent:one('.writing-page .document'),
   article:all('.writing-page .document :is(p,ul,ol):not(:where(.th-header *,table *))'),
   articleMeta:all('.writing-page :is(.th-byline,.article-meta)'),
   workbench:one('#case-view [data-wb-title]'),detail:one('#case-view [data-wb-detail-title]'),
   tables:all('.study-reader .document table')
  };
 });
}
function geometry(m,label){assert.ok(m.overflow<=0,label+' page overflow: '+m.overflow);assert.deepEqual(m.clipped,[],label+' text clipped');}
function check(m,label,route,width){
 geometry(m,label);assert.deepEqual(m.underlined,[],label+' links without underlines');assert.ok(m.font.includes('Geist'),label+' shared working typeface');
 assert.equal(m.rootSize,16,label+' browser default root unaffected');
 if(route==='/'){
  assert.ok(m.hero.size>=42&&m.hero.size<=88&&m.hero.weight===500,label+' restrained display role');
  assert.ok(m.homeBody.length&&m.homeBody.every(p=>p.size===(width<=680?16:15)&&p.width<=616&&p.leading/p.size>=1.5),label+' compact but readable home prose');
  assert.ok(m.sections.every(h=>h.size>=28&&h.size<=36&&(['writing','recommendations','contact'].includes(h.section)?h.weight===400&&h.font.includes('Playfair Display'):h.weight===550&&h.font.includes('Geist'))),label+' semantic section type roles');
  assert.ok(m.surname.font.includes('Geist')&&m.surname.color!==m.hero.color,label+' name accent without changing headline face');
 }
 if(m.title)assert.ok(m.title.size>=36&&m.title.size<=56&&(route.startsWith('/articles')?m.title.weight===400&&m.title.font.includes('Playfair Display'):m.title.weight===550&&m.title.font.includes('Geist')),label+' title role');
 assert.ok(m.editorial.every(e=>e.font.includes('Playfair Display')&&e.weight===400),label+' editorial face reserved for narrative heading/quote');
 assert.ok(m.technical.every(e=>e.font.includes('DM Mono')&&e.weight===400),label+' technical face reserved for compact evidence and dates');
 if(m.editorial.length||route.startsWith('/articles'))assert.ok(m.loadedFonts.includes('Playfair Display'),label+' local editorial face loaded');
 if(m.technical.length)assert.ok(m.loadedFonts.includes('DM Mono'),label+' local technical face loaded');
 assert.ok([...m.homeBody,...m.article,...m.study].filter(e=>e.tag==='P').every(e=>e.font.includes('Geist')),label+' reading prose remains Geist');
 if(m.study.length){
  // Follow dev's 60vw desktop measure, clamped by the existing reader column.
  // Below the index/overview breakpoint, use the available mobile/tablet width.
  const desired=width>=1050?width*.6:m.studyContent.width;
  const expected=Math.min(m.studyContent.width,desired);
  assert.ok(m.study.every(p=>p.width<=expected+1.5),label+' prose fits the reader measure');
  assert.ok(m.study.some(p=>Math.abs(p.width-expected)<=1.5),label+' prose reaches the dev measure: expected '+expected+', widest '+Math.max(...m.study.map(p=>p.width)));
  if(m.studyIntroProse.length){
   const introWidth=Math.min(m.studyIntro.width,desired);
   assert.ok(m.studyIntroProse.every(p=>p.width<=introWidth+1.5),label+' intro fits the same measure');
   assert.ok(m.studyIntroProse.some(p=>Math.abs(p.width-introWidth)<=1.5),label+' intro reaches the dev measure');
  }
  assert.ok(m.study.some(p=>p.size===16&&p.leading/p.size>=1.5),label+' readable study body');
  assert.equal(m.workbench.tag,'H2',label+' study heading level');assert.equal(m.detail.tag,'H3',label+' workbench detail heading level');
 }
 if(m.article.length){
  if(route.startsWith('/articles/')){
   const expected=width>=1050?Math.min(width*.6,1780-Math.min(230,Math.max(160,width*.15))-Math.min(54,Math.max(24,width*.03))):width<=680?width-2*Math.min(30,Math.max(18,width*.056)):width*(width<=820?.892:.92);
   assert.ok(Math.abs(m.articleContent.width-expected)<=1.5,label+' article column matches study measure: expected '+expected+', got '+m.articleContent.width);
   assert.ok(m.article.every(p=>p.width<=expected+1.5&&p.size===16&&p.leading/p.size>=1.5),label+' readable wide article prose');
   assert.ok(m.article.some(p=>Math.abs(p.width-expected)<=1.5),label+' article prose reaches full reading measure');
  }else{
   assert.ok(m.articleContent.width<=736.5,label+' article directory remains compact');
   assert.ok(m.article.every(p=>p.size===16&&p.width<=605&&p.leading/p.size>=1.5),label+' directory retains its original type');
  }
  assert.ok(m.articleMeta.every(p=>p.size===14),label+' metadata scale distinct from body');
 }
}
try{
 for(const [width,theme] of combinations){
  const page=await browser.newPage({viewport:{width,height:900},colorScheme:theme,reducedMotion:'reduce'});
  const fontRequests=new Set();page.on('request',r=>{if(r.resourceType()==='font')fontRequests.add(r.url());});
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();let file=path.resolve(dist,'.'+decodeURIComponent(u.pathname));if(file!==dist&&!file.startsWith(dist+path.sep))return r.abort();if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');return fs.existsSync(file)?r.fulfill({path:file}):r.abort();});
  for(const route of routes){
   fontRequests.clear();const label=width+' '+theme+' '+route;await page.goto(origin+route,{waitUntil:'domcontentloaded'});await page.evaluate(()=>document.fonts.ready);
   check(await measure(page),label,route,width);checks++;
   assert.ok([...fontRequests].every(url=>new URL(url).origin===origin),label+' no third-party font network requests');
   assert.ok([...fontRequests].filter(url=>url.includes('dm-mono')).every(url=>url===origin+'/fonts/dm-mono-latin-400-e1896b13.woff2'),label+' all routes reuse the same cached technical font');
   if(theme==='light'&&[390,1280].includes(width)){
    const style=await page.addStyleTag({content:'*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important} p{margin-bottom:2em!important}'});
    geometry(await measure(page),label+' spacing override');await style.evaluate(e=>e.remove());checks++;
   }
  }
  console.log(width+' '+theme+': '+routes.length+' routes verified');await page.close();
 }
 console.log(checks+' rendered typography and spacing checks passed.');
}finally{await browser.close();}

