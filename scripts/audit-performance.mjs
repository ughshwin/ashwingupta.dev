/**
 * Reproducible product performance audit. Serves built output over loopback
 * HTTP with gzip, real browser cache, CSP, and local Vercel script stubs.
 * No production traffic, no source edits, no field CWV claims.
 * Usage: node scripts/audit-performance.mjs [all|routes|components|network|memory|layout|foreground|surfaces|remaining]
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import { gzipSync, brotliCompressSync } from 'node:zlib';
import { chromium } from '@playwright/test';
import { parse } from 'parse5';
import { createHash } from 'node:crypto';

const root=path.resolve('dist'),out=path.resolve('docs/performance-audit');
fs.mkdirSync(out,{recursive:true});
const mode=process.argv[2]||'all',run=key=>mode==='all'||mode===key||(mode==='remaining'&&['network','memory','layout','foreground','surfaces'].includes(key)||mode==='candidate-components'&&key==='candidate-components'||mode==='candidate-network'&&key==='network');
const routes=[...fs.readFileSync(path.join(root,'sitemap-0.xml'),'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>new URL(x[1]).pathname);
const aliases=Object.keys(JSON.parse(fs.readFileSync('src/content/portfolio/section-titles.json','utf8'))).map(x=>'/'+x);
const allRoutes=[...routes,...aliases,'/audit-missing-route'];
const config=JSON.parse(fs.readFileSync('vercel.json','utf8'));
const security=Object.fromEntries(config.headers.find(r=>r.source==='/(.*)').headers.map(h=>[h.key,h.value]));
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.avif':'image/avif','.pdf':'application/pdf','.docx':'application/vnd.openxmlformats-officedocument.wordprocessingml.document','.json':'application/json','.xml':'application/xml','.txt':'text/plain'};
const files=new Map();
function fileAt(url){let p=path.resolve(root,'.'+decodeURIComponent(url));if(p!==root&&!p.startsWith(root+path.sep))return null;if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');return fs.existsSync(p)&&fs.statSync(p).isFile()?p:null;}
function encoded(p){if(!files.has(p)){const raw=fs.readFileSync(p);const type=mime[path.extname(p)]||'application/octet-stream';const gz=/text|javascript|svg\+xml|json|xml/.test(type)?gzipSync(raw):null;files.set(p,{raw,gz,type});}return files.get(p);}
const server=http.createServer((req,res)=>{
 try{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname.startsWith('/_vercel/')){res.writeHead(200,{'Content-Type':'application/javascript','Cache-Control':'no-store'});res.end('/* Audit fixture: platform script not profiled */');return;}
 let p=fileAt(u.pathname),status=200;if(!p){p=path.join(root,'404.html');status=404;}
 const {raw,gz,type}=encoded(p),use=!!gz&&req.headers['accept-encoding']?.includes('gzip');
 res.writeHead(status,{...security,'Content-Type':type,'Cache-Control':u.pathname.startsWith('/_astro/')?'public,max-age=31536000,immutable':'no-cache',...(use?{'Content-Encoding':'gzip','Vary':'Accept-Encoding'}:{}),'Content-Length':use?gz.length:raw.length});res.end(use?gz:raw);
 }catch(e){res.writeHead(500);res.end('audit fixture failure');}
});
await new Promise((resolve,reject)=>server.listen(0,'127.0.0.1',resolve).on('error',reject));
const origin='http://127.0.0.1:'+server.address().port;
const executable=process.env.CHROMIUM_PATH||(process.platform==='win32'&&fs.existsSync('C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe')?'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe':undefined);
const common=['--disable-crash-reporter','--disable-crashpad','--disable-breakpad'];
const software=['--disable-gpu','--disable-gpu-compositing','--disable-accelerated-2d-canvas','--disable-webgl'];
const swift=['--disable-gpu-compositing','--disable-accelerated-2d-canvas','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const result={date:new Date().toISOString(),mode,host:{platform:process.platform,cpu:os.cpus()[0]?.model,logicalCores:os.cpus().length,memoryGB:Math.round(os.totalmem()/1024**3),node:process.version},method:{origin:'loopback HTTP; gzip for text, normal cache; Vercel platform scripts stubbed',scriptHash:createHash('sha256').update(fs.readFileSync(process.argv[1])).digest('hex'),frameMetric:'requestAnimationFrame callback intervals, not presented FPS',cpu:'Chrome CDP CPU slowdown; not equivalent to actual low-end hardware or thermal throttling'},inventory:[],browsers:{},routeRuns:[],componentRuns:[],networkRuns:[],memoryRuns:[],errors:[]};
const save=()=>fs.writeFileSync(path.join(out,'audit-'+mode+'.json'),JSON.stringify(result,null,2)+'\n');
const walk=n=>[n,...(n.childNodes||[]).flatMap(walk)];
const att=(n,k)=>n.attrs?.find(a=>a.name===k)?.value;
for(const route of allRoutes){
 const p=fileAt(route)||path.join(root,'404.html'),raw=fs.readFileSync(p),nodes=walk(parse(raw.toString()));
 const attrs=nodes.flatMap(n=>(n.attrs||[]).filter(a=>a.name.startsWith('data-')&&a.value.length>100).map(a=>({attribute:a.name,chars:a.value.length,owner:att(n,'id')||n.tagName}))).sort((a,b)=>b.chars-a.chars);
 result.inventory.push({route,html:raw.length,gzip:gzipSync(raw).length,brotli:brotliCompressSync(raw,{params:{}}).length,elements:nodes.filter(n=>n.tagName).length,images:nodes.filter(n=>n.tagName==='img').length,eagerImages:nodes.filter(n=>n.tagName==='img'&&att(n,'loading')!=='lazy').length,svg:nodes.filter(n=>n.tagName==='svg').length,canvas:nodes.filter(n=>n.tagName==='canvas').length,dialog:nodes.filter(n=>n.tagName==='dialog').length,disclosures:nodes.filter(n=>n.tagName==='details').length,reactIslands:nodes.filter(n=>n.tagName==='astro-island').length,largeData:attrs.slice(0,5)});
}
result.assets=fs.readdirSync(root,{recursive:true}).map(x=>path.join(root,x)).filter(x=>fs.statSync(x).isFile()).map(p=>({path:path.relative(root,p).replaceAll('\\','/'),bytes:fs.statSync(p).size})).sort((a,b)=>b.bytes-a.bytes);
const round=n=>Math.round(n*100)/100;
const stats=xs=>{const s=[...xs].sort((a,b)=>a-b);const q=p=>s.length?round(s[Math.min(s.length-1,Math.max(0,Math.ceil(s.length*p)-1))]):null;return{count:s.length,p50:q(.5),p95:q(.95),max:s.length?round(s.at(-1)):null,avg:s.length?round(s.reduce((a,b)=>a+b,0)/s.length):null,over25:s.filter(x=>x>25).length,over50:s.filter(x=>x>50).length,over100:s.filter(x=>x>100).length};};
async function launch(name,args){
 const browser=await chromium.launch({executablePath:executable,args:[...common,...args]});
 const cdp=await browser.newBrowserCDPSession();const info=await cdp.send('SystemInfo.getInfo');
 result.browsers[name]={version:browser.version(),featureStatus:info.gpu.featureStatus,devices:info.gpu.devices?.map(x=>({vendor:x.vendorString,device:x.deviceString,driver:x.driverVersion}))};
 return browser;
}
const init=()=>{
 window.__perf={lcp:[],shifts:[],tasks:[],events:[],loaf:[],csp:[]};
 const o=(type,key,format,extra={})=>{try{new PerformanceObserver(list=>{for(const e of list.getEntries())window.__perf[key].push(format(e))}).observe({type,buffered:true,...extra})}catch{}};
 o('largest-contentful-paint','lcp',e=>({time:e.startTime,size:e.size,element:e.element?.tagName+'#'+(e.element?.id||'')+'.'+(typeof e.element?.className==='string'?e.element.className:'')}));
 o('layout-shift','shifts',e=>({time:e.startTime,value:e.value,input:e.hadRecentInput,sources:e.sources?.map(s=>({node:s.node?.tagName+'#'+(s.node?.id||'')+'.'+(typeof s.node?.className==='string'?s.node.className:''),previous:s.previousRect?.toJSON(),current:s.currentRect?.toJSON()}))}));
 o('longtask','tasks',e=>({time:e.startTime,duration:e.duration}));
 o('event','events',e=>({time:e.startTime,duration:e.duration,processing:e.processingEnd-e.processingStart,interactionId:e.interactionId,name:e.name}),{durationThreshold:16});
 o('long-animation-frame','loaf',e=>({time:e.startTime,duration:e.duration,blocking:e.blockingDuration,script:e.scripts?.map(s=>({url:s.sourceURL,duration:s.duration,function:s.sourceFunctionName,forcedLayout:s.forcedStyleAndLayoutDuration})).slice(0,6)}));
 document.addEventListener('securitypolicyviolation',e=>window.__perf.csp.push({directive:e.effectiveDirective,uri:e.blockedURI}));
};
async function open(browser,{rate=4,width=1280,height=800,dpr=1,theme='light',network=false,variant='full',motion='no-preference'}={}){
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,colorScheme:theme,reducedMotion:motion,hasTouch:width<=390});
 await ctx.addInitScript(init);
 if(variant==='paused')await ctx.addInitScript(()=>localStorage.setItem('portfolio-background-paused','true'));
 if(variant==='no-webgl-check'){}
 const page=await ctx.newPage();page.setDefaultTimeout(25000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&r.request().resourceType()!=='document')errors.push('HTTP '+r.status()+' '+r.url());});
 if(variant==='no-corridor')await page.route(/\/\_astro\/CorridorBackground[^/]*\.js$/,r=>r.fulfill({status:200,contentType:'application/javascript',body:'/* diagnostic: application background module disabled */'}));
 const cdp=await ctx.newCDPSession(page);await cdp.send('Performance.enable');await cdp.send('Emulation.setCPUThrottlingRate',{rate});
 if(network){await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:200000,uploadThroughput:75000,connectionType:'cellular4g'});}
 return{page,ctx,cdp,errors};
}
async function go(env,route,variant='full'){
 const {page}=env;await page.goto(origin+route,{waitUntil:'load',timeout:60000});
 await page.evaluate(()=>document.fonts.ready);
 if(variant==='no-blur')await page.addStyleTag({content:'#corridor-blur,.readnav{backdrop-filter:none!important}#corridor-blur{display:none!important}'});
 if(variant!=='no-corridor')await page.waitForFunction(()=>document.body.hasAttribute('data-corridor-ready'),null,{timeout:20000});
 if(['grid-hidden','particles-hidden','both-hidden'].includes(variant)){
   const grids=variant!=='particles-hidden'?'#corridor-canvas{display:none!important}':'';
   const particles=variant!=='grid-hidden'?'#corridor-particles{display:none!important}':'';
   await page.addStyleTag({content:grids+particles});
 }
 await page.waitForTimeout(400);
}
async function metrics(env){const r=await env.cdp.send('Performance.getMetrics');return Object.fromEntries(r.metrics.map(m=>[m.name,m.value]));}
function delta(a,b){const ms=k=>round(((b[k]||0)-(a[k]||0))*1000);const elapsed=ms('Timestamp');return{elapsed,taskMs:ms('TaskDuration'),scriptMs:ms('ScriptDuration'),layoutMs:ms('LayoutDuration'),styleMs:ms('RecalcStyleDuration'),layoutCount:Math.round((b.LayoutCount||0)-(a.LayoutCount||0)),styleCount:Math.round((b.RecalcStyleCount||0)-(a.RecalcStyleCount||0)),mainThreadPercent:elapsed>0?round(ms('TaskDuration')/elapsed*100):null,heapMB:round((b.JSHeapUsedSize||0)/1048576)};}
async function framePhase(env,{duration=1000,scrollTo=null}={}){
 const a=await metrics(env);
 const sample=await env.page.evaluate(({duration,scrollTo})=>new Promise(resolve=>{
   const start=performance.now(),from=scrollY;let last,intervals=[];
   function loop(t){if(last!==undefined)intervals.push(t-last);last=t;
     const elapsed=t-start;
     if(scrollTo!==null)window.scrollTo(0,from+(scrollTo-from)*Math.min(1,elapsed/duration));
     if(elapsed>=duration)resolve({intervals,start,end:performance.now(),scroll:scrollY});else requestAnimationFrame(loop);
   }requestAnimationFrame(loop);
 }),{duration,scrollTo});
 const b=await metrics(env);
 const perf=await env.page.evaluate(({start,end})=>({tasks:__perf.tasks.filter(e=>e.time>=start&&e.time<=end),loaf:__perf.loaf.filter(e=>e.time>=start&&e.time<=end),csp:__perf.csp}),sample);
 return{frames:stats(sample.intervals),intervals:sample.intervals.map(round),fps:sample.intervals.length?round(1000/(sample.intervals.reduce((a,b)=>a+b,0)/sample.intervals.length)):null,...delta(a,b),scroll:round(sample.scroll),longTasks:perf.tasks.length,longTaskMax:Math.max(0,...perf.tasks.map(x=>round(x.duration))),longAnimationFrames:perf.loaf.length,loaf:perf.loaf.sort((a,b)=>b.duration-a.duration).slice(0,2)};
}
async function initial(env){
 const m=await metrics(env);
 return env.page.evaluate(({heap,taskMs,scriptMs,layoutMs,styleMs})=>{
   const nav=performance.getEntriesByType('navigation')[0],entries=performance.getEntriesByType('resource');
   const groups={};for(const e of entries){const u=new URL(e.name);const ext=u.pathname.split('.').at(-1);const k=u.pathname.startsWith('/_vercel/')?'platform-stub':ext==='js'?'js':ext==='css'?'css':/woff/.test(ext)?'font':/webp|svg|png|jpg|jpeg|avif/.test(ext)?'image':ext;const g=groups[k]??={requests:0,encoded:0,transfer:0,decoded:0};g.requests++;g.encoded+=e.encodedBodySize;g.transfer+=e.transferSize;g.decoded+=e.decodedBodySize;}
   let cls=0,session=0,first=-1,last=-1;for(const e of __perf.shifts.filter(x=>!x.input)){if(first<0||e.time-last>1000||e.time-first>5000){session=0;first=e.time;}session+=e.value;last=e.time;cls=Math.max(cls,session);}
   return{navigation:{ttfb:nav?.responseStart,domInteractive:nav?.domInteractive,dcl:nav?.domContentLoadedEventEnd,load:nav?.loadEventEnd,htmlEncoded:nav?.encodedBodySize,htmlTransfer:nav?.transferSize},fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime??null,lcp:__perf.lcp.at(-1)??null,cls,layoutShifts:__perf.shifts.filter(e=>!e.input),loadLongTasks:__perf.tasks.length,loadBlockingEstimate:__perf.tasks.reduce((n,t)=>n+Math.max(0,t.duration-50),0),heapMB:heap,taskMs,scriptMs,layoutMs,styleMs,resourceGroups:groups,requests:entries.map(e=>({path:new URL(e.name).pathname,type:e.initiatorType,encoded:e.encodedBodySize,transfer:e.transferSize,decoded:e.decodedBodySize,start:e.startTime,duration:e.duration})),csp:__perf.csp};
 },{heap:round(m.JSHeapUsedSize/1048576),taskMs:round(m.TaskDuration*1000),scriptMs:round(m.ScriptDuration*1000),layoutMs:round(m.LayoutDuration*1000),styleMs:round(m.RecalcStyleDuration*1000)});
}
async function dom(env){
 return env.page.evaluate(()=>{
   const canvas=[...document.querySelectorAll('canvas')].map(c=>({id:c.id||c.closest('.viewer,.project-workbench')?.id||'canvas',w:c.width,h:c.height,pixels:c.width*c.height,visible:!!c.getClientRects().length}));
   const imgs=[...document.images].map(i=>{const r=i.getBoundingClientRect();return{src:new URL(i.currentSrc||i.src,location.href).pathname,loading:i.loading||'default',natural:[i.naturalWidth,i.naturalHeight],display:[Math.round(r.width),Math.round(r.height)],inViewport:r.bottom>0&&r.top<innerHeight&&r.width>0&&r.height>0,loaded:i.complete&&i.naturalWidth>0};});
   const filters=[...document.querySelectorAll('*')].flatMap(e=>{const s=getComputedStyle(e);if(s.backdropFilter!=='none'||s.filter!=='none'){const r=e.getBoundingClientRect();return r.width&&r.height?[{selector:e.id||e.className?.baseVal||e.className||e.tagName,filter:s.filter,backdrop:s.backdropFilter,area:Math.round(r.width*r.height)}]:[];}return[];});
   return{elements:document.getElementsByTagName('*').length,canvas,canvasRGBABytes:canvas.reduce((n,c)=>n+c.pixels*4,0),images:imgs,filters,blur:document.querySelectorAll('.corridor-blur-zone:not([hidden])').length,scrollHeight:document.documentElement.scrollHeight,webGL:!!document.createElement('canvas').getContext('webgl2'),screen:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio}};
 });
}
async function routeRun(browser,route,opt={},bucket=result.routeRuns){
 const env=await open(browser,opt);try{
   await go(env,route,opt.variant);
   const load=await initial(env);
   const idle=await framePhase(env,{duration:900});
   const viewport=await env.page.evaluate(()=>({top:scrollY,h:innerHeight,max:document.documentElement.scrollHeight-innerHeight}));
   const scroll=await framePhase(env,{duration:1000,scrollTo:Math.min(viewport.max,viewport.top+viewport.h*1.6)});
   const details=await dom(env);
   bucket.push({route,...opt,load,idle,scroll,dom:details,errors:env.errors});
   console.log(route,opt.variant||'full',opt.rate||4,'LCP',round(load.lcp?.time||0),'idle p95',idle.frames.p95,'scroll p95',scroll.frames.p95,'tasks%',idle.mainThreadPercent,scroll.mainThreadPercent,'JS KB',round(load.resourceGroups.js?.encoded/1024||0));
 }catch(e){result.errors.push({route,opt,error:e.message});console.error('ROUTE ERROR',route,e.message);}finally{await env.ctx.close();save();}
}
async function profile(env,action){
 await env.cdp.send('Profiler.enable');await env.cdp.send('Profiler.setSamplingInterval',{interval:1000});await env.cdp.send('Profiler.start');
 let value;
 try{value=await action();}finally{
  const {profile}=await env.cdp.send('Profiler.stop');
  const nodes=new Map(profile.nodes.map(n=>[n.id,n.callFrame])),files={},functions={};
  for(let i=0;i<(profile.samples||[]).length;i++){const f=nodes.get(profile.samples[i]);const dt=(profile.timeDeltas[i]||0)/1000;const file=f?.url?new URL(f.url,origin).pathname.split('/').at(-1):f?.functionName||'native/unknown';files[file]=(files[file]||0)+dt;const key=file+':'+(f?.functionName||'(anonymous)')+':'+((f?.lineNumber||0)+1)+':'+((f?.columnNumber||0)+1);functions[key]=(functions[key]||0)+dt;}
  const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,15).map(([name,ms])=>({name,ms:round(ms)}));
  if(value)value.cpuProfile={byFile:top(files),byFunction:top(functions)};
 }
 return value;
}
async function tracePhase(env,action){
 const events=[];const on=e=>events.push(...e.value);env.cdp.on('Tracing.dataCollected',on);
 await env.cdp.send('Tracing.start',{categories:'devtools.timeline,blink.user_timing,disabled-by-default-devtools.timeline,cc,benchmark',transferMode:'ReportEvents'});
 let value;
 try{value=await action();}finally{
   const done=new Promise(resolve=>env.cdp.once('Tracing.tracingComplete',resolve));await env.cdp.send('Tracing.end');await done;env.cdp.off('Tracing.dataCollected',on);
   const totals={};const selected=/^(Paint|PaintImage|RasterTask|Layout|UpdateLayoutTree|CompositeLayers|Commit|DrawFrame|BeginFrame|FireAnimationFrame|FunctionCall|RunTask|DecodeImage|GPUTask)$/;
   for(const e of events){if(!selected.test(e.name)||e.ph!=='X')continue;const t=totals[e.name]??={count:0,totalMs:0,maxMs:0};const ms=(e.dur||0)/1000;t.count++;t.totalMs+=ms;t.maxMs=Math.max(t.maxMs,ms);}
   for(const t of Object.values(totals)){t.totalMs=round(t.totalMs);t.maxMs=round(t.maxMs);}
   if(value)value.trace={events:events.length,totals,note:'Inclusive durations across threads can overlap; do not sum as wall time.'};
 }
 return value;
}
async function clickWindow(env,locator,duration=950){
 if(!(await locator.count())||!(await locator.first().isVisible()))return null;
 await locator.first().scrollIntoViewIfNeeded();
 await env.page.waitForTimeout(120);
 const before=await env.page.evaluate(()=>performance.now()),pending=framePhase(env,{duration});
 await env.page.waitForTimeout(50);const sent=performance.now();await locator.first().click({timeout:12000});const clickWallMs=round(performance.now()-sent);
 const phase=await pending;
 const events=await env.page.evaluate(start=>__perf.events.filter(e=>e.time>=start&&e.interactionId),before);
 return{...phase,clickWallMs,interactionEvents:events,eventDurationMax:Math.max(0,...events.map(e=>e.duration))};
}
async function componentHome(browser,opt){
 const env=await open(browser,opt);try{
  await go(env,'/',opt.variant);
  const row={route:'/',...opt,sections:[],actions:[],errors:env.errors};
  for(const selector of ['#hero','#about','#recognition','#experience','#work','#impact','#stack','#writing','#recommendations','#contact','footer']){
   const target=env.page.locator(selector).first();if(!await target.count())continue;
   await target.evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));await env.page.waitForTimeout(180);
   const y=await env.page.evaluate(()=>scrollY);
   const idle=await framePhase(env,{duration:730});
   const scroll=await framePhase(env,{duration:780,scrollTo:y+Math.min(650,opt.height||800)});
   const overlays=await env.page.evaluate(()=>({blur:document.querySelectorAll('.corridor-blur-zone:not([hidden])').length,visibleCanvas:[...document.querySelectorAll('canvas')].filter(c=>{const r=c.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0&&r.width>0;}).map(c=>({id:c.id||c.closest('.viewer,.project-workbench')?.id,pixels:c.width*c.height}))}));
   row.sections.push({selector,idle,scroll,...overlays});console.log('SECTION',opt.variant||'full',selector,idle.frames.p95,scroll.frames.p95,idle.mainThreadPercent,scroll.mainThreadPercent);
  }
  for(const selector of ['#home .toggle','#experience-view .toggle','#stack-view .toggle','#writing-view .toggle','#work input[type=search]','[data-category="Research"]','[data-category="All"]','#inspect button[data-control]:not([aria-pressed=true])','#inspect [data-wb-enlarge]','#impact details:not([open]) > summary','#stack details:not([open]) > summary','[data-theme-toggle]']){
   const l=env.page.locator(selector).filter({visible:true}).first();if(!await l.count())continue;
   if(selector.includes('input')){await l.scrollIntoViewIfNeeded();const p=framePhase(env,{duration:850});await l.fill('HSBC');const x=await p;row.actions.push({selector,...x});await l.fill('');}
   else{const x=await clickWindow(env,l);if(x)row.actions.push({selector,...x});}
   if(selector.includes('enlarge'))await env.page.keyboard.press('Escape');
  }
  result.componentRuns.push(row);save();
 }catch(e){result.errors.push({phase:'component-home',opt,error:e.message});console.error(e.message);}finally{await env.ctx.close();}
}
async function componentStudy(browser,route,opt={}){
 const env=await open(browser,opt);try{
  await go(env,route,opt.variant);
  const actions=[];
  for(const sel of ['#case-view button[data-control]:not([aria-pressed=true])','#case-view [data-wb-enlarge]']){
    const action=await clickWindow(env,env.page.locator(sel).first(),850);if(action)actions.push({selector:sel,...action});
    if(sel.includes('enlarge'))await env.page.keyboard.press('Escape');
  }
  if(route==='/work/hsbc'){
    for(const panel of ['before','after']){
      const tab=env.page.locator('[data-tab='+panel+']');await tab.scrollIntoViewIfNeeded();const a=await clickWindow(env,tab,850);if(a)actions.push({selector:'tab '+panel,...a});
      const controls=env.page.locator('[data-panel='+panel+'] .zoom');for(let i=0;i<await controls.count();i++){const button=controls.nth(i);const a=await clickWindow(env,button,750);if(a){actions.push({selector:'diagram '+panel+' '+(i+1),...a});await env.page.keyboard.press('Escape');}}
    }
  }else if(route==='/research/pinns'){const a=await clickWindow(env,env.page.locator('[data-tab=enterprise]'),850);if(a)actions.push({selector:'enterprise tab',...a});}
  result.componentRuns.push({route,...opt,actions,errors:env.errors});console.log('STUDY ACTIONS',route,actions.length,actions.map(x=>x.frames.p95));save();
 }catch(e){result.errors.push({phase:'component-study',route,error:e.message});console.error('STUDY ERROR',route,e.message);}finally{await env.ctx.close();}
}
async function diagnostic(browser,variant,rate=4,route='/'){
 const env=await open(browser,{rate,variant});try{
   await go(env,route,variant);
   const idle=await profile(env,()=>framePhase(env,{duration:2400}));
   // A separate trace run avoids profiling overhead in the main measurements.
   const traced=await tracePhase(env,()=>framePhase(env,{duration:1600,scrollTo:1400}));
   const scroll=await framePhase(env,{duration:1500,scrollTo:2600});
   const details=await dom(env);
   result.componentRuns.push({route,variant,rate,diagnostic:true,idle,traced,scroll,dom:details,errors:env.errors});
   console.log('DIAGNOSTIC',variant,'idle',idle.frames.p95,idle.mainThreadPercent,'scroll',scroll.frames.p95,scroll.mainThreadPercent);save();
 }finally{await env.ctx.close();}
}
async function memory(browser){
 const env=await open(browser,{rate:1});try{
   await go(env,'/');
   async function mark(label){await env.cdp.send('HeapProfiler.collectGarbage');const m=await metrics(env);const counters=await env.cdp.send('Memory.getDOMCounters');const info=await env.page.evaluate(()=>({route:location.pathname,canvases:document.querySelectorAll('canvas').length,grid:document.querySelectorAll('#corridor-canvas').length,blur:document.querySelectorAll('.corridor-blur-zone').length}));result.memoryRuns.push({label,heapMB:round(m.JSHeapUsedSize/1048576),...counters,...info});}
   await mark('initial home after GC');
   for(let i=1;i<=4;i++){
    for(const route of ['/work/hsbc','/research/pinns','/articles/the-layer-nobody-talks-about','/']){
      await env.page.evaluate(url=>{const a=document.createElement('a');a.href=url;document.body.append(a);a.click();},origin+route);
      await env.page.waitForURL(u=>u.pathname===route);await env.page.waitForFunction(r=>document.body.dataset.route===r,route);await env.page.waitForTimeout(250);
    }
    await mark('cycle '+i+' after GC');console.log('MEMORY',result.memoryRuns.at(-1));save();
   }
 }catch(e){result.errors.push({phase:'memory',error:e.message});console.error(e.message);}finally{await env.ctx.close();}
}

