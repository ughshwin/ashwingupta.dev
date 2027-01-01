import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {chromium} from '@playwright/test';

// Count real canvas draw completions separately from page requestAnimationFrame.
// Worker acknowledgements are CPU draw submissions, not GPU scanout timings.
const roots={original:process.env.PERF_BASELINE||'C:/workspace/ashwin-perf-baseline-20261229',choppy:process.env.PERF_CHOPPY||'C:/workspace/ashwin-perf-choppy-20261229',candidate:path.resolve('dist')};
const output=process.env.CORRIDOR_CADENCE_OUTPUT||'docs/performance-audit/corridor-cadence.json';
const gate=process.argv.includes('--gate');
const labels=process.env.CORRIDOR_LABELS?.split(',')||['candidate'];
const profiles=process.env.CORRIDOR_PROFILES?.split(',')||['accelerated','software-4x'];
const routes=process.env.CORRIDOR_ROUTES?.split(',')||['/','/articles/the-layer-nobody-talks-about'];
const exe=process.env.CHROMIUM_PATH||(process.platform==='win32'&&fs.existsSync('C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe')?'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe':undefined);
const flags=['--disable-crash-reporter','--disable-crashpad','--disable-breakpad',...(process.env.CORRIDOR_UNLIMITED_REFRESH?['--disable-frame-rate-limit','--disable-gpu-vsync']:[])];
const viewport={width:Number(process.env.CORRIDOR_WIDTH||1280),height:Number(process.env.CORRIDOR_HEIGHT||800)};
const dpr=Number(process.env.CORRIDOR_DPR||1);
const software=['--disable-gpu','--disable-gpu-compositing','--disable-accelerated-2d-canvas','--disable-webgl'];
const mime={'.html':'text/html;charset=utf-8','.js':'application/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.json':'application/json'};
async function serve(root){root=path.resolve(root);const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(u.pathname.startsWith('/_vercel/')){res.writeHead(200,{'Content-Type':'application/javascript'});return res.end('/* telemetry fixture */');}let file=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');if(!fs.existsSync(file)){res.writeHead(404);return res.end();}res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(fs.readFileSync(file));});await new Promise(r=>server.listen(0,'127.0.0.1',r));return {url:'http://127.0.0.1:'+server.address().port,close:()=>server.close()};}
function instrument(){
 const events=window.__corridorAudit={draws:[],blurs:[]};
 const WorkerBase=window.Worker;
 window.Worker=class extends WorkerBase{
  constructor(...args){super(...args);this.sent=new Map();this.addEventListener('message',({data})=>{if(data?.type==='presented'||data?.type==='blur-presented'){const now=performance.now(),sent=this.sent.get(data.sequence);this.sent.delete(data.sequence);(data.type==='blur-presented'?events.blurs:events.draws).push({now,grid:data.grid,particles:data.particles,blur:data.blur,elapsed:data.elapsed,drawTimes:data.drawTimes,latency:sent===undefined?undefined:now-sent});}});}
  postMessage(data,...args){if(data?.type==='frame'||data?.type==='blur-frame'){this.sent.set(data.sequence,performance.now());data.frame.measure=true;}return super.postMessage(data,...args);}
 };
 // Original/native fallback uses direct Canvas2D. Count each logical paint
 // once, deduplicating separate theme-band clear operations within an rAF.
 const clear=CanvasRenderingContext2D.prototype.clearRect,raf=requestAnimationFrame.bind(window);let tick=-1,previous=-2;
 window.requestAnimationFrame=cb=>raf(t=>{tick=t;return cb(t);});
 CanvasRenderingContext2D.prototype.clearRect=function(...args){if(this.canvas.id==='corridor-particles'&&tick!==previous){previous=tick;events.draws.push({now:performance.now(),particles:true,grid:undefined});}return clear.apply(this,args);};
}
const round=n=>Math.round(n*100)/100;
const summary=times=>{const intervals=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);return {count:times.length,fps:round(intervals.length?1000*intervals.length/(times.at(-1)-times[0]):0),p95:round(intervals[Math.ceil(intervals.length*.95)-1]||0),max:round(intervals.at(-1)||0)};};
async function phase(page,name,duration=1800){return page.evaluate(async({name,duration})=>{const start=performance.now(),from=scrollY,target=Math.min(from+innerHeight*1.6,document.documentElement.scrollHeight-innerHeight),frames=[];return new Promise(resolve=>{function loop(t){frames.push(t);const progress=Math.min(1,(t-start)/duration);if(name==='scroll')scrollTo(0,from+(target-from)*progress);if(name==='pointer')dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',clientX:innerWidth*(.2+.6*progress),clientY:innerHeight*.4,bubbles:true}));if(t-start>=duration){const end=performance.now();resolve({frames,draws:__corridorAudit.draws.filter(d=>d.now>=start&&d.now<=end),blurs:__corridorAudit.blurs.filter(d=>d.now>=start&&d.now<=end),elapsed:end-start,backend:document.body.dataset.corridorBackend||'original',composite:document.body.dataset.corridorComposite||'native'});}else requestAnimationFrame(loop);}requestAnimationFrame(loop);});},{name,duration});}
const results={date:new Date().toISOString(),notes:'Canvas draw completion counts, not physical monitor scanout; local test assets; page callback cadence measured separately.',rows:[]};
const save=()=>{fs.writeFileSync(output,JSON.stringify(results,null,2)+'\n');};
for(const profile of profiles){const browser=await chromium.launch({executablePath:exe,args:[...flags,...(profile.startsWith('software')?software:[])]});try{for(const label of labels){const server=await serve(roots[label]);try{for(const route of routes){const ctx=await browser.newContext({viewport,deviceScaleFactor:dpr,colorScheme:'light',reducedMotion:'no-preference'});const page=await ctx.newPage();let errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(instrument);const cdp=await ctx.newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:profile==='software-4x'?4:1});await cdp.send('Performance.enable');try{await page.goto(server.url+route,{waitUntil:'load'});await page.waitForSelector('body[data-corridor-ready]');await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(1000);for(const name of ['idle','scroll','pointer']){const before=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));const raw=await phase(page,name);const after=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));const dust=raw.draws.filter(x=>x.particles),grid=raw.draws.filter(x=>x.grid),elapsed=raw.elapsed;const row={label,profile,route,name,viewport,dpr,backend:raw.backend,composite:raw.composite,raf:summary(raw.frames),particles:summary(dust.map(x=>x.now)),grid:summary(grid.map(x=>x.now)),blur:summary(raw.blurs.filter(x=>x.blur).map(x=>x.now)),blurWorkerMs:round(raw.blurs.reduce((n,x)=>n+(x.elapsed||0),0)/Math.max(1,raw.blurs.length)),workerDrawMs:round(raw.draws.reduce((n,x)=>n+(x.elapsed||0),0)/Math.max(1,raw.draws.length)),drawStages:Object.fromEntries(['grid','composite','particles'].map(k=>[k,round(raw.draws.reduce((n,x)=>n+(x.drawTimes?.[k]||0),0)/Math.max(1,raw.draws.length))])),workerLatencyMs:round(raw.draws.reduce((n,x)=>n+(x.latency||0),0)/Math.max(1,raw.draws.length)),mainTaskPct:round(100*(after.TaskDuration-before.TaskDuration)/(after.Timestamp-before.Timestamp)),elapsed:round(elapsed),errors};results.rows.push(row);console.log(label,profile,route,name,'rAF',row.raf.fps,'dust',row.particles.fps,'grid',row.grid.fps,'blur',row.blur.fps,'p95',row.particles.p95,'draw',row.workerDrawMs,'latency',row.workerLatencyMs,'task%',row.mainTaskPct,raw.composite,row.drawStages);save();}assert.deepEqual(errors,[]);}finally{await ctx.close();}}}finally{server.close();}}}finally{await browser.close();}}

if(gate){
 for(const r of results.rows){
  const label=[r.profile,r.route,r.name].join(' ');
  // Compare draws to available display callbacks rather than a fixed 60Hz.
  if(r.name==='idle') {assert.ok(r.particles.fps>=.78*r.raf.fps,label+' ambient cadence regressed'); assert.ok(r.particles.p95<=Math.max(45,r.raf.p95*2.5),label+' ambient frame gaps regressed');}
  if(r.composite==='native'&&r.name!=='idle') assert.ok(r.particles.fps>=.72*r.raf.fps,label+' native motion cadence regressed');
  if(r.profile==='software-4x'){
   assert.ok(r.raf.fps>=35,label+' foreground cadence regressed');
   if(r.name!=='idle'){const floor=Math.max(8,r.raf.fps*.15);assert.ok(r.particles.fps>=floor&&r.grid.fps>=floor,label+' software motion canvas redraw cadence regressed');}
  }
  assert.deepEqual(r.errors,[],label+' runtime error');
 }
 console.log('Independent canvas cadence and foreground pacing gate passed.');
}
