// Regression for the HSBC enlarged diagram: inspect the shipped Astro output,
// not an injected preview. Preserve the original SVG nodes and viewBoxes.
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const dist=path.resolve('dist'),origin='https://diagram.test',out=path.resolve('docs/whole-site/diagram-viewer');
fs.mkdirSync(out,{recursive:true});
const records=[],errors=[];
const lum=rgb=>{const v=rgb.match(/[\d.]+/g).slice(0,3).map(Number).map(x=>{if(!rgb.startsWith('color(srgb'))x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;});return v[0]*.2126+v[1]*.7152+v[2]*.0722;};
const contrast=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const transparent='rgba(0, 0, 0, 0)';
async function evidence(chart){return chart.evaluate(chart=>{
  const svg=chart.querySelector('svg'),style=(e,pseudo)=>getComputedStyle(e,pseudo),rgb=hex=>'rgb('+hex.slice(1).match(/../g).map(x=>parseInt(x,16)).join(', ')+')';
  const root=style(document.documentElement),paper=rgb(root.getPropertyValue('--paper').trim()),ink=rgb(root.getPropertyValue('--ink').trim());
  const modal=document.getElementById('enlarged'),space=modal.querySelector('.space'),r=modal.getBoundingClientRect();
  const labels=[...svg.querySelectorAll('text,tspan,.nodeLabel,.edgeLabel')].filter(e=>e.textContent.trim()&&(!e.matches('text')||!e.querySelector('tspan'))).map(e=>e instanceof SVGElement?style(e).fill:style(e).color);
  const markerRefs=[...svg.querySelectorAll('[marker-start],[marker-mid],[marker-end]')].flatMap(e=>['marker-start','marker-mid','marker-end'].map(k=>e.getAttribute(k)).filter(Boolean)).map(value=>{const id=value.match(/#([^\s)"']+)/)?.[1];const marker=id&&document.getElementById(id);return !!marker&&svg.contains(marker)&&marker.tagName==='marker'&&style(marker).visibility==='visible';});
  const lines=[...svg.querySelectorAll('.flowchart-link,.messageLine0,.messageLine1,.node rect,rect.actor,line[id^=actor]')].map(e=>({stroke:style(e).stroke,opacity:style(e).strokeOpacity}));
  return {id:svg.id,viewBox:svg.getAttribute('viewBox'),paper,ink,markerRefs,labels:[...new Set(labels)],lines:[...new Set(lines.map(e=>e.stroke))],chart:style(chart).backgroundColor,mask:style(chart).backgroundImage,backdropFilter:style(modal,'::backdrop').backdropFilter,svg:style(svg).backgroundColor,dialog:style(modal).backgroundColor,space:style(space).backgroundColor,foregroundHidden:style(document.querySelector('.reading')).visibility==='hidden',backdrop:style(modal,'::backdrop').backgroundColor,rect:[r.left,r.top,r.width,r.height],viewport:[innerWidth,innerHeight],scroll:[space.scrollWidth,space.clientWidth,space.scrollHeight,space.clientHeight],focus:document.activeElement?.textContent?.trim(),bodyOverflow:style(document.body).overflow,pageOverflow:document.documentElement.scrollWidth-innerWidth};
});}
try{
 for(const [width,height] of [[2048,1246],[1280,820],[390,844]])for(const theme of ['light','dark']){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width===390,colorScheme:theme,reducedMotion:'reduce',deviceScaleFactor:1});page.setDefaultTimeout(9000);page.on('pageerror',e=>errors.push(e.message));
  // Direct native mask and canvas readback checks use the reference renderer.
  // Production worker path is exercised by the release and corridor suites.
  await page.addInitScript(()=>{HTMLCanvasElement.prototype.transferControlToOffscreen=undefined;});
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();let f=path.resolve(dist,'.'+decodeURIComponent(u.pathname));if(f!==dist&&!f.startsWith(dist+path.sep))return r.abort();if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');return fs.existsSync(f)?r.fulfill({path:f}):r.abort();});
 await page.goto(origin+'/work/hsbc');await page.waitForSelector('body[data-corridor-ready]');await page.waitForSelector('.project-workbench.ready');await page.waitForSelector('[data-panel=before] .mermaid svg');await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
  // The second tab is lazy-rendered. Opening it once yields all 8 distinct SVGs.
  await page.locator('[data-tab=after]').click();await page.waitForFunction(()=>document.querySelectorAll('.document .mermaid svg').length===8);
  for(const tab of ['before','after']){
   await page.locator(`[data-tab=${tab}]`).click();const buttons=page.locator(`[data-panel=${tab}] .zoom`);
   for(let i=0;i<await buttons.count();i++){
    const button=buttons.nth(i),inline=button.locator('..').locator('.mermaid');await button.scrollIntoViewIfNeeded();const initial=await evidence(inline);
    assert.equal(initial.chart,transparent,'inline chart surface');assert.equal(initial.svg,transparent,'inline SVG surface');assert.ok(initial.labels.length);assert.ok(initial.lines.length);assert.ok(initial.markerRefs.length&&initial.markerRefs.every(Boolean),'all arrowheads resolve inside the source diagram');
    assert.equal(initial.mask,'none','inline diagram is tint-free');
    for(const paint of initial.labels)assert.ok(contrast(paint,initial.paper)>=4.5,`${theme} ${tab}/${i} label ${paint}`);
    for(const paint of initial.lines)assert.ok(contrast(paint,initial.paper)>=3,`${theme} ${tab}/${i} stroke ${paint}`);
    if(width===2048&&tab==='before'&&i===2)await page.screenshot({path:path.join(out,`inline-${theme}-${width}.png`)});
    await button.click();const dialog=page.locator('#enlarged');await dialog.locator('svg').waitFor();
    await page.waitForFunction(()=>{const zones=[...document.querySelectorAll('#corridor-blur .corridor-blur-zone:not([hidden])')];return zones.length===1&&zones[0].dataset.kind==='focused';});
    const paletteMatches=await page.evaluate(()=>{
      const canvas=document.getElementById('corridor-canvas'),ctx=canvas.getContext('2d'),rgb=getComputedStyle(document.documentElement).getPropertyValue('--paper').trim().slice(1).match(/../g).map(v=>parseInt(v,16));
      return [.07,.5,.93].map(f=>{const row=ctx.getImageData(0,Math.floor(canvas.height*f),canvas.width,1).data;let n=0,matched=0;for(let x=0;x<canvas.width;x+=17){n++;if(rgb.every((v,j)=>Math.abs(row[x*4+j]-v)<14))matched++;}return matched/n;});
    });
    assert.ok(paletteMatches.every(value=>value>.65),'whole dialog uses the active theme, without inked chapter/footer strips');
    const enlarged=await evidence(dialog.locator('.mermaid'));
    for(const surface of ['chart','svg','dialog','space','backdrop'])assert.equal(enlarged[surface],transparent,`${surface} remains transparent`);
    assert.equal(enlarged.mask,'none','enlarged diagram also has no color tint');assert.equal(enlarged.backdropFilter,'none','no full-screen opaque/blur treatment');
    const focusBlur=await page.locator('#corridor-blur .corridor-blur-zone[data-kind=focused]:not([hidden])').evaluate(el=>({background:getComputedStyle(el).backgroundColor,mask:getComputedStyle(el).maskImage,feather:parseFloat(getComputedStyle(el).getPropertyValue('--feather-radius')),radius:getComputedStyle(el).backdropFilter,rect:el.getBoundingClientRect().toJSON()}));
    assert.equal(focusBlur.background,transparent,'focused mask samples only the background');assert.ok(focusBlur.feather>=64&&focusBlur.mask.includes('linear-gradient')&&focusBlur.radius==='blur(3.1px)','focused diagram uses the same broad eased reading blur');
    assert.equal(enlarged.id,initial.id);assert.equal(enlarged.viewBox,initial.viewBox);assert.deepEqual(enlarged.labels,initial.labels);assert.deepEqual(enlarged.lines,initial.lines);assert.ok(enlarged.markerRefs.length&&enlarged.markerRefs.every(Boolean),"all enlarged arrowheads resolve to visible local markers");
    const [x,y,w,h]=enlarged.rect;assert.ok(x>=0&&y>=0&&x+w<=width+.5&&y+h<=height+.5,'dialog within the viewport');
    assert.ok(Math.abs(x+w/2-width/2)<2&&Math.abs(y+h/2-height/2)<2,`dialog centered: ${enlarged.rect}`);
    assert.equal(enlarged.focus,'Close diagram');assert.ok(enlarged.foregroundHidden,'underlying text isolated');assert.ok(enlarged.pageOverflow<=0);
    assert.equal(await page.evaluate(()=>getComputedStyle(document.body).overflow),'hidden');
    if(width!==1280&&tab==='before'&&i===2)await page.screenshot({path:path.join(out,`modal-${theme}-${width}.png`)});
    // Panning is confined to the interior, and each opening starts at origin.
    if(enlarged.scroll[0]>enlarged.scroll[1]||enlarged.scroll[2]>enlarged.scroll[3]){await dialog.locator('.space').evaluate(e=>e.scrollTo({top:1e6,left:1e6,behavior:'instant'}));assert.ok(await dialog.locator('.space').evaluate(e=>e.scrollLeft>0||e.scrollTop>0));}
    if(i%3===0)await page.keyboard.press('Escape');else if(i%3===1)await dialog.getByRole('button',{name:'Close diagram'}).click();else await page.mouse.click(2,2);
    await dialog.waitFor({state:'hidden'});await inline.locator('svg').waitFor();assert.equal(await inline.locator('svg').getAttribute('id'),initial.id);assert.ok(await button.evaluate(e=>e===document.activeElement),'focus restored');assert.equal(await page.evaluate(()=>getComputedStyle(document.body).overflow),initial.bodyOverflow);
    records.push({width,height,theme,tab,index:i,initial,enlarged,focusBlur,paletteMatches});
   }
  }
  assert.equal(await page.locator('.document .mermaid svg').count(),8);assert.equal(await page.locator('#enlarged svg').count(),0);await page.close();console.log(`${width}px ${theme}: all 8 diagrams centered, transparent, theme-aware and restored.`);
 }
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify({checks:records.length,records,errors},null,2)+'\n');console.log(`${records.length} diagram open/close checks passed.`);
}finally{await browser.close();}
