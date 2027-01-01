import assert from 'node:assert/strict';
import {profile,projects} from './portfolio-data.mjs';
const origin=new URL(profile.siteUrl).origin;
const allowedExternal=new Set([...Object.values(profile.socials),projects.entries['ncisct-2022'].href]);
const unique=(values,label)=>{assert.equal(new Set(values).size,values.length,label+' duplicate URL');return values;};
export function sitemapUrls(xml){
  const entries=[...xml.matchAll(/<url\b[^>]*>([\s\S]*?)<\/url>/gi)];
  assert.equal((xml.match(/<url\b/gi)||[]).length,entries.length,'Malformed sitemap URL record');
  assert.ok(entries.every(m=>(m[1].match(/<loc\b/gi)||[]).length===1),'Every sitemap URL needs exactly one loc');
  const locations=[...xml.matchAll(/<loc\b[^>]*>([\s\S]*?)<\/loc>/gi)].map(m=>m[1].trim());
  assert.equal((xml.match(/<loc\b/gi)||[]).length,locations.length,'Malformed sitemap loc');
  assert.ok(locations.length,'Sitemap is empty');assert.equal(locations.length,entries.length,'Sitemap contains missing or extra loc entries');
  for(const url of locations){assert.ok(url&&!/\s|[<>]/.test(url),'Empty or malformed sitemap loc');const u=new URL(url);assert.equal(u.origin,origin,'Noncanonical sitemap host');assert.ok(!u.hash&&!u.search&&!u.username&&!u.password,'Noncanonical sitemap URL');}
  return unique(locations,'Sitemap');
}
export function validateSitemap(xml,expected){const urls=sitemapUrls(xml);assert.deepEqual([...urls].sort(),[...expected].sort(),'Sitemap must include exactly canonical documents');assert.ok(!/<(?:lastmod|changefreq|priority)\b/i.test(xml),'Do not publish invented freshness or priority');return urls;}
export function validateGuide(guide,expected){
  assert.ok(guide.startsWith('# '+profile.name),'Reading-guide heading');
  const urls=[];
  for(const line of guide.split(/\r?\n/)){
    if(!line.startsWith('- ')){assert.ok(!/\]\(/.test(line),'Reading links must be standalone list entries');continue;}
    const match=line.match(/^- \[([^\]]+)\]\(([^()]+)\)(?:: .+)?$/);
    assert.ok(match,'Malformed or empty reading link: '+line);const [,label,url]=match;assert.ok(label.trim()&&url===url.trim()&&!/\s/.test(url),'Blank link label or URL');
    const u=new URL(url);assert.ok(u.protocol==='https:'&&!u.username&&!u.password,'Invalid reading URL: '+url);
    if(u.origin===origin){assert.ok(!u.search&&!u.hash,'Noncanonical reading URL: '+url);urls.push(url);}else{assert.ok(allowedExternal.has(url),'Unexpected external reading link: '+url);urls.push(url);}
  }
  unique(urls,'Reading guide');assert.deepEqual(urls.filter(u=>new URL(u).origin===origin).sort(),[...expected].sort(),'Reading guide canonical coverage');
  assert.deepEqual(urls.filter(u=>new URL(u).origin!==origin).sort(),[...allowedExternal].sort(),'Reading guide external profile/paper coverage');
  return urls;
}
export function validateSitemapIndex(xml){
  const match=xml.match(/^\s*(?:<\?xml[^?]*\?>)?\s*<sitemapindex\b[^>]*>\s*<sitemap>\s*<loc>([^<]+)<\/loc>\s*<\/sitemap>\s*<\/sitemapindex>\s*$/i);
  assert.equal(match?.[1],origin+'/sitemap-0.xml','Sitemap index must contain exactly the generated sitemap');
}
export function validateRss(feed,expected){
  const items=[...feed.matchAll(/<item>([\s\S]*?)<\/item>/g)];assert.equal((feed.match(/<item\b/g)||[]).length,items.length,'Malformed RSS entry');
  const links=items.map(m=>{const matches=[...m[1].matchAll(/<link>([^<]*)<\/link>/g)];assert.equal(matches.length,1,'RSS item must have one link');const url=matches[0][1];assert.ok(url.trim(),'Empty RSS link');assert.ok(m[1].includes('<guid isPermaLink="true">'+url+'</guid>'),'RSS GUID drift');assert.ok(/<pubDate>[^<]+<\/pubDate>/.test(m[1]),'Missing RSS publication date');return url;});
  assert.deepEqual(unique(links,'RSS').sort(),[...expected].sort(),'RSS canonical article coverage');
}
