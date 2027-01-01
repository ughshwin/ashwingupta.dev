// A mesh part, its button, and the relevant passage share a single index.
export function connectProject(root, view) {
  const preview = root.id === 'inspect';
  const reader = root.id === 'case-view';
  const panel = document.getElementById(root.querySelector('.toggle').getAttribute('aria-controls'));
  const note = panel.querySelector('p');
  const link = panel.querySelector('a');
  let remembered = 0;
  const current = panel.querySelector('span');
  const metrics = root.querySelector('.part-metrics');

  function showMetrics(part) {
    if (!part) {
      metrics.replaceChildren();
      return;
    }
    const title = document.createElement('strong');
    title.textContent = part.topic;
    const list = document.createElement('dl');
    for (const {label,value} of part.metrics) {
      const pair = document.createElement('div');
      const term = document.createElement('dt');
      const number = document.createElement('dd');
      term.textContent = label;
      number.textContent = value;
      pair.append(term,number);
      list.append(pair);
    }
    metrics.replaceChildren(title,list);
  }

  function trackPassage() {
    if (!reader || panel.hidden) return;
    const heading = document.getElementById(link.hash.slice(1));
    const box = heading?.getBoundingClientRect();
    const here = !!box?.width && link.hash === location.hash &&
      box.bottom > document.querySelector('.readnav').offsetHeight && box.top < innerHeight;
    link.hidden = here;
    current.hidden = !here;
  }

  function render(index) {
    const part = JSON.parse(root.dataset.parts)[index];
    const row = preview && document.querySelector('.project[aria-current]')?.closest('.entry');
    const open = view.expanded;
    view.choose(open ? index : -1);
    showMetrics(open ? part : null);
    if (open) remembered = index;
    if (row) {
      const url = new URL(row.querySelector('.project').href);
      const paper = url.hash.startsWith('#paper-');
      if (open && part.section) url.hash = part.section;
      link.href = url.href;
      link.textContent = paper ? 'Read paper' : open ? 'Read section' : 'Read study';
      note.textContent = open ? part.note : row.dataset.description;
    } else {
      panel.hidden = !open;
      note.textContent = open ? part.note : '';
      if (reader && open) {
        link.href = '#' + part.section;
        trackPassage();
      }
    }
  }

  function inspect(i) {
    if (!view.expanded) view.mode(true);
    render(i);
  }

  view.onMode = (open, slider) => {
    render(remembered);
    if (reader && !open && !slider) {
      // Only an explicit return to Overview moves the page. The slider
      // never takes the visitor away from their reading position.
      const jump = document.getElementById('contents');
      if (jump) {
        jump.value = '';
        jump.dispatchEvent(new Event('change'));
      }
    }
  };
  view.pins.forEach((pin,i) => {
    pin.onclick = () => inspect(i);
  });
  view.resetTopic = () => {
    remembered = 0;
    showMetrics(null);
    if (view.expanded) view.mode(false,view.x,true);
  };
  if (reader) {
    const parts = JSON.parse(root.dataset.parts);
    // A previously visited hash won't fire hashchange if the reader has
    // scrolled away or moved to a different tab. Reuse the contents picker.
    link.onclick = e => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || link.hash !== location.hash) return;
      e.preventDefault();
      const jump = document.getElementById('contents');
      jump.value = link.hash.slice(1);
      jump.dispatchEvent(new Event('change'));
    };
    window.addEventListener('scroll',trackPassage,{passive:true});
    window.addEventListener('resize',trackPassage);
    window.addEventListener('hashchange',trackPassage);
    document.querySelectorAll('[data-tab]').forEach(tab => {
      tab.addEventListener('click', () => requestAnimationFrame(trackPassage));
    });
    const sync = id => {
      const index = parts.findIndex(part => part.section === id);
      if (index >= 0) inspect(index);
      else if (view.expanded) {
        view.mode(false);
        render(remembered);
      }
    };
    root.addEventListener('study-section',event => sync(event.detail));
    // Reader and renderer load independently, including on a direct deep link.
    if (location.hash) sync(location.hash.slice(1));
  }
}

// Native disclosures are the source of truth. Closing the last row packs
// the model. Reopening it restores the last role or category inspected.
export function connectGroup(view, items) {
  let remembered = 0;
  function sync() {
    const index = items.findIndex(row => row.open);
    if (index >= 0) remembered = index;
    if (view.expanded !== (index >= 0)) view.mode(index >= 0);
    view.choose(index);
  }
  for (const item of items) item.addEventListener('toggle',sync);
  view.onMode = open => {
    items[remembered].open = open;
    sync();
  };
  view.select = i => {
    const item = items[i];
    if (!item) return;
    item.open = true;
    const heading = item.querySelector('summary');
    heading.focus({preventScroll:true});
    heading.scrollIntoView({block:'nearest'});
    sync();
  };
  sync();
}

export function connectWriting(root, view) {
  const essays = [...root.closest('section').querySelectorAll('.essay')];
  view.onMode = open => {
    for (const essay of essays) essay.querySelector('p').hidden = !open;
  };
  view.select = i => essays[i]?.click();
  for (const [i, essay] of essays.entries()) {
    essay.onpointerenter = essay.onfocus = () => {if (view.expanded) view.choose(i)};
    essay.onpointerleave = essay.onblur = () => view.choose(-1);
  }
}
