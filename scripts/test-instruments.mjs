// Exercise the shipped files in Chromium without calling analytics or upstream services.
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import {projects} from './portfolio-data.mjs';
const projectCount=Object.keys(projects.entries).length;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const origin = 'https://portfolio.test';
const dist = path.resolve('dist');
const errors = [];

async function open(width, javaScriptEnabled = true) {
  const page = await browser.newPage({
    javaScriptEnabled,
    hasTouch: width <= 390,
    viewport: { width, height: 860 },
    colorScheme: 'light',
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(6000);
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    let file = path.resolve(dist, '.' + decodeURIComponent(url.pathname));
    if (file !== dist && !file.startsWith(dist + path.sep)) return route.abort();
    if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!existsSync(file)) return route.fulfill({ status: 404, body: 'Missing' });
    return route.fulfill({ path: file });
  });
  await page.goto(origin);
  if (javaScriptEnabled) await page.waitForSelector('#home.ready');
  return page;
}

async function testGroups(page) {
  // About is now a fully visible narrative rather than a disclosure group.
  assert.equal(await page.locator('details[name="about"]').count(),0,'About stays expanded');
  const groups = ['work-overviews','experience','impact','stack','recommendations'];
  for (const name of groups) {
    const group = page.locator('details[name="' + name + '"]');
    const open = page.locator('details[name="' + name + '"][open]');
    const count = await group.count();
    assert.ok(count > 1, name);
    const outside = page.locator('details[open][name]:not([name="' + name + '"])');
    const before = await outside.count();
    for (let i=0; i<count; i++) {
      const row = group.nth(i);
      const summary = row.locator('summary');
      if (!await row.evaluate(el => el.open)) await summary.click();
      assert.equal(await open.count(), 1, name + ' only one row open');
      assert.ok(await row.evaluate(el => el.open), name + ' keeps the chosen row open');
      assert.equal(await outside.count(), before, name + ' leaves other groups alone');
    }
    await group.first().locator('summary').press('Enter');
    assert.ok(await group.first().evaluate(el => el.open));
    assert.equal(await open.count(), 1);
    await group.first().locator('summary').press('Space');
    assert.equal(await open.count(), 0, name + ' may close completely');
  }
}

async function testReadingModes(page) {
  for (const id of ['experience','stack']) {
    const rows = page.locator('details[name="'+id+'"]');
    const view = page.locator('#'+id+'-view');
    await rows.nth(1).locator('summary').click();
    await view.locator('.toggle[aria-expanded=true]').click();
    assert.equal(await rows.evaluateAll(items=>items.some(row=>row.open)),false);
    await view.locator('input').press('End');
    assert.ok(await rows.nth(1).evaluate(row=>row.open),id+' restores selected item');
    await view.locator('input').press('Home');
    assert.equal(await rows.evaluateAll(items=>items.some(row=>row.open)),false);
  }
  const writing = page.locator('#writing-view .toggle');
  const essays = page.locator('#writing .essay');
  const previews = essays.locator('p:visible');
  const count = await essays.count();
  assert.ok(count > 0);
  assert.equal(await previews.count(),0,'Writing starts titles-only');
  await writing.click();
  assert.equal(await previews.count(),count);
  assert.equal(await page.locator('#writing .essay:visible').count(),count);
  await writing.click();
  assert.equal(await previews.count(),0);
}

// The project controls now select actual architecture states rather than
// rotating a generic mesh. The shared scene and evidence must respond.
async function testArchitecture(page, fallback=false) {
  if (fallback) await page.addInitScript(() => {
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(name,...args){
      return name==='2d'&&this.closest('.project-workbench')?null:original.call(this,name,...args);
    };
  });
  await page.goto(origin+'/work/hsbc');
  await page.waitForSelector('#case-view.ready');
  const view=page.locator('#case-view');
  const canvas=view.locator('canvas');
  const previous=await canvas.evaluate(c=>c.toDataURL());
  await view.locator('[data-control=arch][data-value=before]').click();
  assert.equal(await view.locator('[data-wb-metrics] dd').first().textContent(),'20');
  if(!fallback)assert.notEqual(await canvas.evaluate(c=>c.toDataURL()),previous);
  await view.locator('[data-control=arch][data-value=after]').click();
  await view.locator('[data-control=stage][data-value="3"]').click();
  assert.match(await view.locator('[data-wb-result]').textContent(),/Correlated/);
  assert.ok(await view.locator('[data-wb-section]').isVisible());
}
async function testTopics(page) {
  await page.goto(origin);
  await page.waitForSelector('#inspect.ready');
  const studies=JSON.parse(await page.locator('#inspect').getAttribute('data-entries')).filter(e=>e.href.startsWith('/'));
  for(const entry of studies){
    await page.goto(origin+entry.href);await page.waitForSelector('#case-view.ready');
    const view=page.locator('#case-view');
    const link=view.locator('[data-wb-section]');
    const hash=await link.getAttribute('href');
    assert.ok(entry.parts.some(part=>hash==='#'+part.section));
    await link.click();
    await page.waitForFunction(hash=>document.activeElement?.id===hash.slice(1),hash);
    assert.equal(new URL(page.url()).hash,hash);
    assert.ok(await page.locator(hash).isVisible());
    await page.locator('#contents [data-study-target=study-overview]').click();
    assert.equal(new URL(page.url()).hash,'');
    assert.equal(await page.evaluate(()=>scrollY),0);
  }
  console.log('Verified supporting-section links, target focus and overview returns across the project readers.');
}

