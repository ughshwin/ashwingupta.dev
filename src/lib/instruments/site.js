import {destination, filters, refreshFilters, matches, sequence} from './navigation.js';
import {connectWriting, connectGroup} from './explore.js';
import {initWorkbench} from './workbench.js';
import {connectAwards} from './awards.js';
import {connectReader} from './reader.js';
import {connectStudyIndex} from './study-index.js';
import {connectHomePins} from './section-pins.js';
import {liveEnabled as liveKaggleMetrics} from '../../content/portfolio/kaggle.json';
const one = (selector, scope = document) => scope.querySelector(selector);
const all = (selector, scope = document) => [...scope.querySelectorAll(selector)];
let pageController,activeMain;
function cleanupPage(){pageController?.abort();pageController=undefined;activeMain=undefined;}
function initPage(){
const main=one('#main');
if(!main||main===activeMain)return;
cleanupPage();activeMain=main;pageController=new AbortController();const {signal}=pageController;
refreshFilters();
const views = new Map();
const workbenches = new Map(all('.project-workbench').map(root=>[root.id,initWorkbench(root)]));
signal.addEventListener('abort',()=>{for(const view of views.values())view.destroy?.();for(const bench of workbenches.values())bench.destroy?.();},{once:true});
const menu = one('.menu');
const topButton = one('.back-top');
const home = one('#hero');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
document.documentElement.classList.add('enhanced');

if (menu) {
  document.addEventListener('click', e => {
    if (!menu.contains(e.target) || e.target.closest('a')) menu.open = false;
  },{signal});
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.open) {
      menu.open = false;
      one('summary', menu).focus();
    }
  },{signal});
}

// Native named disclosures also work without scripting. Older engines need the
// same grouping logic when an item opens, including via a model selection.
const groups = new Map();
for (const detail of all('details[name]')) {
  const name = detail.getAttribute('name');
  if (!groups.has(name)) groups.set(name, []);
  const siblings = groups.get(name);
  siblings.push(detail);
  detail.addEventListener('toggle', () => {
    if (detail.open) {
      for (const peer of siblings) if (peer !== detail) peer.open = false;
    }
  },{signal});
  const summary = one('summary', detail);
  summary.addEventListener('click', () => {
    // Collapsing a long previous item may move this heading behind the masthead.
    requestAnimationFrame(() => {
      if (signal.aborted||!detail.isConnected||!detail.open) return;
      const marker = detail.closest('.entry') || summary;
      if (marker.getBoundingClientRect().top < one('.masthead').offsetHeight)
        marker.scrollIntoView({block: 'start'});
    });
  },{signal});
}

