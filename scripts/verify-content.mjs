import { profile as contentProfile, currentEmployment as employment, experience as experienceData } from './portfolio-data.mjs';
import { formatContentDate } from '../src/content/portfolio/selectors.mjs';
const previousEmployment=experienceData.find(e=>e.id===contentProfile.previousEmploymentId);
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {parse} from 'parse5';
import {CRAWLERS, allowsPath} from './crawler-policy.mjs';

const ORIGIN = new URL(contentProfile.siteUrl).origin;
const walk = node => [node, ...(node.childNodes ?? []).flatMap(walk)];
const attr = (node, name) => node.attrs?.find(a => a.name === name)?.value;
const text = node => node.nodeName === '#text' ? node.value : ['script','style','svg','template'].includes(node.tagName) ? '' : (node.childNodes ?? []).map(text).join(' ');
const normalized = node => text(node).replace(/\s+/g,' ').trim();

export function verifyContent(root = 'dist') {
  const read = file => fs.readFileSync(path.join(root,file),'utf8');
  const pages = [...read('sitemap-0.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => new URL(m[1]).pathname);
  const docs = new Map();
  const load = pathname => {
    if (!docs.has(pathname)) docs.set(pathname, walk(parse(read((pathname === '/' ? '' : pathname.slice(1)) + '/index.html'))));
    return docs.get(pathname);
  };
  const robots = read('robots.txt');
  const scripts = new Map();
  const assetRoot = path.resolve(root,'_astro');
  const titles = new Set(), descriptions = new Set(), graph = new Map(), rows = [];
  for (const p of pages) {
    for (const bot of CRAWLERS) assert.ok(allowsPath(robots,bot,p),`${bot} blocked from ${p}`);
    const nodes = load(p);
    const one = (predicate, label) => { const matches=nodes.filter(predicate); assert.equal(matches.length,1,`${p}: exactly one ${label}`); return matches[0]; };
    assert.equal(attr(one(n=>n.tagName==='html','HTML root'),'lang'),'en',`${p}: document language`);
    assert.equal(attr(one(n=>n.tagName==='link'&&attr(n,'rel')==='canonical','canonical'),'href'),ORIGIN+p,`${p}: canonical URL`);
    for(const n of nodes.filter(n=>n.tagName==='meta'&&['robots','googlebot','bingbot'].includes(attr(n,'name')?.toLowerCase()))){
      assert.ok(!/\b(noindex|none|nosnippet)\b/i.test(attr(n,'content')??''),`${p}: restrictive indexing or snippet directive`);
    }
    const main = one(n=>n.tagName==='main'||attr(n,'role')==='main','main landmark');
    // Telemetry consumes deployment-provided public configuration, so require
    // the actual same-origin module assets instead of inline script bytes.
    const moduleSource = n => {
      const src=attr(n,'src');
      if(n.tagName!=='script'||attr(n,'type')!=='module'||!src)return '';
      const url=new URL(src,ORIGIN+p);
      if(url.origin!==ORIGIN||!url.pathname.startsWith('/_astro/')||!url.pathname.endsWith('.js'))return '';
      const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
      assert.ok(file.startsWith(assetRoot+path.sep),`${p}: script escaped built asset directory`);
      if(!scripts.has(url.pathname))scripts.set(url.pathname,fs.readFileSync(file,'utf8'));
      return scripts.get(url.pathname);
    };
    for(const [name,endpoint] of [['vercel-analytics','/insights/script.js'],['vercel-speed-insights','/speed-insights/script.js']]){
      const integration=one(n=>n.tagName===name,name);
      assert.equal((attr(integration,'data-pathname')||'').replace(/\/$/,'')||'/',p,p+': telemetry route');
      one(n=>{const source=moduleSource(n);return source.includes(name)&&source.includes(endpoint);},name+' native integration module');
    }
    assert.ok(!nodes.some(n=>n.tagName==='astro-island'),p+': static routes must not hydrate a framework island');
    const title = normalized(one(n=>n.tagName==='title','title'));
    const description = attr(one(n=>n.tagName==='meta'&&attr(n,'name')==='description','description'),'content');
    assert.ok(title && !titles.has(title),`${p}: unique nonempty title`); titles.add(title);
    assert.ok(description && !descriptions.has(description),`${p}: unique nonempty description`); descriptions.add(description);
    const content = normalized(main);
    assert.ok(content.length>200,`${p}: substantive server-rendered content`);
    const headings=walk(main).filter(n=>n.tagName==='h1');
    assert.equal(headings.length,1,`${p}: exactly one primary heading in main content`);
    if(p==='/')assert.equal(normalized(headings[0]),contentProfile.name,'The primary heading identifies the full person name');
    const ids = new Set();
    for(const n of nodes){const id=attr(n,'id');if(id){assert.ok(!ids.has(id),`${p}: duplicate ID ${id}`);ids.add(id);}}
    const links=[];
    for(const n of nodes.filter(n=>n.tagName==='a')){
      const href=attr(n,'href'); if(!href)continue;
      const target=new URL(href,ORIGIN+p); if(target.origin!==ORIGIN)continue;
      let file=path.join(root,decodeURIComponent(target.pathname));
      assert.ok(fs.existsSync(file),`${p}: broken internal link ${href}`);
      if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
      assert.ok(fs.existsSync(file),`${p}: missing target document ${href}`);
      if(file.endsWith('.html')){
        const targetNodes=load(target.pathname);
        if(target.hash)assert.ok(targetNodes.some(x=>attr(x,'id')===decodeURIComponent(target.hash.slice(1))),`${p}: missing anchor ${href}`);
        const canonical=targetNodes.find(x=>x.tagName==='link'&&attr(x,'rel')==='canonical');
        if(canonical)links.push(new URL(attr(canonical,'href')).pathname);
      }
    }
    const metadata=nodes.filter(n=>n.tagName==='script'&&attr(n,'type')==='application/ld+json').map(n=>JSON.parse(n.childNodes.map(c=>c.value??'').join('')));
    const person=metadata.find(s=>s['@type']==='Person');
    assert.ok(person.image,`${p}: Person portrait`);
    const currentRole=person.memberOf?.find(role=>role.memberOf?.name===employment.company);
    const previousRole=person.memberOf?.find(role=>role.memberOf?.name===previousEmployment.company);
    assert.equal(currentRole?.roleName,employment.role,`${p}: confirmed SkanAI title`);
    assert.equal(previousRole?.roleName,previousEmployment.role,`${p}: confirmed Coforge title`);
    assert.ok(person.memberOf.every(role => !Object.hasOwn(role, 'startDate') && !Object.hasOwn(role, 'endDate')), `${p}: employment dates belong in the Experience timeline`);
    assert.ok(!person.alumniOf.some(s=>s.name==='IIIT Bangalore'),`${p}: ongoing diploma must not be represented as completed`);
    const page=metadata.find(s=>['WebPage','ProfilePage','CollectionPage'].includes(s['@type']));
    assert.ok(page?.image,`${p}: page image metadata`);
    for(const image of [person.image,page.image]){
      const url=new URL(image);assert.equal(url.origin,ORIGIN);
      assert.ok(fs.existsSync(path.join(root,decodeURIComponent(url.pathname))),`${p}: missing metadata image`);
    }
    if(p==='/research/pinns'){
      const paper=metadata.find(s=>s['@type']==='ScholarlyArticle');
      assert.equal(paper.associatedMedia?.encodingFormat,'application/pdf');
      assert.ok(nodes.some(n=>n.tagName==='a'&&new URL(attr(n,'href')||'/',ORIGIN).href===paper.associatedMedia.contentUrl),'Whitepaper metadata must match a real page link');
    }
    if(p==='/research/scholaros'){
      const work=metadata.find(s=>s['@id']===ORIGIN+p+'#content');
      assert.equal(work['@type'],'CreativeWork');
      assert.equal(work.codeRepository,undefined,'Private repository is not advertised as public source evidence');
    }
    if(p==='/'){
      const timeline = nodes.find(node => attr(node, 'id') === 'experience');
      assert.ok(timeline, 'Experience timeline');
      const experienceText = normalized(timeline);
      assert.ok(experienceText.includes(formatContentDate(employment.start)) && experienceText.includes(formatContentDate(previousEmployment.end)), 'Confirmed dates appear in the Experience timeline');
      const publication=metadata.find(s=>s['@type']==='ScholarlyArticle'&&s.url?.includes('IJISET-NCISCT-220520.pdf'));
      assert.equal(publication?.name,'Generating MCQs using Graphs and Language Models');
      assert.equal(publication.datePublished,'2022-05','Publisher gives a month, not an invented day');
      assert.equal(publication.author[0]['@id'],person['@id']);
      assert.equal(publication.author[1].name,'Gururaja H S');
      assert.equal(page.citation?.['@id'],publication['@id']);
      assert.ok(nodes.some(n=>n.tagName==='a'&&attr(n,'href')===publication.url),'Publication metadata must match an existing visible link');
      assert.ok(nodes.some(n=>n.tagName==='meta'&&attr(n,'property')==='og:type'&&attr(n,'content')==='website'),'Citing a paper must not turn the profile into an article');
    }
    if(p==='/')for(const name of experienceData.map(entry=>entry.company))assert.ok(content.includes(name),'Missing server-rendered experience: '+name);
    graph.set(p,[...new Set(links)]);
    rows.push({path:p,words:content.split(/\s+/).length,internalDocuments:new Set(links).size});
  }
  const seen=new Set(['/']), queue=['/'];
  while(queue.length){for(const next of graph.get(queue.shift())??[])if(!seen.has(next)){seen.add(next);queue.push(next);}}
  for(const p of pages)assert.ok(seen.has(p),'Orphaned canonical page: '+p);
  return rows;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const rows=verifyContent();
  console.log(`Content checks passed: ${rows.length} reachable canonical pages; server-rendered text, experience, main landmarks, unique metadata, internal links/anchors, images, whitepaper, and ${CRAWLERS.length} crawler policies.`);
}