// Catch legacy page styles leaking light type onto paper (or dark type onto ink).
// Only solid backgrounds support a meaningful computed-style measurement.
async function checkReadingSurfaces(page) {
  const sitemap = readFileSync(path.join(dist,'sitemap-0.xml'),'utf8');
  const urls = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), m => new URL(m[1]).pathname);
  let minimum = 21;
  for (const path of [...urls,'/404.html']) {
    await page.goto(origin + path);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [390,1280]) {
      await page.setViewportSize({width,height:860});
      for (const colorScheme of ['light','dark']) {
        await page.emulateMedia({colorScheme});
        await page.waitForFunction(theme => document.documentElement.dataset.theme === theme, colorScheme);
        const result = await page.evaluate(() => {
          const luminance = color => {
              const channels=color.startsWith('#')?color.slice(1).match(/../g).map(c=>parseInt(c,16)):color.match(/[\d.]+/g).map(Number);
              const [r,g,b] = channels.map(c =>
              c <= 10.31475 ? c/3294.6 : ((c/255+.055)/1.055)**2.4);
            return r*.2126 + g*.7152 + b*.0722;
          };
          let min = 21, sample = '';
          for (const el of document.querySelectorAll('body *')) {
            if (!(el instanceof HTMLElement) || !el.offsetWidth ||
                ![...el.childNodes].some(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim())) continue;
            let surface = el;
              // The corridor canvas paints inked chapter/footer palettes at
              // their document-space bounds. Their CSS surfaces are now
              // transparent, but the logical reading surface remains dark.
              // test-corridor-browser verifies the actual canvas pixels.
              const corridor=document.body.hasAttribute('data-corridor-ready');
              const painted=s=>corridor&&s.matches('#main .chapter.inked,body > footer.inked');
              while (surface && !painted(surface) && getComputedStyle(surface).backgroundColor==='rgba(0, 0, 0, 0)')
              surface = surface.parentElement;
            if (!surface) continue;
              const background = painted(surface)?getComputedStyle(surface).getPropertyValue('--paper').trim():getComputedStyle(surface).backgroundColor;
            const foreground = getComputedStyle(el).color;
              if (![foreground,background].every(c => c.startsWith('rgb(')||/^#[\da-f]{6}$/i.test(c))) continue;
            const a = luminance(background), b = luminance(foreground);
            const ratio = (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
            if (ratio < min) { min = ratio; sample = el.textContent.slice(0,40); }
          }
          return {min,sample,overflow:document.documentElement.scrollWidth - innerWidth};
        });
        const context = [path,width,colorScheme].join(' ');
        assert.ok(result.overflow <= 0,context+' horizontal overflow');
        assert.ok(result.sample && result.min >= 4.5,context+' contrast '+result.min+' on '+result.sample);
        minimum = Math.min(minimum,result.min);
      }
    }
  }
  console.log('Checked both themes on '+urls.length+' pages and 404. Minimum sampled contrast '+minimum.toFixed(2)+':1.');
}

try {
  const reading = await open(1280);
  await checkReadingSurfaces(reading);
  await testTopics(reading);
  await reading.close();
  for (const width of [1440,390]) {
    const p = await open(width);
    await testGroups(p);
    await testReadingModes(p);
    await p.locator('#home .toggle').click();
    assert.equal(await p.locator('#home input').inputValue(),'0');
    assert.ok(await p.locator('#home .feature-link').isVisible());
    assert.ok(await p.locator('#home-index').isHidden());
    await p.locator('#home .toggle').click();
    assert.equal(await p.locator('#home input').inputValue(),'100');
    assert.ok(await p.locator('#home .feature-link').isHidden());
    await p.locator('#home a[href="#work"]').click();
    await p.locator('[data-category="Research"]').click();
    assert.equal(await p.locator('.entry:visible').count(),3);
    await p.locator('#project-pinns').click();
    await p.waitForSelector('#case-view.ready');
    assert.equal(await p.locator('#position').innerText(),'1 / 3');
    // Astro keeps the old reader mounted until the transition swaps.
    const nextPath=new URL(await p.locator('a[rel=next]').getAttribute('href'),p.url()).pathname;
    await Promise.all([p.waitForURL(url=>url.pathname===nextPath),p.locator('a[rel=next]').click()]);
    await p.waitForFunction(()=>document.querySelector('#position')?.textContent==='2 / 3');
    await p.waitForSelector('#case-view.ready');
    assert.equal(await p.locator('#position').innerText(),'2 / 3');
    await p.locator('a[rel=next]').click();
    await p.waitForSelector('#publication[open] #paper-view.ready');
    assert.equal(await p.locator('[data-paper-position]').innerText(),'3 / 3');
    await p.locator('#paper-view [data-control=mode][data-value=question]').click();
    assert.ok(await p.locator('#paper-view [data-wb-metrics] dd').first().isVisible());
    assert.match(await p.locator('#paper-view [data-wb-result]').textContent(),/Review question/);
    await p.keyboard.press('Escape');
    await p.waitForSelector('#publication',{state:'hidden'});
    assert.equal(await p.locator('.entry:visible').count(),3);
    await p.locator('#work input[type=search]').fill('no match at all');
    await p.locator('#empty button').click();
    assert.equal(await p.locator('.entry:visible').count(),projectCount);
    await p.locator('#work input[type=search]').fill('HSBC');
    if (width > 680) {
      await p.locator('#inspect [data-control=arch][data-value=after]').click();
      await p.locator('#inspect [data-control=stage][data-value="1"]').click();
      assert.equal(await p.locator('#inspect [data-wb-metrics] dd').first().textContent(),'140–160');
      await p.locator('#inspect [data-wb-section]').click();
    } else {
      const row = p.locator('.entry[data-project-id=hsbc-voice]');
      await row.locator('summary').click();
      await row.locator('.topic-links a').nth(1).click();
    }
    await p.waitForSelector('#case-view.ready');
    assert.equal(await p.locator('#position').innerText(),'1 / 1');
    assert.equal(new URL(p.url()).searchParams.get('find'),'HSBC');
    assert.equal(new URL(p.url()).hash,'#reading-4');
    await p.waitForSelector('[data-panel=after].active');
    await p.waitForSelector('#case-view [data-wb-section]');
    await p.locator('[data-tab=before]').click();
    await p.locator('#case-view [data-wb-section]').click();
    await p.waitForSelector('[data-panel=after].active');
    await p.waitForFunction(() => {
      const diagrams = [...document.querySelectorAll('.mermaid svg')];
      return new Set(diagrams.map(svg=>svg.id)).size === 8 &&
        diagrams.every(svg=>svg.viewBox.baseVal.width > 0 && svg.viewBox.baseVal.height > 0);
    });
    await p.locator('[data-panel=after] .zoom').first().click();
    await p.waitForSelector('#enlarged[open] svg');
    await p.keyboard.press('Escape');
    await p.waitForFunction(() => document.querySelectorAll('.document .mermaid svg').length===8);
    await p.locator('#back').click();
    await p.waitForSelector('#home.ready');
    assert.equal(await p.locator('#work input[type=search]').inputValue(),'HSBC');
    assert.equal(await p.locator('.entry:visible').count(),1);
    await p.locator('[data-theme-toggle]:visible').click();
    await p.goto(origin+'/experience');
    await p.waitForFunction(() => Math.abs(document.getElementById('experience').getBoundingClientRect().top -
      document.querySelector('.masthead').offsetHeight)<3);
    assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');
    await testArchitecture(p);
    if (width===1440) await testArchitecture(p,true);
    await p.close();
    console.log('Passed at '+width+' px with keyboard, groups, filters, model controls, navigation, diagrams and theme.');
  }
  const p = await open(390,false);
  await testGroups(p);
  assert.equal(await p.locator('[data-achievement]').count(),9);
  assert.ok(await p.locator('[data-awards-repeat]').isHidden());
  assert.ok(await p.locator('.awards-scroll').evaluate(e=>{e.scrollLeft=e.scrollWidth;return e.scrollLeft>0;}),'awards remain scrollable without JavaScript');
  await p.locator('.menu summary').click();
  assert.ok(await p.locator('.menu-links a').last().isVisible(),'complete navigation works without JavaScript');
  await p.locator('.menu summary').click();
  assert.equal(await p.locator('.project:visible').count(),projectCount);
  await p.locator('#project-hsbc-voice').click();
  assert.equal(await p.locator('[data-panel]:visible').count(),2);
  assert.deepEqual(errors,[]);
  console.log('Passed without JavaScript. All project links, panels and grouped disclosures remain available.');
} finally {
  await browser.close();
}
