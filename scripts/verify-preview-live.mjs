import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
export async function verifyPreview(raw,{fetchImpl=fetch}={}){
 const u=new URL(raw);assert.ok(u.protocol==='https:'&&u.hostname.endsWith('.vercel.app')&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&u.pathname==='/','Provide the exact HTTPS Vercel preview origin');
 const r=await fetchImpl(u.href,{redirect:'manual',signal:AbortSignal.timeout(12000)});
 if([401,403].includes(r.status))return 'Access protected';
 if([301,302,303,307,308].includes(r.status)){const next=new URL(r.headers.get('location'),u);assert.ok(next.hostname==='vercel.com'&&/login|sso/i.test(next.pathname),'Unexpected preview redirect; inspect preview protection manually');return 'Vercel authentication redirect';}
 assert.equal(r.status,200,'Preview must be accessible or access-protected');assert.ok(/\bnoindex\b/i.test(r.headers.get('x-robots-tag')??''),'Public preview lacks X-Robots-Tag: noindex');await r.body?.cancel();return 'Public preview is explicitly noindex';
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){assert.ok(process.argv[2],'Usage: npm run check:preview:live -- https://YOUR-PREVIEW.vercel.app');console.log(await verifyPreview(process.argv[2]));}
