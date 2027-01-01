import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const out=path.resolve('docs/whole-site/home-refinements'),dist=path.resolve('dist'),origin='https://home-refinements.test';
fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const records=[],errors=[];
const expected=['hero','about','experience','work','impact','stack','writing','recommendations','contact'];
const transparent='rgba(0, 0, 0, 0)';
async function recognitionLayout(page,{allowWrappedHeading=false}={}){
  const layout=await page.locator('#recognition').evaluate(e=>{
    const h=e.querySelector('h3'),control=e.querySelector('[data-awards-motion]'),award=e.querySelector('.achievement');
    const section=e.getBoundingClientRect(),heading=h.getBoundingClientRect(),button=control.getBoundingClientRect();
    const items=[...e.querySelectorAll('[data-achievement]')].map(item=>{
      const title=item.querySelector('strong'),date=item.querySelector('small'),description=item.querySelector('p'),r=item.getBoundingClientRect();
      const t=title.getBoundingClientRect(),d=date.getBoundingClientRect(),p=description.getBoundingClientRect();
      const logos=[...item.querySelectorAll('img')].map(img=>{const b=img.getBoundingClientRect();return {top:b.top,bottom:b.bottom,left:b.left,right:b.right,width:b.width,height:b.height,fit:getComputedStyle(img).objectFit};});
      return {id:item.dataset.achievement,logos,width:r.width,copyWidth:Math.max(t.width,d.width,p.width),titleOffset:t.left-r.left,dateOffset:d.left-r.left,descriptionOffset:p.left-r.left,singleLine:t.height<=28.5&&getComputedStyle(title).whiteSpace==='nowrap',titleTop:t.top,dateTop:d.top,dateBottom:d.bottom,descriptionTop:p.top,textBottom:p.bottom,copyLeft:t.left};
    });
    return {centerOffset:Math.abs(heading.left+heading.width/2-section.left-section.width/2),headingSize:parseFloat(getComputedStyle(h).fontSize),headingSingleLine:heading.height<=parseFloat(getComputedStyle(h).lineHeight)+1,titleSize:parseFloat(getComputedStyle(award.querySelector('strong')).fontSize),bodySize:parseFloat(getComputedStyle(award.querySelector('p')).fontSize),dateSize:parseFloat(getComputedStyle(award.querySelector('small')).fontSize),gap:parseFloat(getComputedStyle(award.parentElement).gap),items,controlClear:!control.checkVisibility()||button.left>=heading.right,headingFits:heading.left>=section.left&&heading.right<=section.right};
  });
  assert.ok(layout.centerOffset<=.5&&layout.headingFits&&layout.controlClear,'recognition heading is centered independently of the motion button: '+JSON.stringify(layout));
  assert.equal(layout.headingSize,12,'compact, legible dev-style label');
  assert.ok(layout.headingSingleLine||allowWrappedHeading,'dev-style heading stays on one line at tested widths');
  assert.equal(layout.titleSize,16);
  assert.equal(layout.bodySize,12);assert.equal(layout.dateSize,11);
  assert.ok(new Set(layout.items.map(i=>i.width)).size>1,'intrinsic-width award items');
  for(const i of layout.items){
    assert.equal(i.logos.length,i.id==='think-customer'?2:1);
    assert.ok(i.singleLine&&Math.abs(i.titleOffset-i.dateOffset)<.5&&Math.abs(i.titleOffset-i.descriptionOffset)<.5,'all text shares one left edge: '+i.id);
    assert.ok(Math.abs(i.logos[0].top-i.titleTop)<.5&&Math.abs(i.logos.at(-1).bottom-i.dateBottom)<.5&&i.dateBottom<i.descriptionTop,'marks span title and date, not the description: '+JSON.stringify(i));
    assert.ok(Math.abs(i.width-i.copyWidth-63)<.5,'bounded 49px logo column with aligned text: '+JSON.stringify(i));
    for(const logo of i.logos)assert.ok(logo.right<=i.copyLeft-13.5&&Math.abs(logo.width-49)<.5&&logo.fit==='contain','bounded mark with undistorted artwork: '+JSON.stringify(i));
    if(i.logos.length===2){
      const [a,b]=i.logos;
      assert.ok(Math.abs(b.top-a.bottom-4)<.5&&Math.abs(a.height-b.height)<.5&&Math.abs((a.left+a.right-b.left-b.right)/2)<.5,'Pat on Back marks stack on one centerline');
    }
  }
  for(const key of ['titleTop','dateTop','descriptionTop'])assert.ok(layout.items.every(i=>Math.abs(i[key]-layout.items[0][key])<.5),key+' aligned across every award');
  assert.equal(layout.gap,80,'dev-scale horizontal spacing');
  return layout;
}

