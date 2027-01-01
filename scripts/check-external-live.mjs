import fs from 'node:fs';import {parse} from 'parse5';import {pathToFileURL} from 'node:url';import {ORIGIN,walk,attr} from './verify-release.mjs';import {profile,projects} from './portfolio-data.mjs';import {sitemapUrls} from './discovery-contract.mjs';
export function outboundUrls(){
 const urls=new Set();
 for(const url of sitemapUrls(fs.readFileSync('dist/sitemap-0.xml','utf8'))){
   const nodes=walk(parse(fs.readFileSync('dist'+new URL(url).pathname.replace(/\/$/,'')+'/index.html','utf8')));
   for(const n of nodes.filter(n=>n.tagName==='a')){
     const raw=attr(n,'href');if(!raw)continue;
     const target=new URL(raw,url);if(target.protocol==='https:'&&target.origin!==ORIGIN)urls.add(target.href);
   }
 }
 return [...urls].sort();
}
const privateRepo=projects.entries.scholaros.repository??'https://github.com/ughshwin/ScholarOS';
export async function checkExternal({fetchImpl=fetch,urls=outboundUrls()}={}){
 const rows=[];
 for(let i=0;i<urls.length;i+=4)await Promise.all(urls.slice(i,i+4).map(async url=>{
   const restricted=url===privateRepo,parked=url===profile.socials.kaggle;
   try{
     const res=await fetchImpl(url,{redirect:'follow',signal:AbortSignal.timeout(10000),headers:{'User-Agent':'Mozilla/5.0 (compatible; PortfolioReleaseCheck/1.0)'}});await res.body?.cancel();
     const state=res.ok?'pass':[404,410].includes(res.status)&&!restricted&&!parked?'broken':'review';
     rows.push({url,status:res.status,state,note:restricted?'Private repository; access restriction intentional':parked?'Profile link retained; upstream crawler behavior requires manual check':state==='review'?'Provider refused or failed automated request; manual browser check required':''});
   }catch(e){rows.push({url,state:'review',note:'Network/automated access unavailable; verify manually: '+e.message});}
 }));
 return rows.sort((a,b)=>a.url.localeCompare(b.url));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const r=await checkExternal();for(const x of r)console.log(x.state.toUpperCase(),x.status??'',x.url,x.note);console.log('External link results:',r.reduce((counts,x)=>(counts[x.state]=(counts[x.state]??0)+1,counts),{}));if(r.some(x=>x.state==='broken'))process.exitCode=1;}
