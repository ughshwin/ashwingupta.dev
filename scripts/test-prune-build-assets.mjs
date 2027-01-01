import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {pruneBuildAssets} from './prune-build-assets.mjs';
const root=fs.mkdtempSync(path.join(os.tmpdir(),'portfolio-chunk-graph-'));
try{
 const write=(f,s)=>{const p=path.join(root,f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,s)};
 write('index.html','<script src="/_astro/entry.hash.js"></script>');
 write('articles/index.html','<link rel="stylesheet" href="/_astro/layout.hash.css">');
 write('manifest.json','{"icon":"/_astro/icon.hash.svg"}');
 write('_astro/entry.hash.js','new Worker(new URL("./worker.hash.js",import.meta.url)); import("./lazy.hash.js")');
 write('_astro/worker.hash.js','import "./shared.hash.js"');
 write('_astro/lazy.hash.js','import "./shared.hash.js"');
 write('_astro/shared.hash.js','export const count=1');
 write('_astro/layout.hash.css','@font-face{src:url(font.hash.woff2)}');
 write('_astro/font.hash.woff2','font');
 write('_astro/icon.hash.svg','<svg/>');
 write('_astro/unused.hash.js','import "./orphan.hash.js"');
 write('_astro/orphan.hash.js','unused');
 write('public-download.pdf','must never be pruned');
 const result=pruneBuildAssets(root);
 assert.deepEqual(result.removed.sort(),['orphan.hash.js','unused.hash.js']);
 assert.equal(result.reachable,7);
 assert.ok(fs.existsSync(path.join(root,'public-download.pdf')));
 assert.deepEqual(pruneBuildAssets(root).removed,[]);
 fs.writeFileSync(path.join(root,'index.html'),'');fs.writeFileSync(path.join(root,'articles/index.html'),'');fs.writeFileSync(path.join(root,'manifest.json'),'{}');
 assert.throws(()=>pruneBuildAssets(root),/Refusing to prune/);
 console.log('Asset graph verified: document, worker, dynamic import, CSS/font and manifest roots; public files retained; empty graph fails closed.');
}finally{assert.equal(path.dirname(path.resolve(root)),path.resolve(os.tmpdir()));assert.ok(path.basename(root).startsWith('portfolio-chunk-graph-'));fs.rmSync(root,{recursive:true,force:true});}
