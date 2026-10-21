import {createCipheriv,createDecipheriv,createHash,createHmac,randomBytes,timingSafeEqual} from 'node:crypto';

export const OWNER_ID='223510646';
export const REPOSITORY='bharath0757/My_Portfolio';
export const REPOSITORY_ID='1427881357';
export const BRANCH='main';
export const SESSION_COOKIE='__Host-cloud-lab-session';
export const FLOW_COOKIE='__Host-cloud-lab-flow';
export const MAX_HOSTED_UPLOAD=3*1024*1024;
export function configuration(env=process.env){
  let origin;
  try{const url=new URL(env.EDITOR_ORIGIN);if(url.protocol==='https:'&&url.href===url.origin+'/')origin=url.origin;}catch{}
  if(!origin||!env.GITHUB_CLIENT_ID||!env.GITHUB_CLIENT_SECRET||String(env.EDITOR_SESSION_SECRET||'').length<32)return null;
  return {origin,clientId:env.GITHUB_CLIENT_ID,clientSecret:env.GITHUB_CLIENT_SECRET,secret:env.EDITOR_SESSION_SECRET};
}
export function equal(a,b){const x=Buffer.from(String(a||'')),y=Buffer.from(String(b||''));return x.length===y.length&&timingSafeEqual(x,y);}
export function seal(data,secret,purpose){
  const iv=randomBytes(12),key=createHash('sha256').update(secret).digest();
  const cipher=createCipheriv('aes-256-gcm',key,iv);cipher.setAAD(Buffer.from(purpose));
  const bytes=Buffer.concat([cipher.update(JSON.stringify(data)),cipher.final()]);
  return Buffer.concat([iv,cipher.getAuthTag(),bytes]).toString('base64url');
}
export function unseal(value,secret,purpose,now=Date.now()){
  try{
    if(typeof value!=='string'||value.length>3800)return null;
    const bytes=Buffer.from(value,'base64url');
    const decipher=createDecipheriv('aes-256-gcm',createHash('sha256').update(secret).digest(),bytes.subarray(0,12));
    decipher.setAAD(Buffer.from(purpose));decipher.setAuthTag(bytes.subarray(12,28));
    const data=JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)),decipher.final()]).toString());
    return Number.isFinite(data.exp)&&data.exp>now?data:null;
  }catch{return null;}
}
export function cookie(name,value,age){return `${name}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${age}`;}
export function cookies(req){return Object.fromEntries(String(req.headers.cookie||'').split(';').map(item=>{const i=item.indexOf('=');return i<0?[]:[item.slice(0,i).trim(),item.slice(i+1)];}).filter(pair=>pair.length===2));}
export function uploadProof(path,sha,secret){return createHmac('sha256',secret).update(path+'\n'+sha).digest('base64url');}
export function validUpload(upload,secret){
  return upload&&/^assets\/(?:certificates\/certificate|projects\/photo)-[a-f0-9-]{36}\.(?:pdf|jpg|png|webp)$/.test(upload.path)
    &&/^[a-f0-9]{40}$/.test(upload.sha)&&equal(upload.proof,uploadProof(upload.path,upload.sha,secret));
}
