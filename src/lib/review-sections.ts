function fragmentTarget(hash: string) {
  const id = hash.slice(1);
  if (!id) return null;
  try {
    return document.getElementById(decodeURIComponent(id));
  } catch {
    return document.getElementById(id);
  }
}

function revealFragment(hash: string) {
  const target = fragmentTarget(hash);
  const panel = target?.closest<HTMLElement>('.cs-tab-panel,.th-tab-panel');
  if (!panel || panel.classList.contains('active')) return null;

  const id = panel.dataset.panel;
  const toggle = [...document.querySelectorAll<HTMLButtonElement>('button[data-tab]')]
    .find(button => button.dataset.tab === id);
  toggle?.click();
  return toggle ? target : null;
}

export function trackReviewSections(sectionAlias?: string) {
  const sections = [...document.querySelectorAll<HTMLAnchorElement>('[data-review-section]')].flatMap(link => {
    const target = fragmentTarget(link.hash);
    return target ? [{ link, target }] : [];
  });
  const root = document.documentElement;
  let activeId: string | undefined;
  let ready = false;
  let frame = 0;
  let followingLink = false;

  function replaceSectionHash(id?: string) {
    const useFragment = id && id !== sectionAlias && (id !== 'hero' || sectionAlias);
    const hash = useFragment ? '#' + encodeURIComponent(id) : '';
    if (location.hash !== hash) history.replaceState(history.state, '', location.pathname + location.search + hash);
  }

  function syncSection(updateUrl: boolean) {
    const topOffset = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
    const readingLine = Math.max(topOffset + 1, Math.min(120, window.innerHeight / 4));
    const visible = sections.filter(({ target }) => target.getClientRects().length > 0);
    const atBottom = window.scrollY > 0 && window.scrollY + window.innerHeight >= root.scrollHeight - 1;
    const current = atBottom ? visible.at(-1) : visible.findLast(({ target }) => target.getBoundingClientRect().top <= readingLine);
    const nextId = current?.target.id ?? (visible[0]?.target.id === 'hero' ? 'hero' : undefined);
    if (activeId === nextId) return;
    activeId = nextId;

    for (const { link, target } of sections) {
      if (target.id === activeId) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }

    // Native anchor navigation keeps its history entry. Scrolling only updates that entry.
    if (updateUrl) replaceSectionHash(activeId);
  }

  function scheduleSync(preserveUrl = false) {
    if (!ready) return;
    followingLink ||= preserveUrl;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const updateUrl = !followingLink;
      followingLink = false;
      syncSection(updateUrl);
    });
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>('a[href]');
    if (!link?.hash || (link.target && link.target !== '_self')) return;
    if (link.origin !== location.origin || link.pathname !== location.pathname || link.search !== location.search) return;
    revealFragment(link.hash);
    scheduleSync(true);
  });

  const followLocation = () => {
    revealFragment(location.hash)?.scrollIntoView();
    scheduleSync(true);
  };
  window.addEventListener('hashchange', followLocation);
  window.addEventListener('popstate', followLocation);
  window.addEventListener('pageshow', () => scheduleSync(true));
  window.addEventListener('scroll', () => scheduleSync(), { passive: true });
  window.addEventListener('resize', () => scheduleSync());

  const initialHash = location.hash;
  const revealedTarget = revealFragment(initialHash);
  document.fonts.ready.then(() => {
    if (location.hash === initialHash) {
      if (revealedTarget) revealedTarget.scrollIntoView();
      else if (!initialHash && sectionAlias) document.getElementById(sectionAlias)?.scrollIntoView();
    }
    ready = true;
    scheduleSync(true);
  });

  return () => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    replaceSectionHash(sectionAlias ? 'hero' : undefined);
    scheduleSync(true);
  };
}
