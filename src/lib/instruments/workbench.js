import {workbenches,initialState,readState,route,candidates} from './workbench-data.js';
import {renderWorkbench,workbenchLabels} from './workbench-render.js';

const one=(root,selector)=>root.querySelector(selector);
const el=(tag,cls,content)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(content!=null)e.textContent=content;return e;};
export function initWorkbench(root){
 const entries=JSON.parse(root.dataset.entries),canvas=one(root,'canvas'),controls=one(root,'[data-wb-controls]');
 const figure=one(root,'.wb-figure'),dialog=one(root,'.wb-zoom'),enlarge=one(root,'[data-wb-enlarge]');
 const controller=new AbortController(),{signal}=controller;
 const saved=new Map();
 let disposed=false,visible=false,drawKey='',fontRevision=0;
 let entry=entries.find(e=>e.id===root.dataset.workbench),state=initialState(workbenches[entry.id]),href=entry.href;
 saved.set(entry.id,state);
 function buildControls(){
  const groups=workbenches[entry.id].controls.map(group=>{
   const g=el('div','wb-group');g.role='group';g.setAttribute('aria-label',group.label);
   const options=el('div','wb-options');
   for(const o of group.options){
    const button=el('button',null,o.label);button.type='button';button.dataset.control=group.key;button.dataset.value=o.value;
    options.append(button);
   }
   g.append(el('span',null,group.label),options);return g;
  });
  controls.replaceChildren(...groups);
 }
 function support(){
  const box=one(root,'[data-wb-support]');box.replaceChildren();box.hidden=true;
  if(entry.id==='controla'){
   const {states}=route(state);
   candidates.forEach((c,i)=>{const d=el('div','wb-candidate');d.dataset.state=states[i];d.append(el('strong',null,c.name+' / '+c.mem+' GB'),el('small',null,({selected:'Selected',capability:'Task mismatch',memory:'Insufficient VRAM',eligible:'Eligible, not selected'})[states[i]]));box.append(d)});
   box.hidden=false;
  }else if(entry.id==='scholaros'){
   for(const [i,text] of ['Policy A reduces queue delay under equivalent load.','Policy A does not reduce queue delay under equivalent load.'].entries()){
    const d=el('div','wb-candidate');d.dataset.state=state.research==='conflict'||state.research===(i?'b':'a')?'selected':'inactive';
    d.append(el('strong',null,'Claim '+(i?'B':'A')),el('small',null,text));box.append(d);
   }
   box.hidden=false;
  }
 }
 function draw(force=false){
  if(disposed||!root.isConnected||root.closest('[hidden]')||root.closest('dialog:not([open])'))return;
  const bounds=canvas.getBoundingClientRect();
  if(!bounds.width||!bounds.height||(!force&&!dialog.open&&!visible&&(bounds.bottom<-200||bounds.top>innerHeight+200)))return;
  const key=JSON.stringify([entry.id,state,Math.round(bounds.width*100)/100,Math.round(bounds.height*100)/100,dialog.open,devicePixelRatio,document.documentElement.dataset.theme,fontRevision]);
  if(key!==drawKey){
   if(!canvas.getContext('2d')){canvas.hidden=true;enlarge.hidden=true;return;}
   renderWorkbench(canvas,entry.id,state,entry);drawKey=key;
  }
  if(dialog.open){
   const labels=workbenchLabels(canvas),list=one(dialog,'[data-wb-labels]');
   if(list.textContent!==labels.join(''))list.replaceChildren(...labels.map(label=>el('li',null,label)));
   list.closest('details').hidden=!labels.length;
  }
 }
 function render(){
  const definition=workbenches[entry.id],detail=readState(entry,state);
  root.dataset.workbench=entry.id;root.setAttribute('aria-label',entry.title+' interactive study');
  for(const [name,text] of Object.entries({title:definition.title,intro:definition.description,caption:definition.caption,result:detail.result,'detail-title':detail.title,detail:detail.description})){
   one(root,'[data-wb-'+name+']').textContent=text;
  }
  one(root,'[data-wb-zoom-title]').textContent=definition.title;
  one(root,'[data-wb-zoom-summary]').textContent=detail.title+'. '+detail.description;
  for(const button of controls.querySelectorAll('button[data-control]'))button.setAttribute('aria-pressed',String(button.dataset.value===state[button.dataset.control]));
  const list=one(root,'[data-wb-metrics]');
  const metrics=detail.metrics.map(m=>{const pair=el('div');pair.append(el('dd',null,m.value),el('dt',null,m.label));return pair});
  list.replaceChildren(...metrics);
  const link=one(root,'[data-wb-section]');link.hidden=!detail.section;if(detail.section)link.href=(root.id==='inspect'?href:'').split('#')[0]+'#'+detail.section;else link.removeAttribute('href');
  support();draw();
 }
 controls.addEventListener('click',e=>{
  const button=e.target.closest('button[data-control]');if(!button)return;
  if(state[button.dataset.control]===button.dataset.value)return;
  state[button.dataset.control]=button.dataset.value;render();
 },{signal});
 enlarge.addEventListener('click',()=>{
  if(dialog.open)return;
  const space=one(dialog,'.wb-zoom-space');
  figure.style.minHeight=figure.offsetHeight+'px';
  space.append(canvas);one(dialog,'.wb-labels').open=false;dialog.showModal();space.scrollTo(0,0);draw(true);
 },{signal});
 dialog.addEventListener('close',()=>{
  figure.prepend(canvas);figure.style.removeProperty('min-height');draw();enlarge.focus({preventScroll:true});
 },{signal});
 function select(id,newHref){
  const item=entries.find(e=>e.id===id);if(!item)return;
  const nextHref=newHref||item.href;
  if(id===entry.id&&href===nextHref){draw();return;}
  href=nextHref;
  if(id!==entry.id){
   entry=item;state=saved.get(id)||initialState(workbenches[id]);saved.set(id,state);buildControls();
  }
  render();
 }
 root.addEventListener('study-section',e=>{
  if(!e.detail||readState(entry,state).section===e.detail)return;
  const definition=workbenches[entry.id];
  for(const g of definition.controls){
   const next=g.options.find(o=>readState(entry,{...state,[g.key]:o.value}).section===e.detail);
   if(next){state[g.key]=next.value;render();return;}
  }
 },{signal});
 const theme=new MutationObserver(()=>draw());theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 const size=new ResizeObserver(()=>draw());size.observe(canvas);
 const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)draw();},{rootMargin:'200px'});intersection.observe(canvas);
 document.fonts.ready.then(()=>{fontRevision++;draw();});
 // Drawing uses intrinsic coordinates. Resize is handled by CSS; only the
 // active visual is redrawn on state or theme changes.
 render();root.classList.add('ready');
 return {select,draw,destroy:()=>{disposed=true;controller.abort();theme.disconnect();size.disconnect();intersection.disconnect();}};
}
