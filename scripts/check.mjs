import fs from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { output } from './build.mjs';
import { createRequestHandler } from './serve.mjs';
async function files(dir){return(await Promise.all((await fs.readdir(dir,{withFileTypes:true})).map(async entry=>entry.isDirectory()?files(path.join(dir,entry.name)):path.join(dir,entry.name)))).flat();}
let links=0,routes=0;const errors=[];
const handler=createRequestHandler({production:true});
async function request(url,method='GET'){
  const res={status:200,headers:{},setHeader(key,value){this.headers[key]=value;},writeHead(status,headers){this.status=status;Object.assign(this.headers,headers);this.headersSent=true;},end(body){this.body=body;}};
  await handler({url,method,headers:{}},res);return res;
}
for(const file of await files(output)){
  if(/\.(?:m?js)$/.test(file)){
    const result=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});
    if(result.status!==0)errors.push(`Invalid JavaScript: ${file}\n${result.stderr||result.error||''}`);
  }
  if(!file.endsWith('.html'))continue;
  const html=await fs.readFile(file,'utf8');
  const route='/'+path.relative(output,file).split(path.sep).join('/').replace(/index\.html$/,'');
  const response=await request(route);
  if(response.status!==200||response.body?.toString()!==html)errors.push(`Static route failed: ${route}`);else routes++;
  if((html.match(/<h1[\s>]/g)||[]).length!==1)errors.push(`${file}: expected one h1.`);
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]);
  if(new Set(ids).size!==ids.length)errors.push(`${file}: duplicate element IDs.`);
  for(const match of html.matchAll(/\baria-(?:controls|labelledby|describedby)="([^"]+)"/g))for(const id of match[1].split(/\s+/))if(!ids.includes(id))errors.push(`${file}: missing ARIA target ${id}.`);
  const references=[...html.matchAll(/(?:href|src)="([^"]+)"/g)];
  for(const meta of html.matchAll(/<meta\b[^>]*>/g)){
    if(/(?:property|name)="(?:og:image|twitter:image)"/.test(meta[0])){
      const content=meta[0].match(/content="([^"]+)"/);
      if(content)references.push(content);
    }
  }
  for(const match of references){
    const href=match[1].replaceAll('&amp;','&');
    if(/^(https:|mailto:|tel:|data:)/.test(href))continue;
    const [route,fragment]=href.split('#');
    // This route is served by the authenticated function rather than a static file.
    if(/^(?:\.\.\/|\.\/)*editor\/$/.test(route)){links++;continue;}
    let target=route?path.resolve(route.startsWith('/')?output:path.dirname(file),route.startsWith('/')?'.'+route:route):file;
    if(!target.startsWith(output)) {errors.push(`Outside output: ${href}`);continue;}
    try{const stat=await fs.stat(target);if(stat.isDirectory())target=path.join(target,'index.html');await fs.access(target);links++;
      if(fragment&&target.endsWith('.html')){const dest=await fs.readFile(target,'utf8');if(!dest.includes(`id="${fragment}"`))errors.push(`Missing anchor: ${href} from ${file}`);}
    }catch{errors.push(`Broken local link: ${href} from ${file}`);}
  }
}
for(const route of ['/assets/Bharath_Gurram_Cloud_Internship_Resume.pdf','/assets/Bharath_Gurram_CV.pdf']){
  const response=await request(route),head=await request(route,'HEAD');
  if(response.status!==200||response.headers['Content-Type']!=='application/pdf'||head.body!==undefined||head.status!==200)errors.push(`Document download failed: ${route}`);
}
if((await request('/route-that-does-not-exist/')).status!==404)errors.push('Missing route did not return 404.');
if((await request('/editor/')).status!==404)errors.push('Unconfigured production editor was exposed.');
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}else console.log(`Verified ${links} local links and assets, ${routes} static routes through the request handler, ARIA targets, document downloads, and production editor isolation.`);
