import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { projects } from './portfolio-data.mjs';

const dist=path.resolve('dist'), origin='https://consistency.test';
const order=JSON.parse(fs.readFileSync('src/content/portfolio/instruments.json','utf8')).map(p=>p.id);
const transparent='rgba(0, 0, 0, 0)';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const errors=[];
const out=path.resolve('docs/whole-site/consistency-audit');
fs.mkdirSync(out,{recursive:true});
async function pageFor(width,theme,javaScriptEnabled=true){
  const page=await browser.newPage({viewport:{width,height:844},colorScheme:theme,reducedMotion:'reduce',javaScriptEnabled,hasTouch:width===390});
  page.setDefaultTimeout(8000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin)return route.abort();
    let f=path.resolve(dist,'.'+decodeURIComponent(url.pathname));
    if(f!==dist&&!f.startsWith(dist+path.sep))return route.abort();
    if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
    return fs.existsSync(f)?route.fulfill({path:f}):route.abort();
  });
  return page;
}
const expectCount=(page,n)=>page.waitForFunction(n=>document.querySelector('#count').textContent.trim()===n+' project'+(n===1?'':'s'),n);
// Measure the reader controls over the composed corridor and scrolled content,
// rather than treating a transparent surface as an opaque theme token.
const luminance=rgb=>rgb.map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;}).reduce((sum,x,i)=>sum+x*[.2126,.7152,.0722][i],0);
async function navContrast(page){
  const nav=page.locator('.readnav:visible');
  const boxes=await nav.evaluate(el=>[...el.querySelectorAll('a,#position,[data-paper-position],button')].filter(e=>e.checkVisibility()).flatMap(e=>{
    const range=document.createRange();range.selectNodeContents(e);
    const r=range.getBoundingClientRect(),fg=getComputedStyle(e).color.match(/\d+(?:\.\d+)?/g).slice(0,3).map(Number);
    return r.width&&r.height?[{text:e.textContent.trim(),fg,x:Math.ceil(r.left),y:Math.ceil(r.top),right:Math.floor(r.right),bottom:Math.floor(r.bottom)}]:[];
  }));
  const mask=await page.addStyleTag({content:'.readnav .shell>*{visibility:hidden!important}'});
  const {data,info}=await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({resolveWithObject:true});
  await mask.evaluate(el=>el.remove());
  for(const b of boxes){
    let minimum=21;const f=luminance(b.fg);
    for(let y=Math.max(0,b.y);y<Math.min(b.bottom,info.height);y++)for(let x=Math.max(0,b.x);x<Math.min(b.right,info.width);x++){
      const i=(y*info.width+x)*3,bg=luminance([...data.subarray(i,i+3)]);
      minimum=Math.min(minimum,(Math.max(f,bg)+.05)/(Math.min(f,bg)+.05));
    }
    assert.ok(minimum>=4.5,'Reader navigation contrast below AA: '+b.text+' '+minimum.toFixed(2));
  }
}
async function checkNav(page,id,theme){
  const nav=page.locator('.readnav');
  const top=await nav.evaluate(nav=>({background:getComputedStyle(nav).backgroundColor,blur:getComputedStyle(nav).backdropFilter,rect:nav.getBoundingClientRect().toJSON()}));
  assert.equal(top.background,transparent,id+' no opaque navigation in '+theme);
  assert.equal(top.blur,'none',id+' visible corridor at the top');
  assert.equal(await nav.locator('#position').textContent(),(order.indexOf(id)+1)+' / '+order.length);
  assert.equal(await nav.locator('#back').textContent(),'Back to projects');
  assert.ok((await nav.locator('#back').getAttribute('href')).endsWith('#project-'+id));
  const bounds=await nav.evaluate(el=>[...el.querySelector('.shell').children].filter(n=>!n.hidden).map(e=>e.getBoundingClientRect().toJSON()));
  assert.ok(bounds.every((b,i)=>b.left>=0&&b.right<=page.viewportSize().width+.5&&(!i||bounds[i-1].right<=b.left+.5)),id+' controls fit');
  await page.evaluate(()=>scrollTo({top:350,behavior:'instant'}));
  await page.waitForFunction(()=>document.querySelector('.readnav').hasAttribute('data-stuck'));
  const sticky=await nav.evaluate(el=>({background:getComputedStyle(el).backgroundColor,blur:getComputedStyle(el).backdropFilter,top:el.getBoundingClientRect().top}));
  assert.match(sticky.background,/\/ 0\.42\)$/,'Sticky reader is translucent rather than opaque');assert.equal(sticky.blur,'blur(18px)');assert.ok(Math.abs(sticky.top)<1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,id+' no horizontal page overflow');
}
try{
  for(const width of [390,1280])for(const theme of ['light','dark']){
    const page=await pageFor(width,theme);
    await page.goto(origin+'/');
    await page.waitForSelector('#inspect.ready',{state:'attached'});
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(await page.locator('#work-title').textContent(),'Projects');
    await expectCount(page,order.length);
    for(const id of order){
      const project=projects.entries[id];
      const row=page.locator('#project-'+id);
      assert.equal(await row.locator('strong').textContent(),project.shortName??project.displayName);
    }
    await page.locator('#work').evaluate(e=>e.scrollIntoView({block:'start'}));
    await page.screenshot({path:path.join(out,'catalogue-'+theme+'-'+width+'.png')});
    for(const id of order){
      const project=projects.entries[id];
      if(!project.href.startsWith('/'))continue;
      await page.goto(origin+project.href);
      await page.waitForSelector('#case-view.ready',{state:'attached'});
      await page.waitForFunction(()=>document.body.hasAttribute('data-corridor-ready'));
      await page.evaluate(()=>document.fonts.ready);
      // The reader's initialization may scroll only if a section hash is given.
      await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
      if(id==='hsbc-voice'){
        assert.equal(await page.locator('h1').textContent(),project.title);
        await page.screenshot({path:path.join(out,'reader-'+theme+'-'+width+'.png')});
        await navContrast(page);
      }
      await checkNav(page,id,theme);
      if(id==='hsbc-voice'){
        await page.screenshot({path:path.join(out,'reader-scrolled-'+theme+'-'+width+'.png')});
        await navContrast(page);
        for(const top of [800,1400]){
          await page.evaluate(top=>scrollTo({top,behavior:'instant'}),top);
          await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
          await navContrast(page);
        }
      }
    }
    await page.goto(origin+'/work/hsbc');
    await page.waitForSelector('#case-view.ready',{state:'attached'});
    // Paper is part of the complete sequence, including the wraparound.
    await page.waitForFunction(()=>document.querySelector('.readnav [rel=prev]').hash==='#paper-ncisct-2022');
    await page.locator('.readnav [rel=prev]').click();
    await page.waitForSelector('#publication[open]');
    assert.equal(await page.locator('[data-paper-position]').textContent(),order.length+' / '+order.length);
    assert.equal(await page.locator('[data-close-paper]').textContent(),'Back to projects');
    assert.equal(await page.locator('#publication').evaluate(el=>getComputedStyle(el).backgroundColor),transparent,'Paper reader shares the corridor');
    await page.waitForFunction(()=>document.body.hasAttribute('data-corridor-ready'));
    await page.screenshot({path:path.join(out,'paper-'+theme+'-'+width+'.png')});
    const paperToggle=page.locator('#publication [data-theme-toggle]');
    await paperToggle.click();
    assert.equal(await page.locator('html').getAttribute('data-theme'),theme==='light'?'dark':'light');
    await paperToggle.click();
    await page.locator('#publication [rel=next]').click();
    await page.waitForURL(origin+'/work/hsbc');
    await page.locator('#back').click();
    await page.waitForSelector('#inspect.ready',{state:'attached'});
    const search=page.locator('#work input[type=search]');
    for(const query of ['Conversational AI','Voice AI','Prismforce','NCISCT 2022']){
      await search.fill(query);
      await expectCount(page,1);
    }
    await search.fill('Conversational AI');
    await page.locator('#project-hsbc-voice').click();
    await page.waitForFunction(()=>document.querySelector('#position')?.textContent==='1 / 1');
    assert.ok(await page.locator('.readnav [rel=prev]').isHidden());
    assert.ok(await page.locator('.readnav [rel=next]').isHidden());
    await page.locator('#back').click();
    await page.waitForSelector('#inspect.ready',{state:'attached'});
    assert.equal(await search.inputValue(),'Conversational AI');
    await expectCount(page,1);
    await page.goto(origin+'/articles');
    assert.equal(await page.locator('h1').textContent(),'Writing');
    await page.locator('.article-card').first().click();
    await page.waitForURL(url=>url.pathname.startsWith('/articles/'));
    await page.waitForFunction(()=>document.querySelector('.back-link')?.textContent.includes('Back to writing'));
    assert.match(await page.locator('.back-link').textContent(),/Back to writing/);
    await page.locator('.back-link').click();
    await page.waitForURL(origin+'/articles');
    await page.locator('.back-link').click();
    await page.waitForURL(origin+'/#writing');
    await page.close();
    console.log(width+'px '+theme+': all 12 reader headers, project labels, paper sequence, filtered return and writing links passed.');
  }
  const plain=await pageFor(390,'light',false);
  await plain.goto(origin+'/work/hsbc');
  assert.equal(await plain.locator('#position').textContent(),'1 / '+order.length);
  assert.equal(await plain.locator('.readnav [rel=prev]').getAttribute('href'),projects.entries['ncisct-2022'].href);
  assert.equal(await plain.locator('#back').getAttribute('href'),'/#project-hsbc-voice');
  await plain.close();
  assert.deepEqual(errors,[]);
  console.log('No-JavaScript reader sequence and return target verified.');
}finally{await browser.close();}
