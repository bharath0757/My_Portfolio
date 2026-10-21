import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export function imageExtension(bytes, type) {
  if(type==='image/png' && bytes.length>=24 && bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) && bytes.toString('ascii',12,16)==='IHDR') return 'png';
  if(type==='image/jpeg' && bytes.length>=4 && bytes[0]===255 && bytes[1]===216 && bytes[2]===255 && bytes[bytes.length-2]===255 && bytes[bytes.length-1]===217) return 'jpg';
  if(type==='image/webp' && bytes.length>=20 && bytes.toString('ascii',0,4)==='RIFF' && bytes.toString('ascii',8,12)==='WEBP' && bytes.readUInt32LE(4)+8===bytes.length) return 'webp';
  return '';
}
export async function receiveImage(req,{sourceRoot,staticRoot}) {
  const type=String(req.headers['content-type']||'').split(';')[0].trim().toLowerCase();
  if(!['image/jpeg','image/png','image/webp'].includes(type))return {status:415,error:'Choose a JPEG, PNG, or WebP image.'};
  const chunks=[];let size=0;
  for await(const chunk of req){size+=chunk.length;if(size>MAX_IMAGE_BYTES)return {status:413,error:'Each image must be 8 MB or smaller.'};chunks.push(chunk);}
  const bytes=Buffer.concat(chunks);
  const extension=imageExtension(bytes,type);
  if(!extension)return {status:415,error:'The file contents do not match a supported image format.'};
  const filename=`photo-${randomUUID()}.${extension}`;
  const relative=`assets/projects/${filename}`;
  const source=path.join(sourceRoot,'public','assets','projects',filename);
  const output=path.join(staticRoot,'assets','projects',filename);
  await fs.mkdir(path.dirname(source),{recursive:true});
  await fs.mkdir(path.dirname(output),{recursive:true});
  try{await fs.writeFile(source,bytes,{flag:'wx'});await fs.writeFile(output,bytes,{flag:'wx'});}
  catch(error){await fs.rm(source,{force:true}).catch(()=>{});await fs.rm(output,{force:true}).catch(()=>{});throw error;}
  return {status:201,path:relative};
}
