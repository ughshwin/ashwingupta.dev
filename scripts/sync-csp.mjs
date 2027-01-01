import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {parse} from 'parse5';import assert from 'node:assert/strict';
const walk=n=>[n,...(n.childNodes??[]).flatMap(walk)];const attr=(n,k)=>n.attrs?.find(a=>a.name===k)?.value;
export function inlineScriptHashes(root='dist',{rejectInlineModules=false}={}){
  const hashes=new Set();
  for(const f of fs.readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.html'))){
    for(const n of walk(parse(fs.readFileSync(path.join(root,f),'utf8')))){
      for(const a of n.attrs??[])assert.ok(!/^on\w+/i.test(a.name),f+' inline event handler not permitted by CSP: '+a.name);
      if(n.tagName!=='script'||attr(n,'src')||['application/ld+json','application/json'].includes(attr(n,'type')))continue;
      if(rejectInlineModules)assert.notEqual(attr(n,'type'),'module',f+' inline module script not permitted; emit processed JavaScript as a same-origin asset');
      const script=n.childNodes.map(c=>c.value??'').join('');
      hashes.add("'sha256-"+createHash('sha256').update(script).digest('base64')+"'");
    }
  }
  assert.ok(hashes.size,'No executable inline scripts found in built site');
  return [...hashes].sort();
}
// Historical benchmark fixtures may be inspected, but deployment policies
// must never authorize environment-dependent inline module bundles.
export function policyScriptHashes(root='dist'){return inlineScriptHashes(root,{rejectInlineModules:true});}
export function checkScriptHashes(csp,root='dist'){
  const directive=csp.split(';').map(x=>x.trim()).find(x=>x.startsWith('script-src '));assert.ok(directive&&!directive.includes('unsafe-inline')&&!directive.includes('unsafe-eval'),'Unsafe inline script policy');
  assert.deepEqual(directive.split(/\s+/).filter(x=>x.startsWith("'sha256-")).sort(),policyScriptHashes(root),'Inline script hashes drifted. Run npm run build, npm run sync:csp, then npm run build:verified.');
}
if(process.argv[1]?.endsWith('sync-csp.mjs')){
 const file='vercel.json',v=JSON.parse(fs.readFileSync(file,'utf8'));const policy=v.headers.find(h=>h.source==='/(.*)').headers.find(h=>h.key==='Content-Security-Policy');
 const hashes=policyScriptHashes();
 const script="script-src 'self' "+hashes.join(' ')+' https://va.vercel-scripts.com';
 policy.value=policy.value.replace(/script-src [^;]+/,script);
 if(!policy.value.includes('script-src-attr '))policy.value=policy.value.replace(script,script+"; script-src-attr 'none'");
 fs.writeFileSync(file,JSON.stringify(v,null,2)+'\n');console.log('Updated CSP with '+hashes.length+' exact executable inline script hashes.');
}
