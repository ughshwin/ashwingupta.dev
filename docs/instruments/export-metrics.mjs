// Export the shipped viewer with a small project switcher for offline inspection.
// Run from the project root after building Astro. No analytics or external assets.
import {readFileSync,writeFileSync} from 'node:fs';
import {parse,serializeOuter} from 'parse5';
const read = path => readFileSync(path,'utf8');
const attr = (n,key) => n.attrs?.find(a=>a.name===key)?.value;
const walk = n => [n,...(n.childNodes??[]).flatMap(walk)];
const home = walk(parse(read('dist/index.html')));
const viewer = home.find(n=>attr(n,'id')==='paper-view');
const entries = home.filter(n=>attr(n,'data-project-id')).map(row=>({
  title:walk(row).find(n=>n.tagName==='strong').childNodes[0].value,
  model:Number(attr(row,'data-model')),
  description:attr(row,'data-description'),
  parts:JSON.parse(attr(row,'data-parts')),
  symbol:serializeOuter(walk(row).find(n=>n.tagName==='svg')),
}));
const data = text => 'data:text/javascript;base64,'+Buffer.from(text).toString('base64');
const geometry = data(read('src/lib/instruments/geometry.js'));
const controller = data(read('src/lib/instruments/viewer.js').replace('./geometry.js',geometry));
const explore = data(read('src/lib/instruments/explore.js'));
const font = 'data:font/woff2;base64,'+readFileSync('public/fonts/geist-latin-wght-normal.woff2').toString('base64');
const css = read('src/styles/instruments.css').replace('/fonts/geist-latin-wght-normal.woff2',font);
const brand = serializeOuter(walk(home.find(n=>attr(n,'class')==='brand')).find(n=>n.tagName==='svg'));
const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Project metrics | Ashwin Gupta</title>
<style>
/* ${read('public/fonts/Geist-LICENSE.txt')} */
${css}
#main{max-width:1216px;margin:auto;padding:0 5vw 36px}
#main>header{display:flex;align-items:center;justify-content:space-between;min-height:76px;border-bottom:1px solid var(--line)}
#main>header button{font-size:15px;min-height:44px}
#demo{display:grid;grid-template-columns:32% minmax(0,1fr);gap:8%;padding-top:34px}
#models{display:grid;align-content:start}
#models button{display:flex;align-items:center;gap:16px;text-align:left;padding:10px 12px;min-height:48px;border-bottom:1px solid var(--line);letter-spacing:-.02em}
#models svg{width:25px;height:25px;color:var(--muted)}
#models [aria-pressed=true]{background:var(--tint);text-decoration:underline}
#models [aria-pressed=true] svg{color:var(--accent)}
#demo h1{font-size:clamp(32px,4.2vw,54px);line-height:1.1;letter-spacing:-.057em}
#demo section{min-width:0;align-self:start;position:sticky;top:16px}
#summary{font-size:17px;color:var(--muted);margin-block:10px 24px}
#demo select{display:none}
#demo .part-detail{max-width:none}
#demo .viewport{width:100%;max-height:48svh}
@media(max-width:820px){
 #main>header{min-height:60px}
 #demo{display:block;padding-top:20px}
 #demo select{display:block;width:100%;font:600 21px Geist,sans-serif;letter-spacing:-.03em;color:var(--ink);background:var(--paper);border:1px solid var(--strong);border-radius:3px;padding:9px}
 #demo #models,#demo h1{display:none}
 #summary{font-size:16px;margin-bottom:15px}
}
</style></head>
<body><main id="main">
<header><div class="brand">${brand} ashwingupta.dev</div><button id="theme"></button></header>
<div id="demo">
 <div id="models" role="group" aria-label="Select a project"></div>
 <section aria-label="Project metrics"><h1></h1><select aria-label="Select a project"></select>
 <p id="summary"></p>${serializeOuter(viewer)}</section>
</div>
</main><script type="module">
import {initViewer} from '${controller}';
import {connectProject} from '${explore}';
const projects=${JSON.stringify(entries).replaceAll('<','\\u003c')};
const q=s=>document.querySelector(s);
document.documentElement.classList.add('enhanced');
const root=q('#paper-view'),select=q('#demo select'),theme=q('#theme');
function color(dark){
 document.documentElement.dataset.theme=dark?'dark':'light';
 theme.textContent=dark?'Light mode':'Dark mode';
}
color(matchMedia('(prefers-color-scheme:dark)').matches);
theme.onclick=()=>color(document.documentElement.dataset.theme!=='dark');
const model=initViewer(root);
connectProject(root,model);
root.classList.add('ready');
function pick(i){
 const entry=projects[i];
 model.resetTopic();
 root.querySelector('.part-detail').hidden=true;
 model.setIndex(entry.model,entry.parts,false);
 root.setAttribute('aria-label',entry.title);
 select.value=String(i);
 q('h1').textContent=entry.title;
 q('#summary').textContent=entry.description;
 [...q('#models').children].forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
}
projects.forEach((item,i)=>{
 select.add(new Option(item.title,i));
 const button=document.createElement('button');
 button.innerHTML=item.symbol;
 button.append(item.title);
 button.onclick=()=>pick(i);
 q('#models').append(button);
});
select.onchange=()=>pick(Number(select.value));
pick(0);
</script></body></html>`;
writeFileSync(new URL('Metrics.html',import.meta.url),html);