async function publication(browser){
 const env=await open(browser,{rate:4,width:1280,height:800,variant:'paused'});
 try{
   await go(env,'/#paper-ncisct-2022','paused');
   await env.page.waitForSelector('#publication[open]');
   const actions=[];
   for(const sel of ['#paper-view button[data-control]:not([aria-pressed=true])','#paper-view [data-wb-enlarge]']){
     const a=await clickWindow(env,env.page.locator(sel).first(),850);if(a)actions.push({selector:sel,...a});
     if(sel.includes('enlarge'))await env.page.keyboard.press('Escape');
   }
   result.componentRuns.push({route:'/#paper-ncisct-2022',variant:'paused',rate:4,actions,errors:env.errors});
   console.log('PUBLICATION',actions.length);save();
 }catch(e){result.errors.push({phase:'publication',error:e.message});console.error(e.message);}finally{await env.ctx.close();}
}
function unionSize(ranges){const x=ranges.map(r=>[r.startOffset,r.endOffset]).sort((a,b)=>a[0]-b[0]);let size=0,end=0;for(const [a,b] of x){if(b<=end)continue;size+=b-Math.max(a,end);end=b;}return size;}
function executed(ranges){const boundaries=[...new Set(ranges.flatMap(r=>[r.startOffset,r.endOffset]))].sort((a,b)=>a-b);let used=0;
 for(let i=1;i<boundaries.length;i++){const a=boundaries[i-1],b=boundaries[i];const covering=ranges.filter(r=>r.startOffset<=a&&r.endOffset>=b).sort((x,y)=>(x.endOffset-x.startOffset)-(y.endOffset-y.startOffset));if(covering[0]?.count>0)used+=b-a;}return used;}
