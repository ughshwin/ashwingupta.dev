import { contactCopy } from '../content/portfolio/contact';
import { chromeCopy, formatChrome } from '../content/portfolio/chrome';
import { getKaggleFreshness } from '../content/portfolio/impact';
import { formatAchievementMetrics } from '../content/portfolio/achievements';
import { profile } from '../content/portfolio/profile';
import { originalPath, sectionIds } from './edition-routes';
import { trackReviewSections } from './review-sections';
import { subscribeKaggleStats, getKaggleSnapshot, KAGGLE_RECORDED_COUNTS, formatKaggleCount } from './kaggle-stats';
import { fmtElapsed, fmtCoord } from './portfolio/readouts';

// Functional enhancements only. All portfolio text is already in the document.
const logical = originalPath(location.pathname.replace(/\/$/, '') || '/');
const sectionAlias = sectionIds.find(id => logical === '/' + id);
let activeFeedback: HTMLElement | undefined;
let feedbackTimer: ReturnType<typeof setTimeout>;
function announce(message: string, target: HTMLElement) {
  if (activeFeedback) activeFeedback.hidden = true;
  const entry = target.closest<HTMLElement>('.rv-rail-socials') || target.querySelector<HTMLElement>(':scope > div > div') || target;
  let feedback = entry.querySelector<HTMLElement>(':scope > .rv-copy-feedback');
  if (!feedback) {
    feedback = document.createElement('span');
    feedback.className = 'rv-copy-feedback';
    feedback.setAttribute('role', 'status');
    feedback.setAttribute('aria-live', 'polite');
    entry.append(feedback);
  }
  activeFeedback = feedback;
  const banner = feedback;
  banner.textContent = message; banner.hidden = false;
  clearTimeout(feedbackTimer); feedbackTimer = setTimeout(() => { banner.hidden = true; }, 2400);
}
document.addEventListener('click', async event => {
  const target = (event.target as Element).closest<HTMLElement>('a,button');
  if (!target) return;
  if (target.matches('[data-review-copy],a[href^="mailto:"]')) {
    event.preventDefault();
    const email = target.getAttribute('href')?.replace('mailto:','') || profile.email;
    try { await navigator.clipboard.writeText(email); announce(contactCopy.feedback.email_copied, target); }
    catch { announce(contactCopy.feedback.email_copy_failed, target); }
  }
});

// Keep the original switching/rendering handlers. Add keyboard and ARIA state
// around them; never replace Mermaid initialization or the two panel bodies.
document.querySelectorAll<HTMLElement>('.cs-tab-toggle,.th-tab-toggle').forEach((group,groupIndex) => {
  group.setAttribute('role','tablist');
  group.setAttribute('aria-label',group.classList.contains('cs-tab-toggle') ? chromeCopy.runtime.caseTabsLabel : chromeCopy.runtime.researchTabsLabel);
  const buttons = [...group.querySelectorAll<HTMLButtonElement>('button')];
  const update = () => buttons.forEach((button,index) => {
    const active = button.classList.contains('active');
    const panel = document.querySelector<HTMLElement>(`[data-panel="${button.dataset.tab}"]`)!;
    button.id ||= `review-tab-${groupIndex}-${index}`;
    panel.id ||= `review-panel-${groupIndex}-${index}`;
    button.setAttribute('role','tab'); button.setAttribute('aria-selected',String(active));
    button.setAttribute('aria-controls',panel.id); button.tabIndex = active ? 0 : -1;
    panel.setAttribute('role','tabpanel'); panel.setAttribute('aria-labelledby',button.id);
  });
  buttons.forEach((button,index) => {
    button.addEventListener('click',update);
    button.addEventListener('keydown',event => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(event.key==='ArrowRight'?1:buttons.length-1))%buttons.length;
      buttons[next].click(); buttons[next].focus();
    });
  }); update();
});
const requestedTab = new URLSearchParams(location.search).get('tab');
if (requestedTab) [...document.querySelectorAll<HTMLButtonElement>('.cs-tab-btn,.th-tab-btn')].find(button=>button.dataset.tab===requestedTab)?.click();
const scrollToTop = trackReviewSections(sectionAlias);

// Reuse the original dataset store, formatting, fallback and freshness semantics.
const kaggleHighlights = [...document.querySelectorAll<HTMLElement>('.rv-highlights .rv-serif')]
  .filter(element => element.textContent?.trim() === formatAchievementMetrics(KAGGLE_RECORDED_COUNTS));
