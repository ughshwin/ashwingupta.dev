/** Prune Vite's unreachable hashed client assets, not public/download paths.
 * Astro can emit client resources for legacy components that have no route.
 * Reachability starts at *every* emitted document/public text file and walks
 * literal asset references through CSS, workers and all JS import/preload chunks.
 * Vite produces literal fingerprinted filenames for these imports. Public
 * assets are never deleted, including files accessed by external deep links.
 */
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
export function pruneBuildAssets(output='dist'){
const root=path.resolve(output),assets=path.join(root,'_astro');
const textFile=f=>/\.(?:html|m?js|css|json|xml|txt|svg|webmanifest|map)$/i.test(f);
const files=fs.readdirSync(root,{recursive:true}).map(f=>path.resolve(root,f)).filter(f=>fs.statSync(f).isFile());
const chunks=files.filter(f=>f.startsWith(assets+path.sep));
const byName=new Map(chunks.map(f=>[path.basename(f),f]));assert.equal(byName.size,chunks.length,'Hashed asset basenames must be unique');
const reachable=new Set(),queue=files.filter(f=>!f.startsWith(assets+path.sep)&&textFile(f));
for(let index=0;index<queue.length;index++){
  const source=fs.readFileSync(queue[index],'utf8');
  for(const [name,file] of byName){if(!reachable.has(file)&&source.includes(name)){reachable.add(file);if(textFile(file))queue.push(file);}}
}
const removed=chunks.filter(f=>!reachable.has(f));
assert.ok(reachable.size>0,'Refusing to prune without a reachable bundle graph');
let bytes=0;const entries=[];for(const f of removed){assert.ok(f.startsWith(assets+path.sep),'Asset outside generated bundle');const size=fs.statSync(f).size;bytes+=size;entries.push({name:path.basename(f),bytes:size});fs.unlinkSync(f);}
return {removed:removed.map(f=>path.basename(f)),bytes,reachable:reachable.size,entries};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
const result=pruneBuildAssets();
console.log(`Pruned ${result.removed.length} unreachable generated assets (${result.bytes} bytes); ${result.reachable} reachable assets retained.`);
if(process.env.PERFORMANCE_ASSET_LOG==='1'){
 const out=path.resolve('docs/performance-audit');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'pruned-assets.json'),JSON.stringify(result,null,2)+'\n');
}
}