async function coverage(browser,route){
 const env=await open(browser,{rate:1,variant:'no-corridor'});
 try{
   const c=env.cdp,headers=new Map();
   await c.send('DOM.enable');await c.send('CSS.enable');c.on('CSS.styleSheetAdded',e=>headers.set(e.header.styleSheetId,e.header.sourceURL));
   await c.send('CSS.startRuleUsageTracking');await c.send('Profiler.enable');await c.send('Profiler.startPreciseCoverage',{callCount:true,detailed:true});
   await go(env,route,'no-corridor');await env.page.waitForTimeout(1800);
   const load=await initial(env);
   const js=(await c.send('Profiler.takePreciseCoverage')).result;
   await c.send('Profiler.stopPreciseCoverage');
   const {ruleUsage}=await c.send('CSS.stopRuleUsageTracking');
   const css=[];
   for(const [styleSheetId,url] of headers){if(!url.startsWith(origin))continue;const text=(await c.send('CSS.getStyleSheetText',{styleSheetId})).text;const ranges=ruleUsage.filter(r=>r.styleSheetId===styleSheetId&&r.used);css.push({url:new URL(url).pathname,characters:text.length,usedCharacters:unionSize(ranges)});}
   const scripts=js.filter(r=>r.url.startsWith(origin)&&r.url.includes('/_astro/')).map(r=>{const pathname=new URL(r.url).pathname,local=fileAt(pathname),ranges=r.functions.flatMap(f=>f.ranges);return{url:pathname,characters:local?fs.readFileSync(local,'utf8').length:null,executedCharacters:executed(ranges)};});
   result.componentRuns.push({route,coverage:true,variant:'no-corridor',load,css,scripts,errors:env.errors,note:'Cold navigation + 1.8 s dwell only; not evidence that unexecuted code is removable.'});console.log('COVERAGE',route,scripts.map(x=>[x.url,x.executedCharacters,x.characters]));save();
 }catch(e){result.errors.push({phase:'coverage',route,error:e.message});console.error(e.message);}finally{await env.ctx.close();}
}


