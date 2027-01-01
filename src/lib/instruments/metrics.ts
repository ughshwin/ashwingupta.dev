import { getKaggleFreshness } from '../../content/portfolio/impact';
import { formatAchievementMetrics } from '../../content/portfolio/achievements';
import { subscribeKaggleStats, getKaggleSnapshot, KAGGLE_RECORDED_COUNTS, formatKaggleCount } from '../kaggle-stats';

function renderKaggle() {
  const { stats, status } = getKaggleSnapshot();
  const counts = stats || KAGGLE_RECORDED_COUNTS;
  document.querySelectorAll<HTMLElement>('[data-kaggle-stat]').forEach(row => {
    const key = row.dataset.kaggleStat as 'downloads' | 'views';
    const value = formatKaggleCount(counts[key]);
    const readout = row.querySelector<HTMLElement>('[data-kaggle-value]');
    if (readout) readout.textContent = value;
  });
  const presentation = getKaggleFreshness({ stats, status });
  document.querySelectorAll<HTMLElement>('[data-kaggle-freshness]').forEach(freshness => {
    freshness.textContent = presentation.label;
    freshness.title = presentation.detail;
    freshness.dataset.status = status;
  });
  document.querySelectorAll<HTMLElement>('[data-kaggle-highlight]').forEach(element => { element.textContent = formatAchievementMetrics(counts); });
}
export function connectMetrics(signal: AbortSignal) {
  if (!document.querySelector('[data-kaggle-stat], [data-kaggle-highlight]') || signal.aborted) return;
  const unsubscribe=subscribeKaggleStats(renderKaggle);renderKaggle();
  signal.addEventListener('abort',unsubscribe,{once:true});
}

