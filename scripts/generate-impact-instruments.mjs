import {chromium} from '@playwright/test';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {impactScenes} from './impact-instrument-scenes.mjs';

// Offline production asset generator. It deliberately uses the same lighting,
// rounded meshes and camera projection as the portfolio's original mechanisms.
// The shipped Impact UI uses these transparent raster renders, not a new GPU
// context or an animation dependency. Run with CHROMIUM_PATH if needed.
const out=path.resolve('public/instruments/impact');
const origin='https://impact-render.test';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
 args:['--disable-crash-reporter','--disable-breakpad','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage();
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin!==origin)return route.abort();
  if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Impact render</title><canvas></canvas>'});
  const files={'/geometry.js':'src/lib/instruments/geometry.js','/scenes.mjs':'scripts/impact-instrument-scenes.mjs'};
  return files[url.pathname]?route.fulfill({contentType:'text/javascript',path:path.resolve(files[url.pathname])}):route.abort();
 });
 await page.goto(origin);
 await page.evaluate(async()=>{
  const {renderer,packGeometry}=await import('/geometry.js');
  const {impactScenes,impactShapes}=await import('/scenes.mjs');
  const meshes=impactScenes.map(area=>packGeometry(impactShapes(area)));
  if(meshes.some(mesh=>!mesh.length||!mesh.every(Number.isFinite)))throw Error('Invalid instrument mesh');
  const render=renderer(i=>meshes[i]);
  if(!render)throw Error('WebGL2 not available for asset rendering');
  const canvas=document.querySelector('canvas');canvas.width=960;canvas.height=740;
  // Fit all instruments using one camera, scale and ground plane, so swapping
  // a head does not make the chassis jump or imply comparative magnitudes.
  const yaw=.51,tilt=.66,C=Math.cos(yaw),S=Math.sin(yaw),U=Math.cos(tilt),V=Math.sin(tilt);
  let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
  for(const mesh of meshes)for(let i=0;i<mesh.length;i+=11){
   const x=mesh[i],y=mesh[i+1],z=mesh[i+2],px=C*x-S*y,py=U*z-V*(S*x+C*y);
   left=Math.min(left,px);right=Math.max(right,px);bottom=Math.min(bottom,py);top=Math.max(top,py);
  }
  const scale=Math.min(canvas.width*.92/(right-left),canvas.height*.88/(top-bottom));
  const cx=-(left+right)/2,cz=-(bottom+top)/2;
  window.renderImpact=area=>{
   const index=impactScenes.indexOf(area);
   render(canvas,index,yaw,tilt,scale,[[0,0,0,0]],cz,null,cx);
   // Contact shadow remains translucent over both existing corridor themes.
   const ctx=canvas.getContext('2d'),shadowY=canvas.height/2-(bottom+cz)*scale-12;
   ctx.save();ctx.globalCompositeOperation='destination-over';
   ctx.translate(canvas.width/2,shadowY);ctx.scale(1,.23);
   const grad=ctx.createRadialGradient(0,0,35,0,0,canvas.width*.45);
   grad.addColorStop(0,'rgba(13,15,13,.25)');grad.addColorStop(.55,'rgba(13,15,13,.11)');grad.addColorStop(1,'rgba(13,15,13,0)');
   ctx.fillStyle=grad;ctx.fillRect(-canvas.width/2,-canvas.width/2,canvas.width,canvas.width);ctx.restore();
   return canvas.toDataURL('image/png').split(',')[1];
  };
 });
 fs.mkdirSync(out,{recursive:true});
 for(const area of impactScenes){
  const bytes=Buffer.from(await page.evaluate(area=>window.renderImpact(area),area),'base64');
  const image=sharp(bytes);const {width,height,hasAlpha}=await image.metadata();
  assert.equal(width,960);assert.equal(height,740);assert.equal(hasAlpha,true);
  await image.webp({quality:86,effort:6,alphaQuality:95}).toFile(path.join(out,`${area}.webp`));
  console.log(`Rendered ${area}: ${fs.statSync(path.join(out,`${area}.webp`)).size} bytes`);
 }
}finally{await browser.close()}