async function assetSweep(browser){
 const env=await open(browser,{rate:1,width:1280,height:800,variant:'no-corridor'});
 try{
  await go(env,'/','no-corridor');await env.page.waitForTimeout(1200);
  for(const selector of ['#about','#experience','#work','#impact','#stack','#writing','#recommendations','#contact','footer']){
    const loc=env.page.locator(selector).first();if(!await loc.count())continue;
    await loc.evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));await env.page.waitForTimeout(180);
    const groups=loc.locator('details[name]:not([open])');const count=await groups.count(),all=loc.locator('details[name]');
    for(let i=0;i<await all.count();i++){const detail=all.nth(i);const summary=detail.locator('summary').first();if(!await summary.isVisible())continue;
      await detail.evaluate(el=>{el.open=true;el.scrollIntoView({block:'start',behavior:'instant'});});await env.page.waitForTimeout(80);
    }
  }
  await env.page.waitForTimeout(800);
  result.componentRuns.push({route:'/',assetSweep:true,variant:'no-corridor',load:await initial(env),dom:await dom(env),errors:env.errors});
  console.log('ASSET SWEEP completed');save();
 }catch(e){result.errors.push({phase:'asset-sweep',error:e.message});console.error(e.message);}finally{await env.ctx.close();}
}

let b;
try{
 if(run('routes')||run('components')||run('network')||run('memory')||run('layout')||run('foreground')||run('surfaces')||run('candidate-components')){
   b=await launch('software-no-webgl',software);
   if(run('routes')){for(const route of allRoutes)await routeRun(b,route,{rate:4,width:1280,height:800,theme:'light'});}
   if(mode==='candidate-components'){
      await componentHome(b,{rate:4,width:1280,height:800,theme:'light'});
      for(const route of routes.filter(r=>/^\/(work|research)\//.test(r)))await componentStudy(b,route,{rate:4,width:1280,height:800,theme:'light'});
      await publication(b);
   }
   if(run('components')){
      for(const variant of ['full','paused','no-blur','no-corridor']){try{await diagnostic(b,variant);}catch(e){result.errors.push({phase:'diagnostic',variant,error:e.message});console.error('DIAGNOSTIC ERROR',variant,e.message);save();}}
      await componentHome(b,{rate:4,width:1280,height:800,theme:'light'});
      for(const route of routes.filter(r=>/^\/(work|research)\//.test(r)))await componentStudy(b,route,{rate:4,width:1280,height:800,theme:'light'});
      await publication(b);
      await coverage(b,'/');await coverage(b,'/work/hsbc');await assetSweep(b);
      await routeRun(b,'/',{rate:1,width:1280,height:800,theme:'light',profile:'software-unthrottled'},result.componentRuns);
      await routeRun(b,'/',{rate:6,width:1366,height:768,theme:'dark'},result.componentRuns);
      await routeRun(b,'/',{rate:4,width:390,height:844,dpr:2,theme:'dark'},result.componentRuns);
   }
   if(run('surfaces')){
     for(const variant of ['grid-hidden','particles-hidden','both-hidden'])await routeRun(b,'/',{rate:4,width:1280,height:800,theme:'light',variant},result.componentRuns);
     await routeRun(b,'/',{rate:4,width:1280,height:800,theme:'light',motion:'reduce',profile:'reduced-motion'},result.componentRuns);
   }
   if(run('foreground')){
     await componentHome(b,{rate:4,width:1280,height:800,theme:'light',variant:'no-corridor'});
     for(const route of (mode==='remaining'?['/work/hsbc','/research/controla','/research/pinns']:routes.filter(r=>/^\/(work|research)\//.test(r))))await componentStudy(b,route,{rate:4,width:1280,height:800,theme:'light',variant:'no-corridor'});
   }
   if(run('network'))for(const route of ['/','/work/hsbc','/research/pinns','/articles','/articles/the-layer-nobody-talks-about'])await routeRun(b,route,{rate:4,width:1280,height:800,network:true},result.networkRuns);
   if(run('layout'))for(const route of ['/','/projects','/featured'])await routeRun(b,route,{rate:4,width:1280,height:800,theme:'light',profile:'layout-attribution'});
   if(run('memory'))await memory(b);
   await b.close();b=null;
 }
 if(run('routes')){
   b=await launch('normal',[]);for(const route of ['/','/work/hsbc','/articles/the-layer-nobody-talks-about'])await routeRun(b,route,{rate:1,width:1280,height:800,profile:'normal'});await b.close();b=null;
   b=await launch('software-swiftshader',swift);await routeRun(b,'/',{rate:4,width:1280,height:800,profile:'software-swiftshader'});await b.close();b=null;
 }
}finally{if(b)await b.close();server.close();save();console.log('Saved '+path.join(out,'audit-'+mode+'.json')+'; errors: '+result.errors.length);}
