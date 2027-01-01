import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';
const url=new URL('Engineering-Instruments.html',import.meta.url);
const root=new URL('./',import.meta.url);
const browser=await chromium.launch({headless:true,executablePath:process.env.PREVIEW_BROWSER || 'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe'});
try{
 for(const width of [1440,390]){
 const page=await browser.newPage({viewport:{width,height:width===1440?1000:844},reducedMotion:'reduce',deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url.href);await page.evaluate(()=>document.fonts.ready);await page.waitForFunction(()=>document.fonts.check('16px Geist')&&document.querySelector('#hsbc-capacity').textContent.includes('160'));
 const check=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow');
 const save=async name=>{await check();await page.screenshot({path:fileURLToPath(new URL(name+'-'+width+'.png',root)),fullPage:true});};
 await save('HSBC-refactored-dark');
 const after=await page.locator('#hsbc-canvas').evaluate(c=>c.toDataURL());
 await page.locator('[data-arch=before]').click();assert.equal(await page.locator('#hsbc-capacity').textContent(),'20');
 assert.notEqual(await page.locator('#hsbc-canvas').evaluate(c=>c.toDataURL()),after);await save('HSBC-original-dark');
 await page.locator('[data-stage="3"]').click();assert.match(await page.locator('#hsbc-result').textContent(),/MTTR/);
 await page.locator('[data-project=controla]').click();await page.locator('#task').selectOption('reason');await page.locator('[data-vram="16"]').click();assert.match(await page.locator('#routing-decision').textContent(),/Large text/);await save('Controla-routing-dark');
 await page.locator('#task').selectOption('speech');await page.locator('[data-vram="4"]').click();assert.match(await page.locator('#routing-decision').textContent(),/queue/);
 await page.locator('[data-project=scholaros]').click();const a=await page.locator('#scholaros-canvas').evaluate(c=>c.toDataURL());await page.locator('[data-claim="1"]').click();assert.notEqual(await page.locator('#scholaros-canvas').evaluate(c=>c.toDataURL()),a);
 await page.locator('[data-research=conflict]').click();assert.match(await page.locator('#scholar-result').textContent(),/Polarity disagreement/);await save('ScholarOS-conflict-dark');
 await page.locator('#theme').click();assert.equal(await page.locator('html').getAttribute('data-theme'),'light');await save('ScholarOS-conflict-light');
 await page.locator('[data-project=hsbc]').click();await page.locator('[data-arch=after]').click();await page.locator('[data-stage="1"]').click();await save('HSBC-refactored-light');
 assert.deepEqual(errors,[]);await page.close();console.log('Verified all three instruments at '+width+'px');
 }
}finally{await browser.close()}
