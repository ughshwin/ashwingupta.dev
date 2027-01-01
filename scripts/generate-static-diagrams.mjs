import fs from 'node:fs';import {chromium} from '@playwright/test';import {parseFragment,serialize} from 'parse5';import {diagrams,diagramLabel,digest,walk,validateDiagrams} from './check-static-diagrams.mjs';import config from '../tools/diagram-renderer/config.mjs';
const target='src/content/portfolio/generated/hsbc-diagrams.json';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-crash-reporter','--disable-crashpad','--disable-breakpad']});
try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  await page.route('**/*',r=>r.abort()); // Trusted, offline authored definitions only.
  await page.setContent('<!doctype html><html><body style="font-family:Arial,sans-serif"><div id="render" style="width:880px"></div></body></html>');
  await page.addScriptTag({path:'tools/diagram-renderer/mermaid.min.js'});
  const entries={};
  for(const [i,[key,source]] of Object.entries(diagrams).entries()){
    const label=diagramLabel(key);
    const prefix='hsbc-diagram-'+(i+1);
    const svg=await page.evaluate(async({config,source,prefix})=>{window.mermaid.initialize(config);const result=await window.mermaid.render(prefix,source,document.getElementById('render'));return result.svg;},{config,source,prefix});
    const frag=parseFragment(svg),nodes=walk(frag),ids=new Map();
    for(const n of nodes){const a=n.attrs?.find(a=>a.name==='id');if(a){if(ids.has(a.value))throw Error('duplicate ID '+a.value);ids.set(a.value,n.tagName==='svg'?prefix:prefix+'-'+a.value);}}
    const replace=v=>v.replace(/#([\w:.-]+)/g,(m,id)=>ids.has(id)?'#'+ids.get(id):m);
    for(const n of nodes){for(const a of n.attrs??[]){if(a.name==='id')a.value=ids.get(a.value);else a.value=replace(a.value);}if(n.parentNode?.tagName==='style'&&n.nodeName==='#text')n.value=replace(n.value);}
    nodes.find(n=>n.tagName==='svg').attrs.push({name:'aria-label',value:label});
    entries[key]={sourceSha256:digest(source),label,svg:serialize(frag)};
  }
  validateDiagrams(entries);fs.writeFileSync(target,JSON.stringify(entries,null,2)+'\n');
  console.log('Authored diagrams regenerated. Rebuild and run test:diagram:browser to verify geometry and theme.');
}finally{await browser.close();}