async function skillLayout(page,width){
  const groups=page.locator('#stack .native-skill-category'),records=[];
  assert.equal(await groups.count(),7);
  for(let i=0;i<await groups.count();i++){
    const group=groups.nth(i);
    if(!await group.evaluate(e=>e.open))await group.locator('summary').press('Enter');
    assert.equal(await page.locator('#stack details[open]').count(),1,'one skill category open');
    const info=await group.evaluate(e=>{
      const grid=e.querySelector('.skill-grid'),box=grid.getBoundingClientRect(),summary=e.querySelector('summary').getBoundingClientRect();
      return {label:e.querySelector('summary').textContent,width:box.width,summaryBottom:summary.bottom,rowGap:parseFloat(getComputedStyle(grid).rowGap),columnGap:parseFloat(getComputedStyle(grid).columnGap),tiles:[...grid.children].map(tile=>{
        const t=tile.getBoundingClientRect(),marks=tile.querySelector('.marks'),m=marks.getBoundingClientRect(),c=tile.querySelector('.technology-copy').getBoundingClientRect(),icons=[...marks.querySelectorAll('img')].map(img=>img.getBoundingClientRect().toJSON());
        return {tile:t.toJSON(),marks:m.toJSON(),copy:c.toJSON(),icons,centered:getComputedStyle(tile).textAlign==='center',overflow:tile.scrollWidth-tile.clientWidth};
      })};
    });
    assert.ok(info.rowGap>=24&&info.columnGap>=12&&info.tiles[0].tile.top-info.summaryBottom>=12, 'generous grid and summary spacing');
    const columns=new Set(info.tiles.map(t=>Math.round(t.tile.left))).size;
    assert.ok(columns>=Math.min(info.tiles.length,width>=1100?4:3),'multiple equally spaced technology columns: '+JSON.stringify(info));
    for(const t of info.tiles){
      assert.ok(t.centered&&t.overflow<=1&&Math.abs(t.marks.height-44)<.5&&t.copy.top-t.marks.bottom>=11.5,'consistent icon and label slots');
      assert.ok(t.icons.every(icon=>icon.left>=t.tile.left-.5&&icon.right<=t.tile.right+.5&&Math.abs(icon.width-(t.icons.length===1?38:30))<.5&&Math.abs(icon.height-(t.icons.length===1?38:30))<.5),'icons fit without shrinking or overlap');
      assert.ok(Math.abs((t.copy.left+t.copy.right-t.tile.left-t.tile.right)/2)<.5,'labels center under their icons');
    }
    for(const [index,a] of info.tiles.entries())for(const b of info.tiles.slice(index+1))assert.ok(a.tile.right<=b.tile.left-.5||b.tile.right<=a.tile.left-.5||a.tile.bottom<=b.tile.top-.5||b.tile.bottom<=a.tile.top-.5,'tiles do not overlap');
    records.push({label:info.label,width:info.width,columns,technologies:info.tiles.length});
  }
  await groups.first().locator('summary').press('Enter');
  await groups.first().locator('summary').blur();
  const toggle=page.locator('#stack-view .toggle');
  await toggle.click();
  await page.waitForFunction(()=>document.querySelectorAll('#stack details[open]').length===0);
  await toggle.click();
  await page.waitForFunction(()=>document.querySelector('#stack details').open);
  await toggle.blur();
  return records;
}
try{
  for(const [width,height] of [[2048,1246],[1280,820],[1100,780],[390,844]]){
    const page=await browser.newPage({viewport:{width,height},colorScheme:'light',reducedMotion:'reduce',hasTouch:width===390});
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
      const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
      let f=path.resolve(dist,'.'+decodeURIComponent(u.pathname));
      if(f!==dist&&!f.startsWith(dist+path.sep))return r.abort();
      if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
      return fs.existsSync(f)?r.fulfill({path:f}):r.abort();
    });
    await page.goto(origin);await page.waitForSelector('#home.ready');await page.evaluate(()=>document.fonts.ready);
    const logoSources={};
    for(const theme of ['light','dark']){
      if(theme==='dark'){
        await page.locator('[data-theme-toggle]:visible').click();
        assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
      }
      await page.evaluate(()=>scrollTo(0,0));
      const hero=await page.evaluate(()=>({
        order:[...document.querySelectorAll('[data-static-home]>section')].map(e=>e.id),
        nextTop:document.getElementById('about').getBoundingClientRect().top,
        viewport:innerHeight,
        heroTop:document.querySelector('#hero').getBoundingClientRect().top,
        headingTop:document.querySelector('#hero h1').getBoundingClientRect().top,
        overflow:document.documentElement.scrollWidth-innerWidth,
        navOverflow:document.querySelector('.masthead .shell').scrollWidth-document.querySelector('.masthead .shell').clientWidth
      }));
      assert.deepEqual(hero.order,expected);
      assert.equal(await page.locator('.masthead a[href$="#recognition"]').count(),0,'recognition is not a separate navigation chapter');
      const nav=await page.locator('.masthead').evaluate(e=>({background:getComputedStyle(e).backgroundColor,
        primary:[...e.querySelectorAll('.primary-nav a')].map(a=>a.hash),
        menu:[...e.querySelectorAll('.menu-links a')].map(a=>a.hash)}));
      assert.equal(nav.background,transparent,'masthead background is transparent');
      assert.deepEqual(nav.primary,['#about','#work','#contact']);
      assert.deepEqual(nav.menu,expected.slice(1).map(id=>'#'+id));
      await page.locator('.menu summary').focus();await page.keyboard.press('Enter');
      assert.ok(await page.locator('.menu-links a').last().isVisible(),'complete menu opens on every screen');
      await page.keyboard.press('Escape');assert.ok(await page.locator('.menu-links a').last().isHidden());
      await page.locator('.menu summary').blur();
      const layers=await page.locator('#home .pins a').evaluateAll(els=>els.map(e=>({id:e.hash,top:e.getBoundingClientRect().top})));
      assert.deepEqual(layers.map(e=>e.id),['#about','#experience','#work','#writing']);
      assert.ok(layers.every((e,i)=>i===0||e.top>layers[i-1].top),'hero layers read top to bottom');
      assert.ok(hero.nextTop>=height-.5,'next chapter cannot peek into the hero: '+JSON.stringify(hero));
      assert.ok(hero.headingTop-hero.heroTop>=32,'hero has deliberate top breathing room');
      assert.ok(hero.overflow<=0&&hero.navOverflow<=1,'no page or navigation overflow');
      if(width!==1100)await page.screenshot({path:path.join(out,`hero-${theme}-${width}.png`)});
      const experience=page.locator('#experience details[name=experience]');
      const experienceView=page.locator('#experience-view.ready');
      await experienceView.waitFor({state:'attached'});
      const modelState=async(open,index=-1,group='experience')=>{
        await page.waitForFunction(({open,index,group})=>{
          const root=document.getElementById(group+'-view'),rows=[...document.querySelectorAll('#'+group+' details')];
          return root.dataset.expanded===String(open)&&root.querySelector('.toggle').getAttribute('aria-expanded')===String(open)&&Number(root.querySelector('input').value)===(open?100:0)&&rows.every((row,i)=>row.open===(open&&i===index));
        },{open,index,group});
      };
      await modelState(false);
      assert.equal(await experienceView.locator('.toggle span').textContent(),'Show role');
      await page.locator('#experience').evaluate(e=>e.scrollIntoView());
      if(width===1280||width===390)await page.screenshot({path:path.join(out,`experience-assembled-${theme}-${width}.png`)});
      await experience.first().locator('summary').click();
      await modelState(true,0);
      assert.ok(await experience.first().locator('.experience-role').isVisible(),'clicked role is readable');
      await experience.nth(1).locator('summary').click();
      await modelState(true,1);
      await experience.nth(1).locator('summary').click();
      await modelState(false);
      await experienceView.locator('.toggle').click();
      await modelState(true,1);
      await experienceView.locator('.toggle').click();
      await modelState(false);
      await page.locator('#stack-view.ready').waitFor({state:'attached'});
      await modelState(false,-1,'stack');
      assert.equal(await page.locator('#stack-view .toggle span').textContent(),'Show tools');
      await page.locator('#stack').evaluate(e=>e.scrollIntoView());
      if(width===1280||width===390)await page.screenshot({path:path.join(out,`stack-assembled-${theme}-${width}.png`)});
      const tech=await page.locator('#stack .marks').evaluateAll(items=>items.map(mark=>({
        background:getComputedStyle(mark).backgroundColor,
        sources:[...mark.querySelectorAll('img')].map(img=>img.getAttribute('src')),
        themeSources:mark.querySelectorAll('[data-dark-logo]').length
      })));
      assert.ok(tech.every(t=>t.background===transparent&&t.themeSources===0),'stack always uses transparent, dark-surface marks');
      logoSources[theme]=tech.flatMap(t=>t.sources);
      const skillGroups=await skillLayout(page,width);
      assert.equal(skillGroups.reduce((count,group)=>count+group.technologies,0),tech.length,'all technology groups measured');
      await modelState(true,0,'stack');
      await page.locator('#stack').evaluate(e=>e.scrollIntoView());
      if(width===1280||width===390)await page.screenshot({path:path.join(out,`stack-${theme}-${width}.png`)});
      await page.locator('#stack-view .toggle').click();
      await modelState(false,-1,'stack');
      const writingView=page.locator('#writing-view.ready');
      await writingView.waitFor({state:'attached'});
      const writingState=async(open)=>{
        await page.waitForFunction(open=>{
          const root=document.getElementById('writing-view'),previews=[...document.querySelectorAll('#writing .essay p')];
          return root.dataset.expanded===String(open)&&root.querySelector('.toggle').getAttribute('aria-expanded')===String(open)&&Number(root.querySelector('input').value)===(open?100:0)&&previews.length===Number(root.dataset.count)&&previews.every(p=>p.hidden===!open);
        },open);
      };
      await writingState(false);
      assert.equal(await writingView.locator('.toggle span').textContent(),'Show previews');
      const essays=page.locator('#writing a.essay');
      assert.ok(await essays.evaluateAll(items=>items.length>0&&items.every(item=>item.checkVisibility()&&item.getAttribute('href').startsWith('/articles/'))),'all titles remain direct article links');
      await page.locator('#writing').evaluate(e=>e.scrollIntoView());
      if(width===1280||width===390)await page.screenshot({path:path.join(out,`writing-assembled-${theme}-${width}.png`)});
      await writingView.locator('.toggle').click();
      await writingState(true);
      await writingView.locator('.toggle').click();
      await writingState(false);
      await page.locator('#about').evaluate(e=>e.scrollIntoView());
      const about=await page.locator('#about').evaluate(e=>{
        const box=s=>e.querySelector(s).getBoundingClientRect().toJSON();
        return {header:box('.about-header'),headline:box('.about-intro h3'),practiceTitle:box('#about-practice-title'),story:box('.about-story'),practice:box('.about-practice'),recognition:box('#recognition'),pillars:e.querySelectorAll('.about-pillar').length,principles:e.querySelectorAll('.about-principles li').length,closed:e.querySelectorAll('details:not([open])').length};
      });
      assert.ok(about.pillars===4&&about.principles===3&&about.closed===0,'About content stays visible');
      assert.ok(about.header.bottom<=about.story.top&&about.recognition.top>=Math.max(about.story.bottom,about.practice.bottom),'header, two reading columns, awards in sequence');
      assert.ok(width>820?Math.abs(about.headline.top-about.practiceTitle.top)<1&&Math.abs(about.story.top-about.practice.top)<1&&about.story.right<about.practice.left&&Math.abs(about.story.width-about.practice.width)<1:about.story.bottom<about.practice.top,'About headlines align on desktop; reading columns stack on mobile');
      if(width===1280||width===390)await page.screenshot({path:path.join(out,`about-${theme}-${width}.png`)});
      const awards=await page.locator('[data-achievement]').evaluateAll(items=>items.map(e=>({id:e.dataset.achievement,visible:e.checkVisibility(),inAbout:!!e.closest('#about'),disclosure:!!e.closest('details')})));
      assert.equal(awards.length,9);assert.ok(awards.every(a=>a.visible&&a.inAbout&&!a.disclosure),'all recognition is visible');
      await page.locator('#recognition').evaluate(e=>e.scrollIntoView());
      await page.locator('[data-achievement] img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
      const recognition=await recognitionLayout(page);
      assert.ok(await page.locator('#about .section-head').evaluate(e=>e.getBoundingClientRect().bottom<=document.getElementById('recognition').getBoundingClientRect().top),'About heading cannot overlap the marquee');
      const positions=await page.locator('[data-achievement]').evaluateAll(els=>els.map(e=>({left:e.getBoundingClientRect().left,top:e.getBoundingClientRect().top})));
      assert.ok(positions.every((p,i)=>Math.abs(p.top-positions[0].top)<.5&&(!i||p.left>positions[i-1].left)),'all awards are in one horizontal strip');
      const strip=page.locator('.awards-scroll');assert.ok(await strip.evaluate(e=>e.scrollWidth>e.clientWidth&&e.clientWidth===e.parentElement.clientWidth));
      assert.ok(await page.locator('[data-awards-repeat]').isHidden(),'reduced motion has no moving duplicate');
      await strip.evaluate(e=>e.scrollLeft=e.scrollWidth);assert.ok(await strip.evaluate(e=>e.scrollLeft>0),'last award accessible by horizontal scroll');
      await strip.evaluate(e=>e.scrollLeft=0);
      if(width===1280||width===390)await page.screenshot({path:path.join(out,`recognition-${theme}-${width}.png`)});
      await page.locator('#impact').evaluate(e=>e.scrollIntoView());
      const summaries=page.locator('#impact summary');
      for(let i=0;i<await summaries.count();i++){
        const summary=summaries.nth(i);
        if(!await summary.evaluate(e=>e.parentElement.open))await summary.press('Enter');
        await summary.hover();
        assert.ok(await summary.evaluate(e=>getComputedStyle(e).color===getComputedStyle(e.closest('#impact')).color),'expanded and hovered impact heading stays in theme ink');
        assert.equal(await page.locator('#impact details[open]').count(),1);
      }
      await page.locator('#recommendations').evaluate(e=>e.scrollIntoView());
      const recs=page.locator('#recommendations details');
      for(let i=0;i<await recs.count();i++){
        const rec=recs.nth(i);
        assert.ok((await rec.locator('summary').innerText()).includes(','),'preview shows designation and company');
        if(!await rec.evaluate(e=>e.open))await rec.locator('summary').press('Enter');
        assert.equal(await page.locator('#recommendations details[open]').count(),1,'recommendations remain exclusive disclosures');
        assert.ok(await rec.locator('.recommendation-attribution strong').isVisible(),'name is disclosed with the quote');
      }
      await page.locator('#recommendations details').first().locator('summary').press('Enter');
      await page.locator('#recommendations').evaluate(e=>e.scrollIntoView());
      if(width===1280||width===390)await page.screenshot({path:path.join(out,`recommendations-${theme}-${width}.png`)});
      await page.locator('#contact').evaluate(e=>e.scrollIntoView());
      const links=await page.locator('#contact .contact-link').evaluateAll(items=>items.map(e=>({label:e.querySelector('strong').textContent,href:e.getAttribute('href'),icon:!!e.querySelector('svg,img'),width:e.getBoundingClientRect().width,scrollWidth:e.scrollWidth,size:getComputedStyle(e.querySelector('strong')).fontSize,weight:getComputedStyle(e.querySelector('strong')).fontWeight})));
      assert.equal(links.length,5);assert.ok(links.every(l=>l.icon&&/^(https:|mailto:)/.test(l.href)&&l.scrollWidth<=l.width+1));
      assert.equal(links[0].label,'Start a conversation');assert.ok(links[0].href.startsWith('mailto:'));
      assert.match(await page.locator('#contact .copy>p').innerText(),/open to discussing/);
      assert.ok(links.every(l=>l.size===links[0].size&&l.weight===links[0].weight),'email CTA has the same typography as other links');
      if(width===1280||width===390)await page.screenshot({path:path.join(out,`contact-${theme}-${width}.png`)});
      const credit=await page.locator('footer .credit').evaluate(e=>{
        const range=document.createRange();range.selectNodeContents(e);
        const lines=[...range.getClientRects()];
        return {text:e.textContent.trim(),align:getComputedStyle(e).textAlign,centered:lines.every(r=>Math.abs(r.left+r.width/2-innerWidth/2)<2),fits:lines.every(r=>r.left>=0&&r.right<=innerWidth)};
      });
      assert.equal(credit.text,'🎨 Vision & design by Ashwin Gupta • ⚡ Engineered with Astra and Sol • 🚀 Deployed on Vercel');
      assert.ok(credit.align==='center'&&credit.centered&&credit.fits,'footer credit centers every line without overflowing: '+JSON.stringify(credit));
      records.push({width,height,theme,hero,techCount:tech.length,skillGroups,awards:awards.length,recognition,recommendations:await recs.count(),contacts:links.length});
    }
    assert.deepEqual(logoSources.light,logoSources.dark,'the same stack logo files in both modes');
    if(width===1280||width===390){
      await page.emulateMedia({reducedMotion:'no-preference'});
      await page.locator('#recognition').evaluate(e=>e.scrollIntoView());await page.mouse.move(0,0);
      const scroll=page.locator('.awards-scroll'),control=page.locator('[data-awards-motion]');
      await page.waitForFunction(()=>document.querySelector('.awards-scroll').scrollLeft>10);
      await recognitionLayout(page);
      await control.click();assert.equal(await control.innerText(),'Play');
      const paused=await scroll.evaluate(e=>e.scrollLeft);await page.waitForTimeout(200);assert.equal(await scroll.evaluate(e=>e.scrollLeft),paused);
      await control.click();await page.mouse.move(0,0);await page.waitForFunction(x=>document.querySelector('.awards-scroll').scrollLeft>x+8,paused);
      // Seek just before the cycle boundary while paused, then verify that
      // the identical inert repeat transitions back to the canonical group.
      await control.click();
      const cycle=await scroll.evaluate(e=>{const width=e.querySelector('.achievements-list').getBoundingClientRect().width;e.scrollLeft=width-6;return width;});
      assert.ok(await scroll.evaluate((e,w)=>e.scrollLeft>=w-8,cycle));
      await control.click();await page.mouse.move(0,0);await page.waitForFunction(()=>document.querySelector('.awards-scroll').scrollLeft<50);
      await page.emulateMedia({reducedMotion:'reduce'});await control.waitFor({state:'hidden'});await page.locator('[data-awards-repeat]').waitFor({state:'hidden'});
    }
    await page.close();
    console.log(`${width}x${height}: both themes, hero, section order, all logos/awards, recommendations and contact passed.`);
  }
  // Exercise the actual client store with controlled upstream responses, not
  // hardcoded DOM edits. A live label must never appear on fallback counts.
  const kaggle=await browser.newPage({viewport:{width:1280,height:820},reducedMotion:'reduce'});
  const dataset=JSON.parse(fs.readFileSync('src/content/portfolio/kaggle.json','utf8'));
  const api='https://www.kaggle.com/api/v1/datasets/view/'+dataset.datasetRef;
  let response=null,requests=0;
  await kaggle.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.href===api){requests++;return route.fulfill({status:response?200:503,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(response??{})});}
    if(u.origin!==origin)return route.abort();
    let file=path.resolve(dist,'.'+decodeURIComponent(u.pathname));
    if(file!==dist&&!file.startsWith(dist+path.sep))return route.abort();
    if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
    return fs.existsSync(file)?route.fulfill({path:file}):route.abort();
  });
  if(dataset.liveEnabled)await Promise.all([kaggle.waitForResponse(r=>r.url()===api),kaggle.goto(origin)]);else await kaggle.goto(origin);
  await kaggle.waitForLoadState('networkidle');await kaggle.waitForSelector('[data-kaggle-freshness][data-status=recorded]',{state:'attached'});
  if(dataset.liveEnabled)assert.ok(requests>=1,'client attempts the Kaggle metadata endpoint');else assert.equal(requests,0,'Parked Kaggle API must not be requested');
  const verifyFreshness=async(status,label,counts)=>{
    await kaggle.waitForFunction(s=>[...document.querySelectorAll('[data-kaggle-freshness]')].every(e=>e.dataset.status===s),status);
    assert.deepEqual(await kaggle.locator('[data-kaggle-freshness]').allTextContents(),Array(4).fill(label),'Both marquee copies and impact rows share freshness');
    const heading=counts.downloads.toLocaleString('en-US')+' Downloads, '+counts.views.toLocaleString('en-US')+' Views';
    assert.deepEqual(await kaggle.locator('[data-kaggle-highlight]').allTextContents(),[heading,heading]);
    for(const key of ['downloads','views'])assert.equal(await kaggle.locator('[data-kaggle-stat='+key+'] [data-kaggle-value]').textContent(),counts[key].toLocaleString('en-US'));
  };
  await verifyFreshness('recorded','Recorded',dataset.recordedCounts);
  if(dataset.liveEnabled){
  const counts={downloads:dataset.recordedCounts.downloads+123,views:dataset.recordedCounts.views+456};
  response={ref:dataset.datasetRef,downloadCount:counts.downloads,viewCount:counts.views};
  await kaggle.evaluate(()=>window.dispatchEvent(new Event('online')));
  await verifyFreshness('live','Live',counts);
  await kaggle.evaluate(()=>window.dispatchEvent(new Event('offline')));
  await verifyFreshness('stale','Last fetched',counts);
  response={...response,downloadCount:counts.downloads+1};
  await kaggle.evaluate(()=>window.dispatchEvent(new Event('online')));
  await verifyFreshness('live','Live',{...counts,downloads:counts.downloads+1});
  console.log('Kaggle fallback, successful refresh, offline stale status and recovery verified against the actual client store.');
  }else{await kaggle.evaluate(()=>{window.dispatchEvent(new Event('online'));window.dispatchEvent(new Event('offline'));});await kaggle.waitForTimeout(300);assert.equal(requests,0,'Parked API stays inactive on connectivity changes');await verifyFreshness('recorded','Recorded',dataset.recordedCounts);console.log('Parked Kaggle API: no requests, recorded counts and labels preserved.');}
  await kaggle.close();
  // Native disclosure/award geometry remains usable without the viewer runtime.
  // The dark-preferring picture sources also require the matching dark canvas.
  for(const [width,theme] of [[320,'light'],[820,'dark'],[821,'light'],[1024,'dark'],[1280,'dark']]){
    const page=await browser.newPage({viewport:{width,height:850},colorScheme:theme,javaScriptEnabled:false,reducedMotion:'reduce'});
    await page.route('**/*',r=>{
      const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
      let f=path.resolve(dist,'.'+decodeURIComponent(u.pathname));
      if(f!==dist&&!f.startsWith(dist+path.sep))return r.abort();
      if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
      return fs.existsSync(f)?r.fulfill({path:f}):r.abort();
    });
    await page.goto(origin);await page.evaluate(()=>document.fonts.ready);
    assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),theme==='dark'?'rgb(16, 18, 16)':'rgb(214, 217, 214)','no-script logo preference matches the canvas');
    assert.equal(await page.locator('#experience details[open]').count(),0,'experience starts closed even without script');
    await page.locator('#experience details').first().locator('summary').click();
    assert.equal(await page.locator('#experience details[open]').count(),1,'native disclosure opens without script');
    await page.locator('#experience details').nth(1).locator('summary').click();
    assert.equal(await page.locator('#experience details[open]').count(),1,'native disclosure grouping still works');
    assert.equal(await page.locator('#stack details[open]').count(),0,'skills start closed without script');
    assert.ok(await page.locator('#writing .essay').evaluateAll(items=>items.length>0&&items.every(item=>item.checkVisibility()&&item.querySelector('p').hidden&&item.getAttribute('href').startsWith('/articles/'))),'writing titles remain direct links without script');
    await page.locator('#stack details').last().locator('summary').click();
    assert.equal(await page.locator('#stack details[open]').count(),1);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('#stack details[open] .technology')].every(e=>e.scrollWidth<=e.clientWidth+1)),'no-script skills fit at the layout breakpoint');
    await page.locator('[data-achievement] img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
    await recognitionLayout(page,{allowWrappedHeading:width===320});
    if(width===1280){
      await page.locator('#recognition').evaluate(e=>e.scrollIntoView());
      await page.locator('[data-achievement=think-customer]').evaluate(e=>{const strip=e.closest('.awards-scroll');strip.scrollLeft+=e.getBoundingClientRect().left-strip.getBoundingClientRect().left;});
      await page.screenshot({path:path.join(out,'recognition-pat-on-back-dark-1280.png')});
      await page.emulateMedia({media:'print'});
      assert.ok(await page.locator('[data-achievement] img').evaluateAll(imgs=>imgs.every(i=>i.getBoundingClientRect().width<=49.1)),'print logos stay in their column');
    }
    await page.close();
  }
  console.log('Native disclosure, award geometry and system-theme fallback passed without JavaScript at five additional widths and print.');
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify({records,errors},null,2)+'\n');
}finally{await browser.close();}
