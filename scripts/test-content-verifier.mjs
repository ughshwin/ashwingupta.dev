import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {verifyContent} from './verify-content.mjs';
import {allowsPath} from './crawler-policy.mjs';

assert.equal(allowsPath('User-agent: *\nAllow: /\nUser-agent: Claude-SearchBot\nDisallow: /research/', 'Claude-SearchBot','/research/pinns'),false);
assert.equal(allowsPath('User-agent: *\nDisallow: /work/\nAllow: /work/hsbc', 'Googlebot','/work/hsbc'),true);
assert.equal(allowsPath('User-agent: *\nDisallow: /work/*$','bingbot','/work/hsbc'),false);
assert.equal(allowsPath('User-agent: *\nDisallow: /\nUser-agent: Googlebot\nAllow: /','Googlebot','/'),true);
assert.equal(allowsPath('User-agent: Googlebot\nDisallow:\nUser-agent: Claude-SearchBot\nDisallow: /','Googlebot','/'),true);

const fixture=fs.mkdtempSync(path.join(os.tmpdir(),'portfolio-content-test-'));
try {
  fs.cpSync('dist',fixture,{recursive:true});
  const expectedPages=[...fs.readFileSync(path.join(fixture,'sitemap-0.xml'),'utf8').matchAll(/<loc>/g)].length;
  assert.equal(verifyContent(fixture).length,expectedPages);
  const home=path.join(fixture,'index.html');const good=fs.readFileSync(home,'utf8');
  const analyticsScript=[...good.matchAll(/<script\b[^>]*src="(\/_astro\/[^\"]+\.js)"[^>]*><\/script>/g)].find(match=>fs.readFileSync(path.join(fixture,match[1].slice(1)),'utf8').includes('vercel-analytics'));
  assert.ok(analyticsScript,'Expected a same-origin analytics module on the home page');
  for(const [label,mutate] of [
    ['missing landmark',s=>s.replace(/<main\b/g,'<div').replace(/<\/main>/g,'</div>')],
    ['duplicate primary heading',s=>s.replace('<h1','<h1>Extra heading</h1><h1')],
    ['missing analytics coverage',s=>s.replace('<vercel-analytics','<missing-analytics').replace('</vercel-analytics>','</missing-analytics>')],
    ['missing analytics module',s=>s.replace(analyticsScript[0],'')],
    ['duplicate analytics module',s=>s.replace(analyticsScript[0],analyticsScript[0]+analyticsScript[0])],
    ['broken link',s=>s.replace('href="/work/hsbc"','href="/work/missing"')],
    ['missing experience',s=>s.replaceAll('OutLawed','Removed employer')],
    ['missing anchor',s=>s.replace('href="/work/hsbc"','href="/work/hsbc#missing"')],
    ['indexing blocked',s=>s.replace('content="index, follow, max-snippet:-1, max-image-preview:large"','content="noindex"')],
  ]){
    fs.writeFileSync(home,mutate(good));
    assert.throws(()=>verifyContent(fixture),undefined,label+' must be rejected');
    fs.writeFileSync(home,good);
  }
  console.log('Content verifier tests passed: valid build, robot precedence, missing landmarks/experience, indexing blocks, broken links and anchors.');
} finally {
  // Remove only the exact unique fixture created above, directly within the OS temp folder.
  assert.equal(path.dirname(path.resolve(fixture)),path.resolve(os.tmpdir()));
  assert.ok(path.basename(fixture).startsWith('portfolio-content-test-'));
  fs.rmSync(fixture,{recursive:true,force:true});
}
