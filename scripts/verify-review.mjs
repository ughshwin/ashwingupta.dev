import { profile, experience, siteRedirects, contentFacts, projects, articles } from './portfolio-data.mjs';
import { resolveReferences } from '../src/content/portfolio/references.mjs';
import { experiencePeriod } from '../src/content/portfolio/selectors.mjs';
import { darkenWhiteSvg } from '../src/lib/review-svg.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { parse } from 'parse5';

// The static design now owns canonical URLs. Check the new architecture while
// retaining the content, dark-logo, single-CV and protected-diagram guarantees.
const attr=(n,key)=>n.attrs?.find(a=>a.name===key)?.value;
const walk=n=>[n,...(n.childNodes??[]).flatMap(walk)];
const text=n=>n.nodeName==='#text'?n.value:['script','style','svg','template'].includes(n.tagName)?'':(n.childNodes??[]).map(text).join(' ');
const clean=n=>text(n).replace(/\s+/g,' ').trim();
const hasClass=(n,c)=>(attr(n,'class')||'').split(' ').includes(c);
const load=route=>walk(parse(fs.readFileSync(path.join('dist',route,'index.html'),'utf8')));
const read=name=>resolveReferences(JSON.parse(fs.readFileSync(`src/content/portfolio/${name}.json`,'utf8')),contentFacts);
const routes=[...fs.readFileSync('dist/sitemap-0.xml','utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
const instrumentOrder=read('instruments').map(item=>item.id);
const expectedRoutes=['/','/articles',...new Set(Object.values(projects.entries).map(p=>p.href).filter(h=>h.startsWith('/'))),...Object.values(articles).map(a=>'/articles/'+a.slug)];
assert.deepEqual([...routes].sort(),expectedRoutes.sort(),'Only the authoritative documents belong in the sitemap');
for(const route of routes){
  const nodes=load(route);
  assert.equal(attr(nodes.find(n=>n.tagName==='body'),'class'),'review-edition',route+' static default');
  assert.equal(nodes.filter(n=>n.tagName==='main').length,1,route+' one main');
  const detail = nodes.find(node => node.tagName === 'main');
  const contentIds = new Set(walk(detail).map(node => attr(node, 'id')).filter(Boolean));
  for (const link of nodes.filter(node => node.tagName === 'a' && attr(node,'href')?.startsWith('#'))) {
    const href = attr(link, 'href');
    assert.ok(href?.startsWith('#') && contentIds.has(href.slice(1)), route + ' local section link: ' + href);
  }
  assert.equal(nodes.filter(n=>attr(n,'data-edition-switch')!==undefined).length,0,route+' one design');
  const viewers = nodes.filter(n => hasClass(n,'viewer'));
  const workbenches = nodes.filter(n => hasClass(n,'project-workbench'));
  const isStudy = /^\/(work|research)\//.test(route);
  assert.equal(viewers.length,route==='/' ? 4 : 0,route+' non-project model count');
  assert.equal(workbenches.length,route==='/' ? 2 : isStudy ? 1 : 0,route+' project workbench count');
  assert.equal(nodes.filter(n=>n.tagName==='canvas').length,viewers.length+workbenches.length+2,route+' instrument canvases and separate corridor grid/particles');
  const corridor=nodes.filter(n=>n.tagName==='canvas'&&attr(n,'id')==='corridor-canvas');
  assert.equal(corridor.length,1,route+' one shared background');
  assert.equal(attr(corridor[0],'aria-hidden'),'true',route+' decorative background');
  assert.ok(attr(corridor[0],'hidden')!==undefined,route+' flat fallback before enhancement');
  const particleCanvas=nodes.filter(n=>n.tagName==='canvas'&&attr(n,'id')==='corridor-particles');
  assert.equal(particleCanvas.length,1,route+' one particle canvas');
  assert.equal(attr(particleCanvas[0],'aria-hidden'),'true');assert.ok(attr(particleCanvas[0],'hidden')!==undefined);
  assert.equal(nodes.filter(n=>attr(n,'id')==='corridor-blur').length,1,route+' one blur layer');
  assert.equal(nodes.filter(n=>attr(n,'data-corridor-motion')!==undefined).length,1,route+' motion control');
  for (const viewer of viewers) {
    const children = walk(viewer);
    assert.equal(children.filter(n=>n.tagName==='canvas' && attr(n,'aria-hidden')==='true').length,1,route+' decorative canvas');
    assert.ok(children.some(n=>attr(n,'type')==='range' && attr(n,'aria-label')),route+' keyboard separation control');
    assert.ok(attr(viewer,'aria-label'),route+' labelled viewer');
  }
  for(const instrument of workbenches){
    const children=walk(instrument);
    assert.equal(children.filter(n=>n.tagName==='canvas'&&attr(n,'aria-hidden')==='true').length,1,route+' illustrated workbench');
    assert.ok(children.some(n=>n.tagName==='button'&&attr(n,'data-control')&&attr(n,'aria-pressed')!==undefined),route+' native scenario controls');
    assert.ok(children.some(n=>attr(n,'data-wb-metrics')!==undefined),route+' visible evidence');
    assert.ok(attr(instrument,'aria-label'),route+' labelled instrument');
    const entries=JSON.parse(attr(instrument,'data-entries'));
    assert.equal(entries.length,attr(instrument,'id')==='inspect'?Object.keys(projects.entries).length:1,route+' correct shared project data');
  }
  if (isStudy) {
    assert.ok(workbenches.some(n=>attr(n,'id')==='case-view'),route+' case workbench');
    assert.equal(nodes.filter(n=>attr(n,'data-piece')!==undefined).length,0,route+' no generic project assembly controls');
    const nav=nodes.find(n=>hasClass(n,'readnav'));
    const id=attr(nav,'data-current'),index=instrumentOrder.indexOf(id);
    assert.equal(clean(nodes.find(n=>attr(n,'id')==='position')),(index+1)+' / '+instrumentOrder.length,'Static and enhanced reader use the complete project catalogue');
    assert.equal(clean(nodes.find(n=>attr(n,'id')==='back')),'Back to projects');
    assert.equal(attr(nodes.find(n=>attr(n,'id')==='back'),'href'),'/#project-'+id);
    for(const [rel,step] of [['prev',-1],['next',1]]) {
      const neighbor=projects.entries[instrumentOrder[(index+step+instrumentOrder.length)%instrumentOrder.length]];
      assert.ok(walk(nav).some(n=>attr(n,'rel')===rel&&attr(n,'href')===neighbor.href),route+' correct static reader neighbor '+rel);
    }
    for(const option of nodes.filter(n=>n.tagName==='option' && attr(n,'value'))) assert.ok(contentIds.has(attr(option,'value')),route+' reader destination');
  }
  const islands=nodes.filter(n=>n.tagName==='astro-island').map(n=>attr(n,'component-url'));
  assert.ok(islands.every(url=>/\/(ClockWidget|SiteAnalytics)\./.test(url)),route+' only functional enhancements hydrate');
  const topButtons = nodes.filter(node => attr(node, 'data-back-to-top') !== undefined);
  assert.equal(topButtons.length, 1, route + ' one back-to-top control');
  assert.equal(topButtons[0].tagName, 'button');
  assert.ok(walk(detail).includes(topButtons[0]), route + ' back-to-top control lives in the main reading area');
  const downloads=nodes.filter(n=>n.tagName==='a'&&attr(n,'download')===profile.resumeFilename);
  assert.equal(downloads.length,1,route+' one CV download');
  const resumeHref=attr(downloads[0],'href');
  assert.equal(path.extname(resumeHref),path.extname(profile.resumeFilename),route+' CV format');
  assert.ok(fs.existsSync(path.join('dist',resumeHref)),route+' CV asset exists');
  assert.ok(walk(nodes.find(n=>n.tagName==='footer' && hasClass(n,'inked'))).includes(downloads[0]),route+' CV lives in the site footer');
  const ribbon=nodes.filter(n=>attr(n,'id')==='awwwards');
  assert.equal(ribbon.length,1,route+' one Awwwards ribbon');
  const parts=walk(ribbon[0]),link=parts.find(n=>n.tagName==='a'),svg=parts.find(n=>n.tagName==='svg');
  assert.equal(attr(link,'href'),read('recognition').awwwards.url);
  assert.equal(attr(link,'target'),'_blank');assert.match(attr(link,'rel'),/noopener/);
  assert.equal(attr(svg,'width'),'53.08');assert.equal(attr(svg,'height'),'171.358');
  assert.equal(attr(parts.find(n=>hasClass(n,'js-color-bg')),'fill'),'black');
  assert.equal(attr(parts.find(n=>hasClass(n,'js-color-text')),'fill'),'white');
  for(const style of ['position:fixed','z-index:999','translateY(-50%)','top:50%','left:0'])assert.ok(attr(ribbon[0],'style').replace(/\s/g,'').includes(style),route+' supplied ribbon placement');
  for(const link of nodes.filter(n=>n.tagName==='a')){
    const href=attr(link,'href')||'';
    assert.ok(!/^\/(review|landing|editions)(\/|#|$)/.test(href),route+' canonical internal links: '+href);
  }
}
const home=load('/'),homeSource=home.find(n=>attr(n,'data-static-home')!==undefined);
assert.ok(homeSource,'Homepage is a native Astro template');
const section=id=>home.find(n=>attr(n,'id')===id);
const chapterOrder=['hero','about','experience','work','impact','stack','writing','recommendations','contact'];
assert.deepEqual(homeSource.childNodes.filter(n=>n.tagName==='section'&&attr(n,'id')).map(n=>attr(n,'id')),chapterOrder);
const masthead=walk(home.find(n=>hasClass(n,'masthead')));
const navIds=cls=>walk(masthead.find(n=>hasClass(n,cls))).filter(n=>n.tagName==='a').map(n=>attr(n,'href').slice(1));
assert.deepEqual(navIds('primary-nav'),['about','work','contact'],'Three primary destinations');
assert.deepEqual(navIds('menu-links'),chapterOrder.slice(1),'Full menu follows the homepage narrative');
assert.deepEqual(walk(section('home-index')).filter(n=>n.tagName==='a').map(n=>attr(n,'href').slice(1)),['about','experience','work','writing'],'Hero pieces follow the chapter order');
assert.equal(walk(section('hero')).filter(n=>n.tagName==='img').length,0,'Removed portrait stays removed');
const career=home.filter(n=>attr(n,'data-experience-id'));
assert.deepEqual(career.map(n=>attr(n,'data-experience-id')),[...experience].sort((a,b)=>b.start.localeCompare(a.start)).map(e=>e.id),'Newest experience first');
assert.ok(career.every(row=>attr(row,'open')===undefined),'All experience disclosures start closed');
for(const id of ['experience','stack','writing']){
  const model=walk(home.find(n=>attr(n,'id')===id+'-view'));
  assert.equal(attr(model[0],'data-expanded'),'false',id+' model starts assembled');
  assert.equal(attr(model.find(n=>attr(n,'class')==='toggle'),'aria-expanded'),'false');
  assert.equal(attr(model.find(n=>n.tagName==='input'),'value'),'0');
}
for(const entry of experience){
  const card=career.find(n=>attr(n,'data-experience-id')===entry.id);
  for(const value of [entry.role,entry.company,experiencePeriod(entry),...entry.bullets])assert.ok(clean(card).includes(value.replace(/\s+/g,' ').trim()),entry.id+' content retained');
}
const outsideTimeline = homeSource.childNodes.filter(node => attr(node, 'id') !== 'experience').map(clean).join(' ');
for (const entry of experience.filter(record => record.track === 'professional')) {
  assert.ok(!outsideTimeline.includes(experiencePeriod(entry)), entry.id + ' employment period appears only in Experience');
}
assert.ok(!/Best Team Award|Pat on Back|Keep It Up Award|Java Spring AI trainer/i.test(clean(career.find(n=>attr(n,'data-experience-id')==='coforge'))),'Coforge work summary excludes duplicate awards');
const awards=home.filter(n=>attr(n,'data-achievement'));
assert.deepEqual(awards.map(n=>attr(n,'data-achievement')),read('achievements').map(a=>a.id),'All awards retained');
assert.equal(walk(section('recognition')).filter(n=>n.tagName==='details').length,0,'Recognition is visible without disclosures');
assert.ok(walk(section('about')).includes(section('recognition')),'Recognition belongs to About, not a standalone chapter');
assert.ok(awards.every(n=>walk(section('recognition')).includes(n)),'All awards are in the open About subsection');
const repeat=walk(section('recognition')).find(n=>attr(n,'data-awards-repeat')!==undefined);
assert.equal(attr(repeat,'aria-hidden'),'true');assert.ok(attr(repeat,'inert')!==undefined&&attr(repeat,'hidden')!==undefined,'Visual repeat is inert and hidden before enhancement');
const recs=home.filter(n=>attr(n,'data-recommendation-id'));
for(const rec of read('recommendations')){
  const card=recs.find(n=>attr(n,'data-recommendation-id')===rec.id);
  assert.ok(card,'Recommendation '+rec.id);
  for(const value of [rec.text,rec.name,rec.title,rec.company,rec.relationship,rec.date])assert.ok(clean(card).includes(value),rec.id+' complete recommendation');
  const preview=clean(walk(card).find(n=>n.tagName==='summary'));
  assert.ok(preview.includes(rec.title)&&preview.includes(rec.company)&&!preview.includes(rec.name),rec.id+' designation and company precede name');
  assert.ok(hasClass(card.childNodes.filter(n=>n.tagName).at(-1),'recommendation-attribution'),'Attribution at bottom');
}
assert.equal(recs.length,read('recommendations').length);
const impact=read('impact'), ledger=walk(section('impact'));
assert.equal(ledger.filter(n=>n.tagName==='a').length,0,'Impact names are plain text');
assert.equal(ledger.filter(n=>hasClass(n,'ledger-record')).length,impact.entries.length,'All impact entries retained');
const areas=ledger.filter(n=>attr(n,'data-impact-results')!==undefined);
const impactOrder=impact.order.filter(category=>impact.entries.some(item=>item.category===category));
assert.deepEqual(areas.map(n=>attr(n,'data-impact-results')),impactOrder,'Impact categories follow catalogue order');
for (const area of areas) {
  const entries = impact.entries.filter(entry => entry.category === attr(area, 'data-impact-results'));
  const labels = walk(area).filter(node => hasClass(node, 'ledger-source'));
  assert.equal(labels.length, entries.length, 'Each Impact entry has a source label');
  for (const [index, entry] of entries.entries()) {
    if (!entry.projectId) continue;
    const project = projects.entries[entry.projectId];
    assert.equal(clean(labels[index]), project.shortName ?? project.displayName, 'Impact uses the shared project name for ' + entry.projectId);
  }
}
assert.deepEqual(areas.filter(n=>attr(n,'open')!==undefined).map(n=>attr(n,'data-impact-results')),impactOrder.slice(0,1),'First Impact category opens on load');
const skillCategories=walk(section('stack')).filter(n=>hasClass(n,'native-skill-category'));
assert.equal(skillCategories.length,read('skills').length,'All skill categories retained');
assert.ok(skillCategories.every(row=>attr(row,'open')===undefined),'All skill categories start closed');
const essays=walk(section('writing')).filter(n=>hasClass(n,'essay'));
assert.equal(essays.length,Object.values(articles).length,'All writing links retained');
assert.ok(essays.every(essay=>attr(essay,'href')?.startsWith('/articles/')&&attr(walk(essay).find(n=>n.tagName==='p'),'hidden')!==undefined),'Writing starts in titles-only mode with linked articles and hidden previews');
// The diagram-label disclosure is local to its modal, not a chapter accordion.
const labelDisclosures = home.filter(n=>n.tagName==='details' && hasClass(n,'wb-labels'));
assert.ok(labelDisclosures.every(node=>home.some(dialog=>dialog.tagName==='dialog'&&hasClass(dialog,'wb-zoom')&&walk(dialog).includes(node))), 'Illustration labels belong exclusively to their enlarged diagram');
const disclosures = home.filter(n=>n.tagName==='details' && !hasClass(n,'menu') && !labelDisclosures.includes(n));
assert.equal(walk(section('about')).filter(n=>n.tagName==='details').length,0,'About biography and principles are open in the two-column layout');
const customerAward=awards.find(n=>attr(n,'data-achievement')==='think-customer');
assert.equal(walk(customerAward).filter(n=>n.tagName==='img').length,2,'Pat on Back shows the company and client logos');
assert.ok(clean(customerAward).includes('HSBC project; Coforge'),'Award attribution distinguishes client work and issuer');
const groupNames = ['experience','work-overviews','impact','stack','recommendations'];
assert.deepEqual([...new Set(disclosures.map(row=>attr(row,'name')))],groupNames,'All disclosures belong to the right group');
for(const group of groupNames) {
  const rows = disclosures.filter(n=>attr(n,'name')===group);
  const owner = walk(section(group==='work-overviews'?'work':group));
  assert.ok(rows.length>1 && rows.every(row=>owner.includes(row)),group+' has its own accordion');
  assert.ok(rows.filter(n=>attr(n,'open')!==undefined).length<=1,group+' starts with at most one open item');
  assert.ok(rows.every(row=>row.childNodes.some(child=>child.tagName==='summary')),group+' native summary controls');
}
assert.ok(!home.some(n=>hasClass(n,'expand')),'No bulk expand actions');
const rows = walk(section('work')).filter(n=>attr(n,'data-project-id'));
assert.equal(clean(section('work-title')),'Projects','The complete catalogue is not called selected work');
assert.equal(clean(section('count')),rows.length+' projects','Initial project count matches all entries');
assert.equal(clean(walk(masthead.find(n=>hasClass(n,'primary-nav'))).find(n=>attr(n,'href')==='#work')),'Projects','Project menu matches its heading');
assert.equal(clean(walk(section('hero')).find(n=>hasClass(n,'primary'))),'View projects');
assert.equal(projects.entries['hsbc-voice'].displayName,'Conversational AI','Project title describes the solution rather than the technology');
assert.equal(clean(load('/work/hsbc').find(n=>n.tagName==='h1')),projects.entries['hsbc-voice'].title,'Canonical HSBC project name in the case-study heading');
assert.deepEqual(rows.map(row=>attr(row,'data-project-id')).sort(),Object.keys(projects.entries).sort(),'All projects retained');
assert.equal(new Set(rows.map(row=>attr(row,'data-project-id'))).size,rows.length,'Each project has its own workbench identity');
for(const row of rows) {
  const id = attr(row,'data-project-id');
  const anchor = walk(row).find(n=>hasClass(n,'project'));
  assert.equal(attr(anchor,'href'),projects.entries[id].href,id+' canonical project link');
  assert.equal(attr(anchor,'id'),'project-'+id,id+' return target');
  const project=projects.entries[id];
  assert.equal(clean(walk(anchor).find(n=>n.tagName==='strong')),project.shortName??project.displayName,id+' list and Impact share the same canonical label');
  assert.equal(walk(anchor).filter(node=>node.tagName==='svg').length,1,id+' symbol');
  assert.equal(walk(row).filter(node=>attr(node,'name')==='work-overviews').length,1,id+' project overview');
  const parts = JSON.parse(attr(row,'data-parts'));
  assert.equal(parts.length,3,id+' original evidence topics');
  assert.ok(walk(row).some(n=>attr(n,'data-inspect-project')===id),id+' mobile workbench entry point');
  assert.equal(new Set(parts.map(part=>part.topic)).size,3,id+' distinct topics');
  assert.ok(parts.every(part=>part.name && part.topic && part.note),id+' explanations for all parts');
  for (const part of parts) {
    assert.ok(part.metrics?.length >= 1 && part.metrics.length <= 2,id+' metrics for '+part.topic);
    for (const {value,label} of part.metrics) {
      assert.ok(label.trim() && /\d/.test(value) && !value.includes('{{'),id+' resolved and labelled figures for '+part.topic);
    }
  }
  assert.equal(new Set(parts.map(part=>JSON.stringify(part.metrics))).size,3,id+' part-specific metrics');
  const href = attr(anchor,'href');
  if (href.startsWith('/')) {
    const reader = load(href);
    const headings = reader.filter(node=>node.tagName==='h2').map(node=>attr(node,'id'));
    assert.deepEqual(JSON.parse(attr(reader.find(node=>attr(node,'id')==='case-view'),'data-entries'))[0].parts,parts,id+' same figures in preview and reader');
    assert.equal(new Set(parts.map(part=>part.section)).size,3,id+' distinct destinations');
    for (const part of parts) {
      assert.ok(part.section && headings.includes(part.section),id+' heading for '+part.topic);
      assert.ok(walk(row).some(n=>attr(n,'href')===href+'#'+part.section),id+' mobile link for '+part.topic);
    }
  } else assert.ok(parts.every(part=>part.section===null),id+' published paper has no local sections');
}
const logos = home.filter(n => n.tagName === 'img' && hasClass(n, 'rv-logo'));
const techMarks=walk(section('stack')).filter(n=>hasClass(n,'marks'));
assert.ok(techMarks.length>0&&techMarks.every(n=>!walk(n).some(el=>attr(el,'data-dark-logo')!==undefined)),'Inked technology logos do not depend on global theme');
const contact=walk(section('contact')).filter(n=>hasClass(n,'contact-link'));
assert.equal(contact.length,5,'All public contact channels retained');
assert.ok(contact.every(n=>walk(n).some(el=>el.tagName==='img'||el.tagName==='svg')),'Each contact channel has a logo or functional icon');
assert.ok(contact.some(n=>attr(n,'href')?.startsWith('mailto:')&&hasClass(n,'contact-email')),'Prominent email call to action');
for (const logo of ['hsbc-black.svg', 'kaggle.svg', 'sipp.svg']) {
  assert.ok(logos.some(n => attr(n, 'src')?.endsWith('/' + logo)), 'SVG logo ' + logo);
}
for (const img of logos) {
  const source = attr(img, 'src');
  assert.match(source, /^\/(?:logos|review-assets\/logos)\/[^?#]+\.svg$/, 'Home logo is an SVG');
  assert.ok(fs.existsSync(path.join('dist', source)), 'Logo is included in the build: ' + source);
}
const darkMarks = home.filter(n => n.tagName === 'source' && attr(n, 'data-dark-logo') !== undefined);
assert.ok(darkMarks.length > 0, 'The homepage has logos for dark mode');
for (const source of darkMarks) {
  const url = attr(source, 'srcset');
  assert.equal(attr(source, 'media'), 'screen and (prefers-color-scheme: dark)');
  assert.match(url, /^\/(?:logos|review-assets\/logos)\/[^?#]+\.svg$/, 'Dark logo is an SVG');
  assert.ok(fs.existsSync(path.join('dist', url)), 'Dark logo is included in the build: ' + url);
}
for(const [original,dark]of Object.entries(JSON.parse(fs.readFileSync('src/lib/review-svg-assets.json','utf8'))))assert.equal(fs.readFileSync('public'+dark,'utf8'),darkenWhiteSvg(fs.readFileSync('public'+original,'utf8')),dark+' changes white paint only');
const hosting=JSON.parse(fs.readFileSync('vercel.json','utf8'));
for(const [from,to]of Object.entries(siteRedirects)){
  const rule=hosting.redirects.find(r=>r.source===from);
  assert.equal(rule?.destination,to,from+' hosted destination');assert.equal(rule?.statusCode,301);
  assert.ok(fs.readFileSync(path.join('dist',from,'index.html'),'utf8').includes(to),from+' static fallback');
}
for(const id of Object.keys(read('section-titles'))){
  const nodes=load('/'+id);
  assert.equal(clean(nodes.find(n=>attr(n,'data-static-home')!==undefined)),clean(homeSource),id+' same shared homepage');
  assert.equal(attr(nodes.find(n=>n.tagName==='link'&&attr(n,'rel')==='canonical'),'href'),profile.siteUrl);
}
const baseline=JSON.parse(fs.readFileSync('docs/content-migration/before.json','utf8'));
const blocks=s=>[...s.replace(/\r\n/g,'\n').matchAll(/<(script|style)\b[\s\S]*?<\/\1>/g)].map(m=>m[0]).join('\n');
// Preserve the historic content/geometry baseline. Only the two tab owners
// have reviewed lifecycle revisions for a single persistent browser document.
const lifecycle=JSON.parse(fs.readFileSync('docs/review-rendering-baseline/runtime-lifecycle-revisions.json','utf8'));
const hardening=JSON.parse(fs.readFileSync('docs/review-rendering-baseline/release-hardening-revisions.json','utf8'));
assert.deepEqual(Object.keys(lifecycle).sort(),['src/pages/research/pinns.astro','src/pages/work/hsbc.astro']);
for(const[file,hash]of Object.entries(baseline.protectedSources).filter(([file])=>/^src\/pages\/(work|research|articles)\//.test(file))){
 const revision=lifecycle[file];if(revision)assert.equal(revision.previous,hash,file+' original protected hash');
 const release=hardening.protectedScripts[file];if(release)assert.equal(release.previous,revision?.approved||hash,file+' previous lifecycle hash');
 assert.equal(crypto.createHash('sha256').update(blocks(fs.readFileSync(file,'utf8'))).digest('hex'),release?.approved||revision?.approved||hash,file+' protected scripts/styles');
}
const hsbc=load('/work/hsbc');
assert.deepEqual(hsbc.filter(n=>hasClass(n,'mermaid')).map(n=>attr(n,'data-diagram-source')?.trim()),baseline.pages['/work/hsbc'].diagrams.map(s=>s.trim()),'All eight diagram definitions retained');
assert.equal(hsbc.filter(n=>hasClass(n,'mermaid')&&walk(n).some(child=>child.tagName==='svg')).length,8,'All eight diagrams server rendered');
assert.ok(!fs.existsSync('dist/vendor/mermaid.min.js'),'Legacy Mermaid runtime absent from build');
assert.equal(hsbc.filter(n=>hasClass(n,'cs-tab-panel')).length,2,'HSBC both panels');
assert.equal(load('/research/pinns').filter(n=>hasClass(n,'th-tab-panel')).length,2,'PINNs both panels');
assert.ok(!fs.readdirSync('dist/_astro').some(name=>/^(App|ProjectDetailApp|AIBackground|Entrance)\./.test(name)),'Animated application is absent from the build');
const geometryFile='docs/review-rendering-baseline/static-mermaid-geometry.json';
assert.deepEqual(JSON.parse(fs.readFileSync(geometryFile,'utf8')),JSON.parse(fs.readFileSync('docs/review-rendering-baseline/mermaid-geometry.json','utf8')),'All eight rendered diagrams: both tabs at desktop and phone widths');
const renderedStyles=JSON.parse(fs.readFileSync('docs/review-rendering-baseline/static-verified-styles.json','utf8'));
const performanceRevisions=JSON.parse(fs.readFileSync('docs/review-rendering-baseline/performance-revisions.json','utf8'));
const typographyRevisions=JSON.parse(fs.readFileSync('docs/review-rendering-baseline/typography-revisions.json','utf8'));
const mobileRevisions=JSON.parse(fs.readFileSync('docs/review-rendering-baseline/mobile-final-revisions.json','utf8'));
for(const file of Object.keys(mobileRevisions.files))assert.ok(renderedStyles.files[file],file+' approved mobile revision refers to original baseline');
for(const[file,hash]of Object.entries(renderedStyles.files)){
 const release=hardening.files[file],performance=performanceRevisions[file],typography=typographyRevisions.files[file],mobile=mobileRevisions.files[file];
 if(release)assert.equal(release.previous,hash,file+' previous verified hash');
 if(performance)assert.equal(performance.previous,release?.approved||hash,file+' previous performance baseline');
 if(typography)assert.equal(typography.previous,performance?.approved||release?.approved||hash,file+' previous typography baseline');
 if(mobile)assert.equal(mobile.previous,typography?.approved||performance?.approved||release?.approved||hash,file+' previous responsive baseline');
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(release?.relocatedTo||file,'utf8').replace(/\r\n/g,'\n')).digest('hex'),mobile?.approved||typography?.approved||performance?.approved||release?.approved||hash,file+' changed since browser geometry verification');
}
for(const[file,revision]of Object.entries({...typographyRevisions.additionalFiles,...mobileRevisions.additionalFiles})){
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')).digest('hex'),revision.approved,file+' changed since typography verification');
}
console.log(`Static-site checks passed: ${routes.length} canonical documents, ${Object.keys(siteRedirects).length} redirects, native shared homepage, ribbon, single CV, dark logos, all content records and protected diagrams.`);
