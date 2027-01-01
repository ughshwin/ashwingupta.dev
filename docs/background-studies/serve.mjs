// Read-only local preview of the current verified production build.
// Only the response body is decorated; nothing is written into dist.
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../../dist');
export const prefix='/__background-studio/';
const contentTypes={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff':'font/woff','.woff2':'font/woff2','.pdf':'application/pdf','.xml':'application/xml','.txt':'text/plain','.docx':'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
const assets=new Set(['studies.js','depth.js','isometric.js','perspective.js','horizon.js','space.js','reading-blur.js','studio.js','studio.css','Spatial-light.png','Spatial-dark.png','Isometric-light.png','Isometric-dark.png','Perspective-light.png','Perspective-dark.png','Horizon-light.png','Horizon-dark.png','Space-light.png','Space-dark.png','Corridor-dark.png','Corridor-light.png','Corridor-70-dark.png','Corridor-70-light.png','Corridor-Parity-dark.png','Corridor-Parity-light.png','Corridor-Parity.png']);
export function decorate(html){
  if(!html.includes('class="review-edition"'))return html;
  // The approved corridor now belongs to the built site. Do not inject the
  // historical studio controller or a second decorative canvas.
  if(html.includes('id="corridor-canvas"'))return html;
  return html.replace('</head>',`<meta name="robots" content="noindex,nofollow"><link rel="stylesheet" href="${prefix}studio.css"></head>`)
    .replace('</body>',`<script type="module" src="${prefix}studio.js"></script></body>`);
}
export function response(url){
  let pathname;
  try{pathname=decodeURIComponent(new URL(url,'http://127.0.0.1').pathname);}catch{return {status:400,body:'Bad request',type:'text/plain'};}
  let file;
  if(pathname.startsWith(prefix)){
    const name=pathname.slice(prefix.length);
    if(!assets.has(name))return {status:404,body:'Not found',type:'text/plain'};
    file=path.join(here,name);
  }else{
    file=path.resolve(root,'.'+pathname);
    if(file!==root&&!file.startsWith(root+path.sep))return {status:404,body:'Not found',type:'text/plain'};
    if(existsSync(file)&&statSync(file).isDirectory())file=path.join(file,'index.html');
  }
  let status=200;
  if(!existsSync(file)||!statSync(file).isFile()){file=path.join(root,'404.html');status=404;}
  const ext=path.extname(file);
  return {status,type:contentTypes[ext]||'application/octet-stream',body:ext==='.html'?decorate(readFileSync(file,'utf8')):readFileSync(file)};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  if(!existsSync(path.join(root,'index.html'))){console.error('Run npm run build:verified before previewing.');process.exit(1);}
  const port=Number(process.env.BACKGROUND_PREVIEW_PORT||4350);
  createServer((req,res)=>{
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
    const result=response(req.url);
    res.writeHead(result.status,{'Content-Type':result.type,'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff'});
    res.end(req.method==='HEAD'?undefined:result.body);
  }).listen(port,'127.0.0.1',()=>console.log(readFileSync(path.join(root,'index.html'),'utf8').includes('id="corridor-canvas"')?'Production preview: http://127.0.0.1:'+port+'/':'Background studio: http://127.0.0.1:'+port+'/?background=dual-space&intensity=70'));
}
