import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {parse} from 'parse5';import {gzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import {pathToFileURL} from 'node:url';import {profile,siteRedirects} from './portfolio-data.mjs';import {sitemapUrls,validateGuide} from './discovery-contract.mjs';import {checkScriptHashes} from './sync-csp.mjs';
export const ORIGIN=new URL(profile.siteUrl).origin;
export const localFonts={
  '/fonts/geist-latin-wght-normal.woff2':'19f9c92546aa300c312235e3125af1b81394d8db9a4bc4a425cd5b641d2d54e1',
  '/fonts/playfair-display-latin-400-1fe9ad5d.woff2':'1fe9ad5d8b2ebd8ecb8fbd05bed1e3fdfa52dae3f1a04e1c219918442fe9394d',
  '/fonts/dm-mono-latin-400-e1896b13.woff2':'e1896b13b2b1bb112fac2f9571bd6c40e118746e77a4511edbf43fbb41bf3e1e'
};
export const walk=n=>[n,...(n.childNodes??[]).flatMap(walk)];
export const attr=(n,k)=>n.attrs?.find(a=>a.name===k)?.value;
const aliases=Object.keys(JSON.parse(fs.readFileSync('src/content/portfolio/section-titles.json','utf8'))).map(x=>'/'+x);
export function securityHeaders(config=JSON.parse(fs.readFileSync('vercel.json','utf8'))){
  const rules=config.headers.filter(h=>h.source==='/(.*)');assert.equal(rules.length,1,'One global security header rule required');
  const headers=Object.fromEntries(rules[0].headers.map(h=>[h.key.toLowerCase(),h.value]));assert.equal(Object.keys(headers).length,rules[0].headers.length,'Duplicate security headers');
  for(const [k,v] of Object.entries({'x-content-type-options':'nosniff','x-frame-options':'DENY','referrer-policy':'strict-origin-when-cross-origin','permissions-policy':'camera=(), microphone=(), geolocation=(), payment=()','strict-transport-security':'max-age=31536000'}))assert.equal(headers[k],v,k);
  const csp=headers['content-security-policy'];assert.ok(csp,'Missing Content-Security-Policy');
  const kaggle=JSON.parse(fs.readFileSync('src/content/portfolio/kaggle.json','utf8'));assert.equal(csp.includes('https://www.kaggle.com'),kaggle.liveEnabled,'CSP must match Kaggle API enablement');assert.ok(!/unsafe-eval|\s\*\s|\s\*;/.test(csp),'CSP permissive wildcard/eval');
  for(const directive of ["default-src 'self'","base-uri 'self'","frame-ancestors 'none'","form-action 'self'","object-src 'self' https://ijiset.com","script-src-attr 'none'"])assert.ok(csp.split(';').map(x=>x.trim()).includes(directive),'Missing CSP rule '+directive);
  assert.match(csp,/script-src 'self' 'sha256-/,'CSP must allow only exact inline script hashes');
  assert.ok(csp.includes("font-src 'self' data:"),'Fonts must be self-hosted');
  for(const font of Object.keys(localFonts)){
    const fontRule=config.headers.find(h=>h.source===font);
    const fontCache=fontRule?.headers.find(h=>h.key.toLowerCase()==='cache-control')?.value||'';
    assert.ok(/(?:^|[, ])immutable(?:$|[, ])/i.test(fontCache)&&Number(fontCache.match(/(?:^|[, ])max-age=(\d+)/i)?.[1])>=31536000,font+' requires a one-year immutable cache rule');
  }
  return headers;
}
export function releaseAudit(root='dist'){
  root=path.resolve(root);checkScriptHashes(securityHeaders()['content-security-policy'],root);const read=file=>fs.readFileSync(path.join(root,file),'utf8');
  const canonical=sitemapUrls(read('sitemap-0.xml'));validateGuide(read('llms.txt'),canonical);
  const routes=[...canonical.map(u=>new URL(u).pathname),...aliases,'/404.html'];
  const docs=new Map();let refs=0,assets=0;const external=new Set();
  const fileAt=p=>{const file=path.resolve(root,'.'+decodeURIComponent(p));assert.ok(file===root||file.startsWith(root+path.sep),'Path escaped dist: '+p);if(!fs.existsSync(file))return null;return fs.statSync(file).isDirectory()?path.join(file,'index.html'):file;};
  const docAt=p=>{if(!docs.has(p)){const file=fileAt(p);assert.ok(file&&fs.existsSync(file),p+' missing document');docs.set(p,walk(parse(fs.readFileSync(file,'utf8'))));}return docs.get(p);};
  const checkRef=(p,raw,kind)=>{assert.ok(raw?.trim()&&raw!=='#',p+' empty or placeholder '+kind);refs++;if(raw.startsWith('data:')){assert.ok(kind!=='href'&&/^data:(image|font)\//i.test(raw),p+' disallowed data URL');return;}
    const u=new URL(raw,ORIGIN+p);assert.ok(['https:','mailto:','tel:'].includes(u.protocol)&&!u.username&&!u.password,p+' disallowed protocol '+raw);
    if(u.origin!==ORIGIN){external.add(u.href);return;}
    assert.ok(!Object.hasOwn(siteRedirects,u.pathname),p+' points at a redirect instead of final URL '+raw);
    const file=fileAt(u.pathname);assert.ok(file&&fs.existsSync(file)&&fs.statSync(file).isFile(),p+' missing '+kind+' '+raw);
    if(file.endsWith('.html')&&u.hash)assert.ok(docAt(u.pathname).some(n=>attr(n,'id')===decodeURIComponent(u.hash.slice(1))),p+' missing fragment '+raw);
    if(!file.endsWith('.html'))assets++;
  };
  for(const p of routes){
    const nodes=docAt(p),ids=new Set();
    const text=n=>attr(n,'aria-hidden')==='true'?'':n.nodeName==='#text'?n.value:n.tagName==='img'?(attr(n,'alt')??''):(n.childNodes??[]).filter(c=>!['script','style','svg'].includes(c.tagName)).map(text).join(' ');
    const name=n=>(attr(n,'aria-label')||attr(n,'aria-labelledby')?.split(/\s+/).map(id=>text(nodes.find(x=>attr(x,'id')===id)??{})).join(' ')||text(n)||attr(n,'title')||'').trim();
    const hidden=n=>{for(let x=n;x;x=x.parentNode)if(attr(x,'hidden')!==undefined||attr(x,'aria-hidden')==='true')return true;return false;};
    for(const n of nodes){
      const id=attr(n,'id');if(id){assert.ok(!ids.has(id),p+' duplicate ID '+id);ids.add(id);}
      if(n.tagName==='a'){
        const href=attr(n,'href');
        if(href===undefined&&attr(n,'hidden')!==undefined&&attr(n,'data-wb-section')!==undefined)continue;
        checkRef(p,href,'href');
        if(attr(n,'target')==='_blank')assert.ok(/(?:^|\s)(noopener|noreferrer)(?:\s|$)/.test(attr(n,'rel')??''),p+' unsafe new-tab link '+href);
      }else if(n.tagName==='link')checkRef(p,attr(n,'href'),'link');
      for(const key of ['src','poster','component-url','renderer-url'])if(attr(n,key)!==undefined)checkRef(p,attr(n,key),key);
      if(n.tagName==='object'&&attr(n,'data')!==undefined)checkRef(p,attr(n,'data'),'object data');
      if(!hidden(n)&&['a','button'].includes(n.tagName))assert.ok(name(n),p+' unnamed interactive '+n.tagName);
      if(!hidden(n)&&['input','select','textarea'].includes(n.tagName)&&attr(n,'type')!=='hidden'){const id=attr(n,'id');let wrapped=false;for(let x=n.parentNode;x;x=x.parentNode)if(x.tagName==='label')wrapped=true;assert.ok(name(n)||wrapped||(id&&nodes.some(l=>l.tagName==='label'&&attr(l,'for')===id)),p+' unlabelled input');}
      if(n.tagName==='img')assert.notEqual(attr(n,'alt'),undefined,p+' image missing alt');
      if(n.tagName==='meta'&&['og:image','twitter:image'].includes(attr(n,'name')||attr(n,'property')))checkRef(p,attr(n,'content'),'social image');
      if(attr(n,'srcset')!==undefined){for(const candidate of attr(n,'srcset').split(','))checkRef(p,candidate.trim().split(/\s+/)[0],'srcset');}
    }
    for(const n of nodes)for(const key of ['aria-controls','aria-labelledby','aria-describedby','for'])if(attr(n,key)!==undefined){for(const id of attr(n,key).trim().split(/\s+/))assert.ok(ids.has(id),p+' invalid '+key+' target '+id);}
    if(p!=='/404.html'){assert.ok(nodes.some(n=>n.tagName==='meta'&&attr(n,'name')==='twitter:image:alt'&&attr(n,'content')?.trim()),p+' missing Twitter image alt');}
    assert.ok(nodes.some(n=>n.tagName==='link'&&attr(n,'rel')==='apple-touch-icon'),p+' missing touch icon');
  }
  const security=read('.well-known/security.txt');const expires=security.match(/^Expires:\s*(.+)$/m)?.[1];assert.ok(expires&&Date.parse(expires)>Date.now(),'security.txt missing or expired');
  assert.ok(security.includes('Canonical: '+ORIGIN+'/.well-known/security.txt')&&/^Contact: (mailto:|https:)/m.test(security),'security.txt missing canonical/contact');
  assert.ok(!fs.existsSync(path.join(root,'vendor/mermaid.min.js')),'Runtime Mermaid must not ship');
  const files=fs.readdirSync(root,{recursive:true}).map(f=>path.join(root,f)).filter(f=>fs.statSync(f).isFile());
  const totalBytes=files.reduce((n,f)=>n+fs.statSync(f).size,0);const javascriptBytes=files.filter(f=>f.endsWith('.js')).reduce((n,f)=>n+fs.statSync(f).size,0);
  assert.ok(totalBytes<=6_500_000,'Release asset budget exceeded: '+totalBytes);assert.ok(javascriptBytes<=190_000,'Shipped JS budget exceeded: '+javascriptBytes);
  for(const p of routes){const f=fileAt(p);assert.ok(gzipSync(fs.readFileSync(f)).length<=60_000,p+' compressed HTML budget exceeded');}
  // Immutable binaries require a new versioned URL before any byte changes.
  for(const [font,hash] of Object.entries(localFonts)){
    assert.equal(createHash('sha256').update(fs.readFileSync(fileAt(font))).digest('hex'),hash,'Immutable font binary changed: version '+font);
  }
  for(const p of routes){
    const preloads=docAt(p).filter(n=>n.tagName==='link'&&attr(n,'as')==='font').map(n=>attr(n,'href'));
    assert.deepEqual(preloads,p.startsWith('/articles')?Object.keys(localFonts).slice(0,2):Object.keys(localFonts).slice(0,1),p+' critical fonts only');
  }
  const home=docAt('/');assert.ok(!home.some(n=>n.tagName==='astro-island'),'Do not hydrate React for the static home page');assert.ok(home.some(n=>n.tagName==='link'&&attr(n,'as')==='font'&&attr(n,'href')==='/fonts/geist-latin-wght-normal.woff2'),'Single local Geist font preload required');assert.ok(!files.some(f=>/[/\\]metrics\.[^/\\]+\.js$/.test(f))||JSON.parse(fs.readFileSync('src/content/portfolio/kaggle.json','utf8')).liveEnabled,'Parked metrics must not ship');assert.ok(home.some(n=>n.tagName==='a'&&attr(n,'href')===profile.socials.kaggle),'Kaggle contact URL must remain a direct link');
  return {documents:routes.length,refs,assets,external:external.size,totalBytes,javascriptBytes};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){securityHeaders();console.log('Release checks passed:',releaseAudit());}
