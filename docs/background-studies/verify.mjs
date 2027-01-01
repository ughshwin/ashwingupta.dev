import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { response } from './serve.mjs';
import { studies } from './studies.js';

const here=path.dirname(fileURLToPath(import.meta.url));
const renders=path.join(here,'renders');
await mkdir(renders,{recursive:true});
const origin='https://background-preview.test';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[];
async function makePage(width,height,theme='light',motion='no-preference'){
  const page=await browser.newPage({viewport:{width,height},colorScheme:theme,reducedMotion:motion,deviceScaleFactor:1,hasTouch:width<=390});
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin)return route.abort();
    const r=response(url.href);
    return route.fulfill({status:r.status,contentType:r.type,body:r.body});
  });
  return page;
}
async function open(page,mode,route='/',controls=true){
  const url=new URL(route,origin);url.searchParams.set('background',mode);
  if(!controls)url.searchParams.set('controls','0');
  await page.goto(url.href);
  await page.waitForSelector(`body[data-background-study="${mode}"]`,{state:'attached'});
  await page.waitForFunction(()=>document.fonts.status==='loaded');
}
async function capture(page,filename){
  await page.screenshot({path:path.join(renders,filename),animations:'disabled'});
}
async function canvasDigest(page){
  return page.locator('#background-study-canvas').evaluate(c=>c.toDataURL());
}
function xml(s){return s.replace(/[&<>]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[m]));}
async function sheet(theme){
  const w=512,h=328,pad=14,title=38,cols=2,rows=Math.ceil(studies.length/2);
  const sw=cols*(w+pad)+pad,sh=rows*(h+title+pad)+pad;
  const layers=[];
  for(const [i,study] of studies.entries()){
    const x=pad+(i%cols)*(w+pad),y=pad+Math.floor(i/cols)*(h+title+pad);
    const image=await sharp(path.join(renders,theme+'-'+study.id+'.png')).resize(w,h,{fit:'cover'}).png().toBuffer();
    const label=Buffer.from(`<svg width="${w}" height="${title}"><rect width="${w}" height="${title}" fill="#e8e6de"/><text x="12" y="25" font-family="Arial" font-size="17" font-weight="600" fill="#20231e">${xml(study.name)}</text></svg>`);
    layers.push({input:label,left:x,top:y},{input:image,left:x,top:y+title});
  }
  await sharp({create:{width:sw,height:sh,channels:3,background:'#d9d8d1'}}).composite(layers).png().toFile(path.join(here,`Backgrounds-${theme}.png`));
}
try{
  for(const theme of ['light','dark']){
    const page=await makePage(1280,820,theme);
    await open(page,'baseline','/',false);
    const original=await page.locator('main').innerText();
    const before=await page.locator('#hero').boundingBox();
    await capture(page,theme+'-baseline.png');
    for(const mode of studies){
      await open(page,mode.id,'/',false);
      await page.waitForTimeout(180);
      assert.equal(await page.locator('main').innerText(),original,'content unchanged');
      assert.deepEqual(await page.locator('#hero').boundingBox(),before,'layout unchanged');
      assert.equal(await page.locator('#background-study-canvas').evaluate(c=>getComputedStyle(c).pointerEvents),'none');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),1280);
      await capture(page,theme+'-'+mode.id+'.png');
    }
    await page.close();await sheet(theme);
  }
  const page=await makePage(1280,820);
  await open(page,'blueprint');
  const first=await canvasDigest(page);
  await page.mouse.move(800,300);await page.waitForTimeout(350);
  assert.notEqual(await canvasDigest(page),first,'pointer/time updates field');
  await page.locator('#studio-pause').click();await page.waitForTimeout(80);
  const stopped=await canvasDigest(page);await page.waitForTimeout(200);
  assert.equal(await canvasDigest(page),stopped,'pause stops animation');
  await page.locator('#studio-mode').selectOption('mesh');
  assert.equal(await page.locator('body').getAttribute('data-background-study'),'mesh');
  assert.notEqual(await canvasDigest(page),stopped,'switch replaces rendering');
  await page.locator('#studio-intensity').focus();await page.keyboard.press('ArrowLeft');
  assert.notEqual(await page.locator('#studio-intensity').inputValue(),'100');
  await page.locator('#studio-collapse').click();
  assert.equal(await page.locator('#studio-content').isVisible(),false);
  await page.locator('#studio-collapse').click();
  await page.locator('#studio-mode').selectOption('drift');
  await page.locator('#studio-collapse').click();
  await page.locator('#work').scrollIntoViewIfNeeded();
  assert.ok(await page.locator('#work input[type=search]').isVisible());
  await page.locator('#work input[type=search]').fill('Controla');
  assert.ok(await page.locator('#count').innerText());
  await page.goto(origin+'/work/hsbc/');
  await page.waitForSelector('body[data-background-study="drift"]',{state:'attached'});
  assert.ok(await page.locator('.document').isVisible());
  await capture(page,'case-study.png');
  await page.close();
  const mobile=await makePage(390,844,'light','reduce');
  await open(mobile,'blueprint');
  assert.equal(await mobile.locator('#studio-pause').isDisabled(),true);
  const still=await canvasDigest(mobile);await mobile.waitForTimeout(220);
  assert.equal(await canvasDigest(mobile),still,'reduced motion static');
  await mobile.locator('#studio-collapse').click();
  for(const mode of studies){
    await open(mobile,mode.id,'/',false);
    assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth),390,mode.id+' mobile overflow');
    if(['drift','blueprint','mesh','plates'].includes(mode.id))await capture(mobile,'mobile-'+mode.id+'.png');
  }
  await open(mobile,'blueprint','/#stack',false);
  await mobile.locator('#stack').scrollIntoViewIfNeeded();await mobile.waitForTimeout(110);
  await capture(mobile,'mobile-inked.png');
  await mobile.close();
  assert.deepEqual(errors,[],'browser page errors');
  const result={desktop:studies.length*2,mobile:studies.length,baseline:2,caseStudy:true,pause:true,reducedMotion:true,pointer:true,keyboard:true,unchangedLayout:true,unchangedContent:true,errors};
  await writeFile(path.join(here,'verification.json'),JSON.stringify(result,null,2)+'\n');
  console.log(result);
}finally{await browser.close();}
