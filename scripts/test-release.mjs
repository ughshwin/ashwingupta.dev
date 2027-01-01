import fs from 'node:fs';import os from 'node:os';import assert from 'node:assert/strict';import path from 'node:path';import {validateGuide,validateSitemap,sitemapUrls,validateSitemapIndex,validateRss} from './discovery-contract.mjs';import {releaseAudit,securityHeaders,ORIGIN} from './verify-release.mjs';import {verifyReleaseLive} from './verify-release-live.mjs';import {siteRedirects} from './portfolio-data.mjs';
import {checkExternal,outboundUrls} from './check-external-live.mjs';
import {verifyPreview} from './verify-preview-live.mjs';
import {policyScriptHashes} from './sync-csp.mjs';
const xml=fs.readFileSync('dist/sitemap-0.xml','utf8'),guide=fs.readFileSync('dist/llms.txt','utf8'),urls=sitemapUrls(xml);
assert.deepEqual(validateGuide(guide,urls).length,urls.length+4);validateSitemap(xml,urls);
const index=fs.readFileSync('dist/sitemap-index.xml','utf8'),rss=fs.readFileSync('dist/rss.xml','utf8'),articleUrls=urls.filter(u=>new URL(u).pathname.startsWith('/articles/'));validateSitemapIndex(index);validateRss(rss,articleUrls);
assert.throws(()=>validateSitemapIndex(index.replace('</sitemapindex>','<sitemap><loc></loc></sitemap></sitemapindex>')));assert.throws(()=>validateSitemap(xml.replace('</urlset>','<url></url></urlset>'),urls));assert.throws(()=>validateRss(rss.replace(articleUrls[0],''),articleUrls));
for(const bad of [xml.replace('</urlset>','<url><loc></loc></url></urlset>'),xml.replace('</urlset>','<url><loc>'+urls[0]+'</loc></url></urlset>'),xml.replace(urls[0],'https://example.com/')])assert.throws(()=>validateSitemap(bad,urls));
for(const bad of [guide+'\n- [Empty]()',guide+'\n- []('+urls[0]+')',guide+'\n- [Duplicate]('+urls[0]+')',guide+'\n- [Wrong](https://example.com/)',guide.replace(urls[0],'https://www.ashwingupta.dev/no-such-route')])assert.throws(()=>validateGuide(bad,urls));
const valid=releaseAudit();assert.ok(valid.refs>0);
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'portfolio-release-test-'));try{fs.cpSync('dist',temp,{recursive:true});const file=path.join(temp,'index.html'),original=fs.readFileSync(file,'utf8');for(const [label,edit] of [['empty href',s=>s.replace('href="/work/hsbc"','href=""')],['missing asset',s=>s.replace('href="/apple-touch-icon.png"','href="/missing-icon.png"')],['inline script injection',s=>s.replace('</body>','<script>window.unapproved=true</script></body>')]]){const changed=edit(original);assert.notEqual(changed,original,label+' mutation must apply');fs.writeFileSync(file,changed);assert.throws(()=>releaseAudit(temp),undefined,label+' must fail release');}
  // A build-dependent inline module must not become approved merely by running sync:csp.
  fs.writeFileSync(file,original.replace('</body>','<script type="module">window.unapproved=true</script></body>'));
  assert.throws(()=>policyScriptHashes(temp),/inline module script not permitted/);
  fs.writeFileSync(file,original);}finally{assert.equal(path.dirname(path.resolve(temp)),path.resolve(os.tmpdir()));assert.ok(path.basename(temp).startsWith('portfolio-release-test-'));fs.rmSync(temp,{recursive:true,force:true});}const config=JSON.parse(fs.readFileSync('vercel.json'));const mutated=structuredClone(config);mutated.headers=mutated.headers.filter(r=>r.source!=='/(.*)');assert.throws(()=>securityHeaders(mutated));
const headers=securityHeaders(config),mime={'.html':'text/html','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.pdf':'application/pdf','.docx':'application/vnd.openxmlformats-officedocument.wordprocessingml.document','.txt':'text/plain'};
let fault='';
const fake=async raw=>{
 const u=new URL(raw);
 if(u.origin!==ORIGIN)return new Response(null,{status:fault==='apex'?307:308,headers:{location:ORIGIN+u.pathname}});
 if(u.pathname.startsWith('/_vercel/'))return new Response('/* hosting fixture */',{status:200,headers:{'content-type':'application/javascript'}});
 if(Object.hasOwn(siteRedirects,u.pathname))return new Response(null,{status:fault==='redirect'?302:301,headers:{location:siteRedirects[u.pathname]}});
 let f=path.join('dist',u.pathname);if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');
 const exists=fs.existsSync(f);if(!exists)f='dist/404.html';
 const h={...headers,'content-type':mime[path.extname(f)]??'application/octet-stream','cache-control':'public, max-age=31536000, immutable'};
 if(fault==='header')delete h['content-security-policy'];
 return new Response(fs.readFileSync(f),{status:exists?200:fault==='404'?200:404,headers:h});
};
assert.deepEqual((await verifyReleaseLive({fetchImpl:fake})).filter(x=>!x.ok),[]);
for(fault of ['header','redirect','apex','404'])assert.ok((await verifyReleaseLive({fetchImpl:fake})).some(x=>!x.ok),'Failed to reject '+fault);
const links=outboundUrls();assert.ok(links.length>=10);const external=await checkExternal({urls:['https://example.com/ok','https://example.com/missing','https://example.com/challenge','https://github.com/ughshwin/ScholarOS','https://www.kaggle.com/ashwingupta3012'],fetchImpl:async url=>new Response(null,{status:url.endsWith('/ok')?200:url.endsWith('/challenge')?403:404})});assert.equal(external.filter(x=>x.state==='pass').length,1);assert.equal(external.filter(x=>x.state==='broken').length,1);assert.equal(external.filter(x=>x.state==='review').length,3);
assert.equal(await verifyPreview('https://test-preview.vercel.app',{fetchImpl:async()=>new Response(null,{status:401})}),'Access protected');assert.equal(await verifyPreview('https://test-preview.vercel.app',{fetchImpl:async()=>new Response(null,{status:200,headers:{'x-robots-tag':'noindex'}})}),'Public preview is explicitly noindex');await assert.rejects(()=>verifyPreview('https://test-preview.vercel.app',{fetchImpl:async()=>new Response(null,{status:200})}));
console.log('Release regression tests passed: blank/duplicate/malformed discovery links, foreign hosts, missing headers, wrong redirects and soft 404s rejected.');
