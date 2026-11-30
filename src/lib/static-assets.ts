import variants from './review-svg-assets.json';
import { portfolioAsset } from './portfolio/assets';

const rasterLogos: Record<string, string> = {
  [portfolioAsset('augment-ai')]: 'augment-ai',
  [portfolioAsset('bmsce')]: 'bmsce',
  [portfolioAsset('coforge')]: 'coforge',
  [portfolioAsset('guinness')]: 'guinness',
  [portfolioAsset('kaggle')]: 'kaggle',
  '/logos/camelot.png': 'camelot',
  '/logos/hnsw.png': 'hnsw',
  '/logos/line_profiler.png': 'line-profiler',
  '/logos/memray.png': 'memray',
  '/logos/opendataloader.webp': 'opendataloader',
  '/logos/pjsip.png': 'pjsip',
  '/logos/scalene.png': 'scalene',
  '/logos/sipp.png': 'sipp',
  '/logos/unsloth.png': 'unsloth',
};

const lightLogos: Record<string, string> = {
  ...variants,
  [portfolioAsset('hsbc')]: '/review-assets/logos/hsbc-black.svg',
  '/logos/hsbc.svg': '/review-assets/logos/hsbc-black.svg',
};

const lighterRasterLogos = new Set(['augment-ai', 'bmsce', 'coforge', 'kaggle', 'memray', 'opendataloader', 'scalene', 'sipp']);
const lighterVectorLogos: Record<string, string> = {
  '/logos/aws.svg': 'aws',
  '/logos/cplusplus.svg': 'cplusplus',
  '/logos/langgraph.svg': 'langgraph',
  '/review-assets/logos/hsbc-black.svg': 'hsbc',
};

export function logoSources(url: string) {
  const raster = rasterLogos[url];
  const light = raster ? `/review-assets/logos/vector/${raster}.svg` : lightLogos[url] ?? url;
  const lighter = raster && lighterRasterLogos.has(raster) ? raster : lighterVectorLogos[light];
  const dark = lighter ? `/review-assets/logos/dark/${lighter}.svg` : url in variants ? url : undefined;
  return { light, dark };
}

/** Author prose uses bold markers, never executable HTML. */
export function inlineCopy(text: string) {
  const escape = (value: string) => value.replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
  return text.split(/\*\*(.+?)\*\*/g).map((part,index)=>index % 2 ? `<strong>${escape(part)}</strong>` : escape(part)).join('');
}