function renderKaggle() {
  const { stats, status } = getKaggleSnapshot();
  const counts = stats || KAGGLE_RECORDED_COUNTS;
  document.querySelectorAll<HTMLElement>('[data-kaggle-stat]').forEach(row => {
    const key = row.dataset.kaggleStat as 'downloads' | 'views';
    const value = formatKaggleCount(counts[key]);
    const readout = row.querySelector<HTMLElement>('[data-kaggle-value]');
    if (readout) readout.textContent = value;
    const freshness = row.querySelector<HTMLElement>('[data-kaggle-freshness]');
    if (freshness) {
      const presentation = getKaggleFreshness({ stats, status });
      freshness.textContent = presentation.label;
      freshness.title = presentation.detail;
    }
  });
  kaggleHighlights.forEach(element => { element.textContent = formatAchievementMetrics(counts); });
}
if (document.querySelector('[data-kaggle-stat]')) { subscribeKaggleStats(renderKaggle); renderKaggle(); }

const utilities = document.querySelector('.rv-utilities')!;
const sessionReadout = utilities.querySelector('[data-session]')!;
const coordinates = utilities.querySelector('[data-coords]')!;
const backToTop = document.querySelector<HTMLButtonElement>('[data-back-to-top]')!;
const readingFill = backToTop.querySelector('[data-reading-fill]')!;
const readingDescription = document.getElementById('rv-reading-description')!;
const backToTopLabel = backToTop.title;
coordinates.textContent = formatChrome(chromeCopy.runtime.coordinatesTemplate, {x:fmtCoord(0),y:fmtCoord(0)});

const root = document.documentElement;
const main = document.getElementById('main')!;
const utilityBar = utilities.closest<HTMLElement>('.rv-utility-bar')!;

let started = Date.now();
try {
  const stored = Number(sessionStorage.getItem('__portfolio_session_start'));
  if (Number.isFinite(stored) && stored > 0) started = stored;
  else sessionStorage.setItem('__portfolio_session_start', String(started));
} catch {}

let displayedProgress = -1;

function updateReadingProgress() {
  const maxScroll = root.scrollHeight - window.innerHeight;
  const progress = maxScroll <= 1 || window.scrollY >= maxScroll - 1
    ? 100
    : Math.max(0, window.scrollY / maxScroll * 100);
  if (progress === displayedProgress) return;
  displayedProgress = progress;
  readingFill.setAttribute('stroke-dashoffset', String(100 - progress));
  const read = Math.floor(progress);
  const description = formatChrome(chromeCopy.runtime.readingProgressTemplate, { read, left: 100 - read });
  if (readingDescription.textContent !== description) {
    readingDescription.textContent = description;
    backToTop.title = `${backToTopLabel} · ${description}`;
  }
}

function updateReadoutLayout() {
  const rightGutter = root.clientWidth - main.getBoundingClientRect().right;
  const buttonOffset = Math.max(0, rightGutter - 16);
  root.style.setProperty('--rv-utility-height', `${utilityBar.offsetHeight}px`);
  backToTop.style.setProperty('--rv-back-to-top-offset', `${buttonOffset}px`);
  updateReadingProgress();
}

function updateElapsedTime() {
  const elapsed = Math.max(0, Math.floor((Date.now() - started) / 1000));
  sessionReadout.textContent = fmtElapsed(elapsed);
}

updateElapsedTime();
setInterval(updateElapsedTime, 1000);
updateReadoutLayout();
const readoutObserver = new ResizeObserver(updateReadoutLayout);
readoutObserver.observe(utilityBar, { box: 'border-box' });
readoutObserver.observe(main);
window.addEventListener('resize', updateReadoutLayout);
window.addEventListener('pageshow', updateReadoutLayout);
window.addEventListener('scroll', updateReadingProgress, { passive: true });
backToTop.addEventListener('click', () => {
  scrollToTop();
  updateReadingProgress();
});
let mouseFrame = 0;
window.addEventListener('mousemove',event=>{ if (mouseFrame) return; mouseFrame=requestAnimationFrame(()=>{ mouseFrame=0; const x=(event.clientX-innerWidth/2)/(innerWidth/2),y=-(event.clientY-innerHeight/2)/(innerHeight/2); coordinates.textContent=formatChrome(chromeCopy.runtime.coordinatesTemplate,{x:fmtCoord(x),y:fmtCoord(y)}); }); },{passive:true});

// Print both existing tabs without changing their normal interactive state.
let printStates: Array<[HTMLElement,string]> = [];
window.addEventListener('beforeprint',()=> {
  printStates = [...document.querySelectorAll<HTMLElement>('.cs-tab-panel,.th-tab-panel')].map(panel=>[panel,panel.className]);
  document.querySelectorAll<HTMLElement>('.cs-tab-btn,.th-tab-btn').forEach(button=>button.click());
  printStates.forEach(([panel])=>panel.classList.add('active'));
});
window.addEventListener('afterprint',()=> { printStates.forEach(([panel,state])=>{panel.className=state;}); const active = document.querySelector<HTMLElement>('.cs-tab-panel.active,.th-tab-panel.active'); if (active) document.querySelector<HTMLElement>(`button[data-tab="${active.dataset.panel}"]`)?.click(); });
