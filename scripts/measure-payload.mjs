import fs from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { output } from './build.mjs';

// Measure files fetched by a normal published homepage visit. Draft-only dynamic
// imports, social metadata images, lazy images, and downloads are excluded.
export async function measurePayload() {
  const html=await fs.readFile(path.join(output,'index.html'));
  const files=new Map();
  async function visit(file){
    if(files.has(file))return;
    const data=await fs.readFile(path.join(output,file));files.set(file,data);
    if(/\.m?js$/.test(file))for(const match of data.toString().matchAll(/^import\s+.*?from\s+['"](.+?)['"]/gm))await visit(path.posix.normalize(path.posix.join(path.posix.dirname(file),match[1])));
  }
  for(const match of html.toString().matchAll(/(?:href|src)="\.\/(assets\/[^" ]+\.(?:css|m?js))"/g))await visit(match[1]);
  const summarize=entries=>entries.reduce((out,[,data])=>({bytes:out.bytes+data.length,gzipBytes:out.gzipBytes+gzipSync(data).length}),{bytes:0,gzipBytes:0});
  const result={html:summarize([['index.html',html]]),javascript:summarize([...files].filter(([name])=>/\.m?js$/.test(name))),css:summarize([...files].filter(([name])=>name.endsWith('.css'))),requests:files.size+1};
  result.total={bytes:result.html.bytes+result.javascript.bytes+result.css.bytes,gzipBytes:result.html.gzipBytes+result.javascript.gzipBytes+result.css.gzipBytes};
  return result;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(await measurePayload(),null,2));
