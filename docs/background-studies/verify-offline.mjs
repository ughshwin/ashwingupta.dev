import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { studies } from './studies.js';
import { readFile, writeFile } from 'node:fs/promises';
const here=path.dirname(fileURLToPath(import.meta.url));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[],network=[];
try {
  const page=await browser.newPage({viewport:{width:1280,height:820},colorScheme:'light'});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  await page.goto(pathToFileURL(path.join(here,'Background-Studio.html')).href);
  await page.waitForSelector('#home.ready');
  await page.locator('#studio-pause').click();
  for(const study of studies){
    await page.locator('#studio-mode').selectOption(study.id);
    assert.equal(await page.locator('body').getAttribute('data-background-study'),study.id);
  }
  await page.locator('#studio-mode').selectOption('blueprint');
  await page.locator('#studio-collapse').click();
  await page.screenshot({path:path.join(here,'renders','offline.png')});
  await page.locator('#work input[type=search]').fill('Controla');
  assert.equal(await page.locator('#count').innerText(),'1 project');
  assert.match(await page.locator('#open-case').getAttribute('href'),/^http:\/\/127\.0\.0\.1:4350\/research\/controla/);
  assert.deepEqual(network,[],'offline preview does not request external assets');
  assert.deepEqual(errors,[]);
  const report=JSON.parse(await readFile(path.join(here,'verification.json'),'utf8'));
  report.portable={allStudies:studies.length,models:true,search:true,caseLinks:'local server',networkRequests:network.length,pageErrors:errors.length};
  await writeFile(path.join(here,'verification.json'),JSON.stringify(report,null,2)+'\n');
  console.log(report.portable);
}finally{await browser.close();}
