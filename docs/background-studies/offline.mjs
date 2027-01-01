// Export the same compiled homepage and studio as a portable file:// preview.
// Full case-study navigation remains available through serve.mjs.
import { readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, serialize, parseFragment } from 'parse5';
import { rolldown } from 'rolldown';

const dir=path.dirname(fileURLToPath(import.meta.url)),dist=path.resolve(dir,'../../dist');
const raw=await readFile(path.join(dist,'index.html'),'utf8');
const document=parse(raw);
const get=(n,name)=>n.attrs?.find(a=>a.name===name)?.value;
const set=(n,name,value)=>{const a=n.attrs.find(a=>a.name===name);if(a)a.value=value;else n.attrs.push({name,value});};
const nodes=n=>[n,...(n.childNodes||[]).flatMap(nodes)];
const remove=n=>{if(n.parentNode)n.parentNode.childNodes=n.parentNode.childNodes.filter(x=>x!==n);};
const add=(parent,html)=>{for(const child of parseFragment(html).childNodes){child.parentNode=parent;parent.childNodes.push(child);}};
const text=n=>n.childNodes?.[0]?.value||'';
const safeScript=code=>code.replace(/<\/script/gi,'<\\/script');
const safeStyle=code=>code.replace(/<\/style/gi,'<\\/style');
const types={'.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.woff':'font/woff','.pdf':'application/pdf'};
const assets=new Map();
async function data(url){
  if(!url?.startsWith('/')||url.startsWith('//'))return url;
  const file=path.join(dist,url.slice(1));
  const type=types[path.extname(file)];
  if(!type)return url;
  if(!assets.has(file))assets.set(file,'data:'+type+';base64,'+(await readFile(file)).toString('base64'));
  return assets.get(file);
}
async function inlineCss(css){
  for(const match of [...css.matchAll(/url\(["']?(\/[^)'"]+)["']?\)/g)])css=css.replace(match[0],`url("${await data(match[1])}")`);
  return css;
}
const previewOrigin='http://127.0.0.1:4350';
const head=nodes(document).find(n=>n.tagName==='head');
const body=nodes(document).find(n=>n.tagName==='body');
const entries=await readdir(path.join(dist,'_astro'));
const siteFile=entries.find(name=>name.startsWith('InstrumentsLayout.astro_astro_type_script_'));
if(!siteFile)throw new Error('The current Instruments build was not found.');
for(const n of nodes(document)){
  if(n.tagName==='astro-island'){remove(n);continue;}
  if(n.tagName==='script'&&get(n,'src')){remove(n);continue;}
  if(n.tagName==='script'&&text(n).includes('@babel/helpers')){remove(n);continue;}
  if(n.tagName==='script'&&text(n).includes('astro:idle')){remove(n);continue;}
  if(n.tagName==='link'&&get(n,'rel')==='stylesheet'){
    add(head,'<style>'+safeStyle(await inlineCss(await readFile(path.join(dist,get(n,'href').slice(1)),'utf8')))+'</style>');
    remove(n);continue;
  }
  if(n.tagName==='link'&&['preload','alternate','canonical'].includes(get(n,'rel'))){remove(n);continue;}
  if(n.tagName==='link'&&get(n,'rel')==='icon'){set(n,'href',await data(get(n,'href')));continue;}
  if(n.tagName==='style'&&text(n).includes('url('))n.childNodes[0].value=await inlineCss(text(n));
  for(const key of ['src','srcset']){
    const value=get(n,key);
    if(value?.startsWith('/')&&types[path.extname(value)])set(n,key,await data(value));
  }
  if(n.tagName==='a'){
    const href=get(n,'href');
    if(href?.startsWith('/#'))set(n,'href',href.slice(1));
    else if(href==='/' )set(n,'href','#main');
    else if(href?.startsWith('/')&&!href.startsWith('//'))set(n,'href',previewOrigin+href);
  }
}
add(head,'<meta name="robots" content="noindex,nofollow"><style>'+safeStyle(await readFile(path.join(dir,'studio.css'),'utf8'))+'</style>');
const site=await rolldown({input:path.join(dist,'_astro',siteFile),plugins:[{name:'portable-preview-only',transform(code,id){
  if(!id.endsWith(siteFile))return null;
  // The canonical site navigates against the HTTP origin; a file:// snapshot
  // resolves same-page links locally and sends case readers to the preview server.
  return code.replace('new URL(e,location.origin)','new URL(e,"'+previewOrigin+'")')
    .replace('n.pathname+n.search+n.hash','(n.pathname===`/`?(n.hash||`#main`):n.href)')
    // Keep the build's recorded Kaggle values instead of requesting live data
    // from an external service when opening an offline design sample.
    .replace(/f\(\(\)=>import\(`\.\/metrics[^\x60]+`\),\[\]\)/,'void 0')
    .replaceAll('history.replaceState(', 'window.__portfolioPreviewHistory(')
    .replaceAll('import.meta.resolve','undefined').replaceAll('import.meta.url','location.href');
}}]});
const studio=await rolldown({input:path.join(dir,'studio.js')});
const siteOut=(await site.generate({format:'iife',name:'PortfolioPreview',codeSplitting:false})).output[0].code;
const studioOut=(await studio.generate({format:'iife',name:'BackgroundStudio',codeSplitting:false})).output[0].code;
add(body,'<script>window.__portfolioPreviewHistory=(state,title,url)=>{try{const next=new URL(url,location.href);history.replaceState(state,title,location.pathname+(next.hash||""));}catch{}};</script>');
add(body,'<script>'+safeScript(siteOut)+'</script>');
if(process.argv.includes('--depth'))add(body,'<script>window.__backgroundStudySet="depth";</script>');
if(process.argv.includes('--isometric'))add(body,'<script>window.__backgroundStudySet="original";window.__backgroundStudyDefault="lattice";</script>');
if(process.argv.includes('--horizon'))add(body,'<script>window.__backgroundStudySet="original";window.__backgroundStudyDefault="horizon";</script>');
const space=process.argv.find(arg=>arg.startsWith('--space='))?.split('=')[1];
const spaceFiles={'diamond-space':'Diamond-Field.html','dual-space':'Open-Corridor.html','enclosed-space':'Spatial-Tunnel.html'};
if(spaceFiles[space])add(body,'<script>window.__backgroundStudySet="original";window.__backgroundStudyDefault='+JSON.stringify(space)+';</script>');
add(body,'<script>'+safeScript(studioOut)+'</script>');
await writeFile(path.join(dir,spaceFiles[space]??(process.argv.includes('--horizon')?'Horizon-Studio.html':process.argv.includes('--isometric')?'Isometric-Studio.html':process.argv.includes('--depth')?'Depth-Studio.html':'Background-Studio.html')),serialize(document));
console.log('Wrote portable current-site homepage preview.');
