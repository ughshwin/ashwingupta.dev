import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {chromium} from '@playwright/test';import {securityHeaders} from './verify-release.mjs';import {sitemapUrls} from './discovery-contract.mjs';import {profile} from './portfolio-data.mjs';
const origin='https://release.test',root=path.resolve('dist'),headers=securityHeaders();
const routes=sitemapUrls(fs.readFileSync('dist/sitemap-0.xml','utf8')).map(u=>new URL(u).pathname);
const aliases=Object.keys(JSON.parse(fs.readFileSync('src/content/portfolio/section-titles.json','utf8'))).map(x=>'/'+x);
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.pdf':'application/pdf','.json':'application/json','.xml':'application/xml','.txt':'text/plain'};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-crash-reporter','--disable-crashpad','--disable-breakpad']});
let checks=0;const bad=[];
async function open(width,theme,js=true){
 const page=await browser.newPage({viewport:{width,height:900},colorScheme:theme,javaScriptEnabled:js,reducedMotion:'reduce',hasTouch:width===390});
 page.setDefaultTimeout(15000);
 page.on('pageerror',err=>bad.push(page.url()+': '+err.stack));
 await page.addInitScript(()=>{window.__releaseViolations=[];document.addEventListener('securitypolicyviolation',e=>window.__releaseViolations.push({directive:e.effectiveDirective,uri:e.blockedURI}));});
 await page.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin==='https://www.kaggle.com'&&u.pathname.startsWith('/api/'))bad.push('Parked Kaggle API was requested: '+u.href);
   if(u.origin!==origin){if(u.href===profile.socials.kaggle&&r.request().isNavigationRequest())return r.fulfill({status:200,contentType:'text/plain',body:'Intercepted external navigation'});return r.abort();}
   // Vercel injects these endpoints at hosting, not in dist. Their delivery is checked live.
   if(u.pathname.startsWith('/_vercel/'))return r.fulfill({status:200,contentType:'application/javascript',body:''});
   let f=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(f!==root&&!f.startsWith(root+path.sep))return r.abort();
   if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
   if(!fs.existsSync(f)){if(r.request().resourceType()!=='document')bad.push('Missing local '+u.pathname+' from '+page.url());return r.fulfill({status:404,path:path.join(root,'404.html'),headers:{...headers,'content-type':mime['.html']}});}
   return r.fulfill({path:f,headers:{...headers,'content-type':mime[path.extname(f)]||'application/octet-stream'}});
 });
 return page;
}
try{
 for(const [width,theme] of [[1440,'light'],[390,'dark']]){
   const page=await open(width,theme);
   for(const p of [...routes,...aliases,'/intentionally-missing-release-route']){
     const res=await page.goto(origin+p);assert.equal(res.status(),p.includes('intentionally-missing')?404:200,p);
     await page.locator('main h1, [role=main] h1').first().waitFor({state:'visible'});
     await page.evaluate(()=>document.fonts.ready);
     if(await page.locator('#corridor-canvas').count()){await page.waitForSelector('body[data-corridor-ready]');assert.ok(await page.locator('#corridor-particles').isVisible());}
     if(p==='/work/hsbc'){assert.equal(await page.locator('.document .mermaid svg').count(),8);await page.locator('[data-tab=after]').click();await page.locator('[data-panel=after] .mermaid svg').first().waitFor({state:'visible'});}
     const violations=await page.evaluate(()=>window.__releaseViolations);assert.deepEqual(violations,[],p+' CSP violations');
     if(p==='/contact'){const contact=page.locator('#contact a').filter({hasText:'Kaggle'});assert.equal(await contact.count(),1);assert.equal(await contact.getAttribute('href'),profile.socials.kaggle);const [request]=await Promise.all([page.waitForRequest(r=>r.url()===profile.socials.kaggle),contact.click()]);assert.equal(request.url(),profile.socials.kaggle);}
     checks++;
   }
   await page.close();console.log(width+'px '+theme+': all '+routes.length+' canonical pages, '+aliases.length+' aliases, 404 and CSP verified.');
 }
 const persistent=await open(1280,'light');
 const telemetryPaths=new Set();persistent.on('request',r=>{const p=new URL(r.url()).pathname;if(p.startsWith('/_vercel/'))telemetryPaths.add(p);});
 await persistent.goto(origin);await persistent.waitForSelector('#home.ready');
 for(const [id,route] of [['hsbc-voice','/work/hsbc'],['pinns','/research/pinns']]){
   await Promise.all([persistent.waitForURL(u=>u.pathname===route),persistent.locator('#project-'+id).click()]);
   await persistent.waitForFunction(path=>document.body.dataset.route===path,route);await persistent.waitForSelector('#case-view.ready');
   const tab=id==='pinns'?'enterprise':'after';await persistent.locator('[data-tab='+tab+']').click();await persistent.locator('[data-panel='+tab+'].active').waitFor({state:'visible'});
   assert.deepEqual(await persistent.evaluate(()=>window.__releaseViolations),[],route+' persistent navigation CSP');
   await Promise.all([persistent.waitForURL(u=>u.pathname==='/'),persistent.locator('#back').click()]);await persistent.waitForSelector('#home.ready');
 }
 assert.ok(telemetryPaths.has('/_vercel/insights/script.js')&&telemetryPaths.has('/_vercel/speed-insights/script.js'),'Both native telemetry integrations requested');
 await persistent.close();
 const nojs=await open(390,'light',false);
 await nojs.goto(origin+'/work/hsbc');assert.equal(await nojs.locator('.document .mermaid svg').count(),8);assert.equal(await nojs.locator('[data-panel=after] .mermaid svg').first().isVisible(),true,'After diagram available without JS');
 await nojs.goto(origin+'/contact');assert.equal(await nojs.locator('#contact a[href="'+profile.socials.kaggle+'"]').count(),1);
 await nojs.close();assert.deepEqual(bad,[]);console.log(checks+' browser document checks; no-JS static diagrams and direct Kaggle contact URL verified.');
}finally{await browser.close();}
