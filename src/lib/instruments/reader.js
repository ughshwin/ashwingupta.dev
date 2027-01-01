import {destination,sequence} from './navigation.js';
import {connectStudyIndex} from './study-index.js';
import {connectArticlePins} from './section-pins.js';
export function connectReader(signal){
const navigation = document.querySelector('.readnav');
if (navigation) {
  sequence(navigation,JSON.parse(navigation.dataset.index),navigation.dataset.current);
  const back = document.getElementById('back');
  back.href = destination(back.getAttribute('href'));
}
const article = document.querySelector('.document');
const index = document.querySelector('.study-reader [data-study-index]');
const dialog = document.getElementById('enlarged');
const tabs = [...article.querySelectorAll('[data-tab]')];
const panels = [...article.querySelectorAll('[data-panel]')];

for (const table of article.querySelectorAll('table')) {
  const headings = [...table.querySelectorAll('thead th')];
  for (const row of table.querySelectorAll('tbody tr')) {
    Array.from(row.cells).forEach((cell,i) => {
      if (headings[i]) cell.dataset.caption = headings[i].textContent.trim();
    });
  }
}

// Shared reader owns interactive tab selection; static charts need no runtime.
function selectTab(current) {
  for (const tab of tabs) {
    tab.setAttribute('aria-pressed', String(current === tab));
    tab.classList.toggle('active', current === tab);
  }
  for (const panel of panels) panel.classList.toggle('active', panel.dataset.panel === current.dataset.tab);
}
if (tabs.length) {
  selectTab(tabs.find(button => button.classList.contains('active')) || tabs[0]);
  for (const tab of tabs) tab.addEventListener('click', () => selectTab(tab));
  article.classList.add('tabs-ready');
}

if (index) {
  const model = document.getElementById('case-view');
  const root=index.closest('.study-reader');
  const study=connectStudyIndex(root,{signal,
    activate(target){
      const panel=target.closest('[data-panel]:not(.active)');
      if(panel)tabs.find(btn=>btn.dataset.tab===panel.dataset.panel)?.click();
    },
    syncModel:id=>model.dispatchEvent(new CustomEvent('study-section',{detail:id}))
  });
  model.querySelector('[data-wb-section]')?.addEventListener('click',event=>{
    const link=event.currentTarget;
    if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||!link.hash)return;
    event.preventDefault();study.show(link.hash.slice(1));
  });
  for(const tab of tabs)tab.addEventListener('click',()=>requestAnimationFrame(study.track));
  const sync=()=>{
    if(location.hash)study.show(location.hash.slice(1),{history:false});
    else study.track();
  };
  window.addEventListener('hashchange',sync,{signal});
  sync();
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ||
        document.querySelector('dialog[open]') || event.target.closest('input,select,button,textarea,[contenteditable]')) return;
    const href = {ArrowLeft:'a[rel=prev]',ArrowRight:'a[rel=next]',Escape:'#back'}[event.key];
    if (href) document.querySelector(href+':not([hidden])')?.click();
  },{signal});
}

if (!index && location.pathname.startsWith('/articles/')) connectArticlePins(article,{signal});

if (dialog) {
  const space = dialog.querySelector('.space');
  // Mermaid's sequence renderer uses document-global fragment IDs for its
  // arrows. Two sequence diagrams share those IDs; moving one into the top
  // layer can resolve its arrows against a hidden sibling. Scope marker IDs
  // and their references to the rendered SVG, without modifying its geometry.
  const scoped = new WeakSet();
  function scopeMarkers() {
    for (const svg of article.querySelectorAll('.mermaid svg')) {
      if (!svg.id || scoped.has(svg)) continue;
      scoped.add(svg);
      const markers = [...svg.querySelectorAll('marker[id]')].filter(marker => !marker.id.startsWith(svg.id));
      if (!markers.length) continue;
      const names = new Map(markers.map(marker => [marker.id, `${svg.id}-${marker.id}`]));
      for (const marker of markers) marker.id = names.get(marker.id);
      const reference = value => value.replace(/url\(\s*(["']?)#([^\s)"']+)\1\s*\)/g,
        (match, quote, id) => names.has(id) ? `url(#${names.get(id)})` : match);
      for (const node of svg.querySelectorAll('[marker-start],[marker-mid],[marker-end],[style]')) {
        for (const key of ['marker-start','marker-mid','marker-end','style']) {
          const value = node.getAttribute(key);
          if (value && reference(value) !== value) node.setAttribute(key,reference(value));
        }
      }
      for (const style of svg.querySelectorAll('style')) {
        style.textContent = reference(style.textContent).replace(/#([\w-]+)/g,
          (match, id) => names.has(id) ? `#${names.get(id)}` : match);
      }
    }
  }
  // Both tabs retain the source's lazy Mermaid rendering lifecycle.
  scopeMarkers();
  const markerObserver=new MutationObserver(scopeMarkers);markerObserver.observe(article,{childList:true,subtree:true});
  signal.addEventListener('abort',()=>markerObserver.disconnect(),{once:true});
  // Native top-layer dialog; a click outside the centered panel dismisses it.
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right ||
        event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
  for (const diagram of article.querySelectorAll('.cs-diagram-container')) {
    const chart = diagram.querySelector('.mermaid');
    if (!chart) continue;
    const button = document.createElement('button');
    button.textContent = 'Enlarge diagram';
    button.className = 'zoom';
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-controls',dialog.id);
    diagram.append(button);
    button.onclick = () => {
      if (dialog.open) return;
      const intrinsicWidth = chart.querySelector('svg')?.viewBox.baseVal.width;
      if (intrinsicWidth > 0) {
        // Keep narrow/tall diagrams at a useful scale and let wide diagrams
        // pan on phones rather than shrinking all labels to unreadable sizes.
        space.style.setProperty('--diagram-min-width',`${Math.min(intrinsicWidth,1200)}px`);
        space.style.setProperty('--diagram-zoom-width',`${intrinsicWidth*1.35}px`);
      }
      diagram.style.minHeight = diagram.offsetHeight + 'px';
      space.append(chart);
      dialog.onclose = () => {
        button.before(chart);
        diagram.style.removeProperty('min-height');
        space.style.removeProperty('--diagram-min-width');
        space.style.removeProperty('--diagram-zoom-width');
        button.focus({preventScroll:true});
      };
      dialog.showModal();
      space.scrollTo({top:0,left:0,behavior:'instant'});
    };
  }
}

}
