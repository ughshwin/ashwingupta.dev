import {homeContents} from '../../content/portfolio/home.ts';
import {pinLocation} from './navigation.js';

// The live sitemap identifies the root document, not the individual section
// aliases. Reuse the public alias paths from the site's existing route map;
// Writing is an anchored homepage section, not the separate /articles index.
const homeRoutes=[{id:'hero',path:'/'},...homeContents];
const legacyWork=new Set(['featured','projects','research','work']);
const idForPath=path=>{const normalized=path.replace(/\/$/,'')||'/';return legacyWork.has(normalized.slice(1))?'work':homeRoutes.find(route=>route.path===normalized)?.id};
const isHomePath=path=>path==='/'||!!idForPath(path);
function fragment(){
 try{return decodeURIComponent(location.hash.slice(1));}catch{return location.hash.slice(1)}
}

function observe(root,targets,update,signal) {
 let frame=0;
 const schedule=()=>{if(!signal.aborted&&!frame)frame=requestAnimationFrame(()=>{frame=0;if(root.isConnected&&!signal.aborted)update()})};
 const resize=new ResizeObserver(schedule);
 resize.observe(root);for(const target of targets)resize.observe(target);
 window.addEventListener('scroll',schedule,{passive:true,signal});
 window.addEventListener('resize',schedule,{passive:true,signal});
 signal.addEventListener('abort',()=>{resize.disconnect();cancelAnimationFrame(frame)},{once:true});
 return schedule;
}

export function connectHomePins(root,{signal,navigate}){
 const entries=homeRoutes.map(route=>({...route,element:root.querySelector('#'+route.id)})).filter(entry=>entry.element);
 const navLinks=[...document.querySelectorAll('.masthead nav a')];
 let ready=false,lastMarked;
 const modal=()=>document.querySelector('#publication[open]');
 const owner=id=>{
  if(legacyWork.has(id)||id.startsWith('paper-'))return entries.find(entry=>entry.id==='work');
  const target=document.getElementById(id);
  return target?entries.find(entry=>entry.element.contains(target)):undefined;
 };
 function mark(entry){
  if(entry===lastMarked)return;lastMarked=entry;
  for(const link of navLinks){
   if(link.hash==='#'+entry.id)link.setAttribute('aria-current','location');
   else link.removeAttribute('aria-current');
  }
 }
 function pin(entry){
  if(!entry||modal()||!isHomePath(location.pathname))return;
  const id=fragment();
  // Preserve purposeful deep links (selected project, awards, etc.) while
  // the visitor remains in their owning section. The next chapter replaces it.
  if(id&&id!==entry.id&&!legacyWork.has(id)&&owner(id)===entry)return;
  pinLocation(entry.path);
 }
 function currentEntry(){
  const bottom=scrollY>0&&scrollY+innerHeight>=document.documentElement.scrollHeight-3;
  return bottom?entries.at(-1):entries.findLast(entry=>entry.element.getBoundingClientRect().top<=innerHeight*.35)||entries[0];
 }
 function track(){
  if(!ready||modal()||!isHomePath(location.pathname))return;
  const active=currentEntry();mark(active);pin(active);
 }
 const schedule=observe(root,entries.map(entry=>entry.element),track,signal);

 function followLocation({restore=false}={}){
  if(!isHomePath(location.pathname))return;
  const hash=fragment(),id=hash||idForPath(location.pathname)||'';
  if(!id){modal()?.close();schedule();return;}
  const entry=owner(id);
  // On browser history traversal Astro has already restored the scroll offset.
  // A matching section must not snap back to its beginning.
  if(restore&&!hash&&scrollY>0&&entry===currentEntry()){mark(entry);pin(entry);schedule();return;}
  // A path alias is a direct entry to the same home document. In production
  // Vercel serves '/' for these URLs, so body.dataset.route cannot identify it.
  if(fragment()||id==='work'){
   // Catalogue state may already have been restored from area/find.
   const query=new URLSearchParams(location.search);
   if(!(legacyWork.has(id)&&(query.has('area')||query.has('find'))))navigate(id);
  }else modal()?.close();
  const target=document.getElementById(id)||entry?.element;
  if(target&&!modal()){
   if(target.matches('details'))target.open=true;
   target.scrollIntoView({block:'start',behavior:'instant'});
   if(entry){mark(entry);pin(entry);}
  }
  schedule();
 }
 window.addEventListener('hashchange',()=>followLocation(),{signal});
 window.addEventListener('popstate',()=>{if(isHomePath(location.pathname))followLocation({restore:true});},{signal});
 document.fonts.ready.then(()=>{
  if(signal.aborted)return;
  ready=true;
  followLocation({restore:true});
  schedule();
 });
}

export function connectArticlePins(root,{signal}){
 if(!root)return;
 const basePath=location.pathname;
 const headings=[...root.querySelectorAll('h2[id]')];
 if(!headings.length)return;
 let ready=false;
 function track(){
  if(!ready||location.pathname!==basePath)return;
  const bottom=scrollY>0&&scrollY+innerHeight>=document.documentElement.scrollHeight-3;
  const target=bottom?headings.at(-1):headings.findLast(heading=>heading.getBoundingClientRect().top<=innerHeight*.28);
  pinLocation(basePath+(target?'#'+target.id:''));
 }
 const schedule=observe(root,headings,track,signal);
 function follow(){
  if(location.pathname!==basePath)return;
  const target=headings.find(heading=>heading.id===fragment());
  if(target)target.scrollIntoView({block:'start',behavior:'instant'});
  schedule();
 }
 window.addEventListener('hashchange',follow,{signal});
 document.fonts.ready.then(()=>{if(!signal.aborted){ready=true;follow();schedule();}});
}
