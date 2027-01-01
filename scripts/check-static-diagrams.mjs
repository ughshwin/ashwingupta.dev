import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto';import {parseFragment} from 'parse5';import {contentFacts} from './portfolio-data.mjs';import {resolveReferences} from '../src/content/portfolio/references.mjs';
const file='src/content/portfolio/generated/hsbc-diagrams.json';
const document=resolveReferences(JSON.parse(fs.readFileSync('src/content/portfolio/documents/work--hsbc.json','utf8')),contentFacts);
export const diagrams=document.diagrams;
export const diagramLabel=key=>document.blocks[key.replace('_mermaid','_cs_diagram_label')];
export const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
export const walk=n=>[n,...(n.childNodes??[]).flatMap(walk)];
export const attr=(n,k)=>n.attrs?.find(a=>a.name===k)?.value;
export function validateDiagrams(entries){
  assert.deepEqual(Object.keys(entries).sort(),Object.keys(diagrams).sort(),'Diagram manifest must exactly cover authored source');
  const allIds=new Set();
  for(const [key,entry] of Object.entries(entries)){
    assert.equal(entry.sourceSha256,digest(diagrams[key]),key+' stale: npm run generate:diagrams');
    const root=parseFragment(entry.svg),nodes=walk(root),svg=nodes.find(n=>n.tagName==='svg');
    assert.equal(root.childNodes.length,1,key+' single SVG root');assert.equal(root.childNodes[0],svg);
    assert.ok(entry.label===diagramLabel(key)&&attr(svg,'aria-label')===entry.label,key+' accessible diagram label');
    const box=attr(svg,'viewBox')?.split(/\s+/).map(Number);assert.ok(box?.length===4&&box.every(Number.isFinite)&&box[2]>0&&box[3]>0,key+' positive geometry');
    for(const n of nodes){
      assert.ok(!['script','iframe','object','embed','a','image','audio','video','link','form','input'].includes(n.tagName),key+' unsafe element '+n.tagName);
      for(const a of n.attrs??[]){assert.ok(!/^on/i.test(a.name)&&!['href','src','srcdoc'].includes(a.name),key+' unsafe attribute '+a.name);}
      const id=attr(n,'id');if(id){assert.ok(!allIds.has(id),key+' repeated SVG ID '+id);allIds.add(id);}
    }
    const ids=new Set(nodes.map(n=>attr(n,'id')).filter(Boolean));
    const refs=[...entry.svg.matchAll(/url\(\s*['"]?([^)'"]+)['"]?\s*\)/g)].map(m=>m[1]);assert.ok(refs.every(ref=>ref.startsWith('#')&&ids.has(ref.slice(1))),key+' nonlocal or broken SVG reference');
    assert.ok(!/@import\b|javascript:|expression\(/i.test(entry.svg),key+' unsafe style');
  }
}
if(process.argv[1]?.endsWith('check-static-diagrams.mjs')){validateDiagrams(JSON.parse(fs.readFileSync(file,'utf8')));assert.ok(!fs.existsSync('public/vendor/mermaid.min.js'),'Legacy browser renderer must not ship');console.log('Eight static diagrams verified against canonical source, IDs, labels and safe local geometry.');}
