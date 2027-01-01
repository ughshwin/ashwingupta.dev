// Run with Node after the Astro build. Compare primary source documents to the offline readers.
import {readFileSync} from 'node:fs';
import {parse} from 'parse5';
import {strict as assert} from 'node:assert';
import {projects} from '../../scripts/portfolio-data.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const get=(el,key)=>el.attrs?.find(a=>a.name===key)?.value;
const type=(el,name)=>(get(el,'class')||'').split(' ').includes(name);
const tree=el=>[el,...(el.childNodes||[]).flatMap(tree)];
function copy(el){
 if(type(el,'map')||type(el,'mermaid'))return '[architecture diagram]';
 if(el.tagName==='script'||el.tagName==='style')return '';
 if(el.nodeName==='#text')return el.value;
 return (el.childNodes||[]).map(copy).join('');
}
const body=n=>copy(n).replace(/\s+/g,' ').trim();
const links=n=>tree(n).filter(v=>v.tagName==='a'&&!type(v,'back-link')).map(el=>new URL(get(el,'href'),'https://www.ashwingupta.dev/').href);
const html=read('Instruments.html'),elements=tree(parse(html));
const ids=elements.map(el=>get(el,'id')).filter(Boolean);
assert.equal(new Set(ids).size,ids.length,'Duplicate fragment IDs');
for(const el of elements.filter(el=>el.tagName==='a')){
 const dest=get(el,'href');if(dest?.startsWith('#'))assert.ok(ids.includes(dest.slice(1)),dest);
}
let readers=0,diagrams=0;
for(const [key,record] of Object.entries(projects.entries)){
 const copyEl=elements.find(n=>get(n,'id')==='case-'+key);
 assert.ok(copyEl,key);
 if(!record.href.startsWith('/')){assert.ok(links(copyEl).includes(record.href),key);continue}
 const page=tree(parse(read('../../dist'+record.href+'/index.html')));
 const source=page.find(el=>type(el,'case-study-body')||type(el,'thinking-body'));
 assert.ok(source,record.href);
 assert.equal(body(copyEl),body(source),key+' text');
 assert.deepEqual(links(copyEl),links(source),key+' references');
 const maps=tree(copyEl).filter(n=>type(n,'map'));
 assert.equal(maps.length,tree(source).filter(n=>type(n,'mermaid')).length,key+' figures');
 for(const m of maps){
  assert.ok(tree(m).some(n=>type(n,'node')||type(n,'actor')),key+' empty diagram');
 }
 readers++;diagrams+=maps.length;
}
assert.equal(readers,12);assert.equal(diagrams,8);
assert.equal(elements.filter(el=>type(el,'project')).length,13);
console.log({readers,diagrams,publication:'Linked',textAndLinks:'Match'});
