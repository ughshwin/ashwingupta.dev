import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const dist=path.resolve('dist'),origin='https://impact.test';
const out=path.resolve('docs/whole-site/impact-instrument-renders');
const content=JSON.parse(fs.readFileSync('src/content/portfolio/impact.json','utf8'));
const areas=content.order;
fs.mkdirSync(out,{recursive:true});
for(const area of ['overview',...areas]){
  const file=path.join(dist,'instruments','impact',area+'.webp');
  const image=await sharp(file).metadata();
  assert.equal(image.width,960);
  assert.equal(image.height,740);
  assert.equal(image.hasAlpha,true);
  assert.ok(fs.statSync(file).size<70_000,'Keep each transparent render lightweight: '+area);
}

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--disable-crash-reporter','--disable-breakpad']});
const errors=[];
async function open(width,theme,js){
  const page=await browser.newPage({viewport:{width,height:900},colorScheme:theme,
    hasTouch:width<=680,reducedMotion:'reduce',javaScriptEnabled:js});
  page.setDefaultTimeout(7000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.origin!==origin)return r.abort();
    let f=path.resolve(dist,'.'+decodeURIComponent(u.pathname));
    if(f!==dist&&!f.startsWith(dist+path.sep))return r.abort();
    if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
    return fs.existsSync(f)?r.fulfill({path:f}):r.abort();
  });
  await page.goto(origin+(js?'/impact/':'/#impact'));
  await page.evaluate(()=>document.fonts.ready);
  return page;
}
async function checkFigure(page,area,mobile){
  const root=page.locator('#impact');
  const selected=root.locator(mobile
    ? 'details[data-impact-results="'+area+'"][open] .impact-instrument-inline'
    : '.impact-instrument-desktop');
  const figure=selected.locator('[data-impact-visual="'+area+'"]');
  assert.ok(await figure.isVisible(),area+' should be visible');
  await figure.scrollIntoViewIfNeeded();
  await figure.locator('img').evaluate(img=>img.decode());
  assert.equal(await figure.locator('img').evaluate(img=>img.naturalWidth),960);
  assert.ok((await figure.locator('figcaption').textContent()).trim().length>10);
  const bounds=await figure.evaluate(e=>({rect:e.getBoundingClientRect().toJSON(),width:innerWidth,
    contentWidth:e.scrollWidth,clientWidth:e.clientWidth}));
  assert.ok(bounds.rect.x>=0&&bounds.rect.right<=bounds.width+.5&&bounds.contentWidth<=bounds.clientWidth+1,'Illustration fits: '+JSON.stringify(bounds));
  assert.equal(await root.locator(mobile?'.impact-instrument-desktop:visible':'.impact-instrument-inline:visible').count(),0);
  if(!mobile)assert.equal(await selected.locator('figure:visible').count(),1);
  return figure;
}
try{
  for(const [width,theme,js] of [[1280,'light',true],[1280,'dark',true],[390,'light',true],[390,'dark',true],[820,'light',true],[1280,'light',false],[390,'light',false]]){
    const mobile=width<=680,page=await open(width,theme,js);
    const root=page.locator('#impact'),details=root.locator('details[data-impact-results]');
    assert.deepEqual(await details.evaluateAll(nodes=>nodes.map(n=>n.dataset.impactResults)),areas);
    for(const area of areas){
      const group=root.locator('details[data-impact-results="'+area+'"]');
      // Keep every original ledger record and its value in its owning area.
      assert.equal(await group.locator('.ledger-record').count(),content.entries.filter(m=>m.category===area).length);
      if(!await group.evaluate(e=>e.open))await group.locator('summary').press('Enter');
      assert.equal(await root.locator('details[open]').count(),1);
      const figure=await checkFigure(page,area,mobile);
      if(js&&[1280,390].includes(width)){
        await figure.screenshot({path:path.join(out,area+'-'+theme+'-'+width+'.png')});
        if(area==='scale'){
          await root.locator('.section-head').evaluate(e=>e.scrollIntoView({block:'start'}));
          await page.screenshot({path:path.join(out,'section-'+theme+'-'+width+'.png')});
        }
      }
    }
    await details.last().locator('summary').press('Enter');
    assert.equal(await root.locator('details[open]').count(),0);
    if(!mobile)await checkFigure(page,'overview',false);
    assert.ok(await root.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'No section horizontal overflow');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No page horizontal overflow');
    await page.close();
    console.log(`Impact verified at ${width}px, ${theme}, JavaScript ${js?'on':'off'}`);
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
console.log('All seven impact heads, ledger disclosures, assets, responsive placement, keyboard and no-JS fallback verified.');
