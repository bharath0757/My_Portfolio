import fs from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { output } from './build.mjs';
async function files(dir){return(await Promise.all((await fs.readdir(dir,{withFileTypes:true})).map(async entry=>entry.isDirectory()?files(path.join(dir,entry.name)):path.join(dir,entry.name)))).flat();}
let links=0;const errors=[];
for(const file of await files(output)){
  if(/\.(?:m?js)$/.test(file)){
    const result=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});
    if(result.status!==0)errors.push(`Invalid JavaScript: ${file}\n${result.stderr||result.error||''}`);
  }
  if(!file.endsWith('.html'))continue;
  const html=await fs.readFile(file,'utf8');
  if((html.match(/<h1[\s>]/g)||[]).length!==1)errors.push(`${file}: expected one h1.`);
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
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}else console.log(`Verified ${links} local links and assets across generated pages.`);