function catalogue() {
  const rows = all('.entry');
  const items = JSON.parse(one('.catalog').dataset.index);
  const publication = one('#publication');
  const paperStudy=connectStudyIndex(publication,{signal,scroller:publication,writeHash:false});
  const paper = items.find(item=>item.path.startsWith('/#paper-'));
  const buttons = all('[data-category]');
  const search = one('#work input[type=search]');
  const preview = one('.preview');
  const previewHost = one('.collection-grid');
  const mobile = matchMedia('(max-width:680px)');
  const link = one('#open-case');
  // A tall workbench must be able to scroll to its last evidence/link while
  // the catalogue remains sticky. Use its measured height, not a guessed cap.
  const previewSize = new ResizeObserver(()=>{
    preview.style.setProperty('--workbench-height',preview.offsetHeight+'px');
  });
  previewSize.observe(preview);signal.addEventListener('abort',()=>previewSize.disconnect(),{once:true});
  let selected, inspected, category = filters.get('area') || 'All';
  if (!buttons.some(button => button.dataset.category === category)) category = 'All';
  search.value = filters.get('find') || '';
  function closeInline() {
    if(inspected) one('[data-inspect-project]',inspected).setAttribute('aria-expanded','false');
    inspected=undefined;
    preview.classList.remove('inline-preview');
    if(preview.parentElement!==previewHost)previewHost.append(preview);
  }
  function pick(row) {
    if (!row || selected === row) return;
    if(inspected && inspected!==row)closeInline();
    if (selected) one('.project', selected).removeAttribute('aria-current');
    selected = row;
    const project = one('.project', row);
    project.setAttribute('aria-current','true');
    const title = one('strong', project).textContent;
    one('.pick h3').textContent = title;
    one('.pick p').textContent = row.dataset.description;
    one('#inspect').setAttribute('aria-label',title);
    link.href = project.href;
    link.textContent = row.dataset.projectId !== paper.id ? 'Read study' : 'Read paper';
    workbenches.get('inspect')?.select(row.dataset.projectId,project.href);
  }
  function filter(value = category) {
    category = value;
    const query = search.value.trim().toLowerCase();
    for (const button of buttons)
      button.setAttribute('aria-pressed', String(button.dataset.category === value));
    filters.set('area',value);
    filters.set('find',search.value.trim());
    const visible = rows.filter((row,i) => {
      const item = items[i];
      const hidden=!matches(item,value,query);
      if(row.hidden!==hidden)row.hidden=hidden;
      const href=destination(item.path);
      for (const a of all('a',row).filter(a=>!preview.contains(a))) {
        const target=a.dataset.section?href.split('#')[0]+'#'+a.dataset.section:href;
        if(a.getAttribute('href')!==target)a.setAttribute('href',target);
      }
      if (row.hidden) one('details',row).open = false;
      return !row.hidden;
    });
    one('#count').textContent = visible.length + (visible.length === 1 ? ' project' : ' projects');
    one('#empty').hidden = !!visible.length;
    preview.hidden = !visible.length;
    if(inspected&&!visible.includes(inspected))closeInline();
    if (!visible.includes(selected)) pick(visible[0]);
    if (selected) {
      const url = new URL(one('.project',selected).href);
      link.href = url.href;
      workbenches.get('inspect')?.select(selected.dataset.projectId,url.href);
    }
  }
  for (const row of rows) {
    row.addEventListener('pointerenter', e => {if (!mobile.matches && e.pointerType === 'mouse') pick(row)},{signal});
    row.addEventListener('focusin', () => pick(row),{signal});
    one('details',row).addEventListener('toggle', e => {if (e.target.open) pick(row)},{signal});
    one('[data-inspect-project]',row).addEventListener('click',()=>{
      if(inspected===row){closeInline();return;}
      pick(row);inspected=row;row.append(preview);preview.classList.add('inline-preview');
      one('[data-inspect-project]',row).setAttribute('aria-expanded','true');
      workbenches.get('inspect')?.draw();
    },{signal});
  }
  mobile.addEventListener('change',()=>{closeInline();workbenches.get('inspect')?.draw()},{signal});
  for (const button of buttons) button.onclick = () => filter(button.dataset.category);
  search.oninput = () => filter();
  one('#empty button').onclick = () => { search.value = ''; filter('All'); search.focus(); };
  function navigate(hash) {
    const row = document.getElementById(hash)?.closest('.entry');
    if (hash === 'paper-'+paper.id) {
      sequence(publication,items,paper.id);
      if (!publication.open){publication.showModal();paperStudy?.show('',{history:false,focus:true});}
      return;
    }
    if (publication.open) publication.close();
    if (row) {
      if (row.hidden) {search.value='';filter('All');}
      pick(row);
      return;
    }
    if (!['research','work','featured','projects'].includes(hash)) return;
    search.value = '';
    filter(hash === 'research' ? 'Research' : 'All');
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (a&&!e.defaultPrevented) navigate(a.hash.slice(1));
  },{signal});
  const paperNav=one('.readnav',publication);
  publication.addEventListener('scroll',()=>paperNav.toggleAttribute('data-stuck',publication.scrollTop>0),{passive:true,signal});
  one('[data-close-paper]').onclick = () => publication.close();
  publication.onclose = () => {
    if (location.hash !== '#paper-'+paper.id) return;
    const id = 'project-'+paper.id;
    history.replaceState(history.state,'',destination('/#'+id));
    document.getElementById(id).focus();
  };
  publication.onkeydown = e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.matches('input')) return;
    if (e.key === 'ArrowRight') one('[rel=next]:not([hidden])',publication)?.click();
    if (e.key === 'ArrowLeft') one('[rel=prev]:not([hidden])',publication)?.click();
  };
  one('#journal button').onclick = () => {
    const pdf = document.createElement('object');
    const source = one('#publication .document a');
    pdf.type = 'application/pdf';
    pdf.data = source.href;
    pdf.setAttribute('aria-label',one('#paper-title').textContent);
    pdf.append(source.cloneNode(true));
    one('#journal').replaceChildren(pdf);
  };
  filter();
  return navigate;
}

if (home) {
  const awards=one('#recognition');
  if(awards)connectAwards(awards,signal);
  if(liveKaggleMetrics)import('./metrics.ts').then(({connectMetrics})=>connectMetrics(signal));
  const navigate = catalogue();
  connectHomePins(main,{signal,navigate});
}

if(!topButton)return;
const readerNav = one('.readnav[data-current]');
function updateNav() {
  readerNav?.toggleAttribute('data-stuck',scrollY > 0);
  topButton.hidden = scrollY < innerHeight || scrollY + innerHeight >= document.documentElement.scrollHeight - 90;
}
window.addEventListener('scroll', updateNav, {passive:true,signal});
updateNav();
function reset() {
  window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
  history.replaceState(history.state, '', (home ? '/' : location.pathname)+location.search);
  one('#main').focus({preventScroll:true});
}
topButton.onclick = reset;
one('.return').onclick = e => {e.preventDefault();reset()};

async function models() {
  const {initViewer} = await import('./viewer.js');
  if(signal.aborted)return;
  for (const root of all('.viewer')) {
    const view = initViewer(root);
    views.set(root.id, view);
    root.classList.add('ready');
    if (root.id === 'writing-view') {
      connectWriting(root,view);
    } else if (root.id !== 'home') {
      const items = groups.get(root.closest('section').id);
      connectGroup(view,items);
    }
  }
}
if (one('.viewer')) models().catch(error => console.error('Could not load models',error));
if (!home && one('.document')) connectReader(signal);
}
// Begin each foreground lifecycle once. Events and observers from the old
// document are aborted before the next DOM swap; the corridor is independent.
document.addEventListener('astro:before-swap',cleanupPage);
document.addEventListener('astro:after-swap',initPage);
document.addEventListener('astro:page-load',initPage);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initPage,{once:true});else initPage();
