// Keep the reader sequence, the catalogue and shared project URLs in sync.
// Search is limited to the project's identity, description, result and parts.
export function matches(item, area, query) {
  return (area === 'All' || area === item.category) &&
    item.search.toLowerCase().includes(query.trim().toLowerCase());
}

export let filters = new URLSearchParams(location.search);
export function refreshFilters(){filters=new URLSearchParams(location.search); }
export function destination(path) {
  const url = new URL(path,location.origin);
  if (filters.get('area') && filters.get('area') !== 'All') url.searchParams.set('area',filters.get('area'));
  if (filters.get('find')) url.searchParams.set('find',filters.get('find'));
  return url.pathname + url.search + url.hash;
}

// Passive reading updates replace, never push. Keep Astro's history index,
// its measured scroll position, and any catalogue query parameters.
export function pinLocation(path) {
  const url=new URL(path,location.origin);
  url.search=location.search;
  if(url.href===location.href)return;
  const state=history.state;
  history.replaceState(state?{...state,scrollX,scrollY}:state,'',url.pathname+url.search+url.hash);
}

export function sequence(root, all, current) {
  const area = filters.get('area') || 'All';
  const query = filters.get('find') || '';
  let items = all.filter(item=>matches(item,area,query));
  if (!items.some(item=>item.id===current)) items = all;
  const index = items.findIndex(item=>item.id===current);
  root.querySelector('#position,[data-paper-position]').textContent = (index+1)+' / '+items.length;
  for (const [rel,label,step] of [['prev','Previous',-1],['next','Next',1]]) {
    const link = root.querySelector('[rel='+rel+']');
    const item = items[(index+step+items.length)%items.length];
    link.hidden = items.length === 1;
    link.href = destination(item.path);
    link.setAttribute('aria-label',label+' project, '+item.title);
  }
}
