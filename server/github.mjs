import {createHash,randomUUID} from 'node:crypto';
import {REPOSITORY,BRANCH,MAX_HOSTED_UPLOAD,validUpload,uploadProof} from './security.mjs';
import {validateContent} from '../src/content.mjs';
import {imageExtension} from '../scripts/image-upload.mjs';

export class HttpError extends Error{constructor(status,message){super(message);this.status=status;}}
export function gitBlobSha(bytes){return createHash('sha1').update(Buffer.concat([Buffer.from(`blob ${bytes.length}\0`),bytes])).digest('hex');}
export function githubClient(token,fetcher=fetch){
  return async(route,{method='GET',body}={})=>{
    const response=await fetcher('https://api.github.com'+route,{method,headers:{Accept:'application/vnd.github+json',Authorization:`Bearer ${token}`,'X-GitHub-Api-Version':'2022-11-28','User-Agent':'Bharath-Cloud-Lab','Content-Type':'application/json'},...(body!==undefined?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(20000),redirect:'error'});
    if(!response.ok){
      if(response.status===401)throw new HttpError(401,'Your GitHub session expired. Sign in again.');
      if(response.status===409||response.status===422)throw new HttpError(409,'The repository changed during this save. Export your edits, reload the editor, then import and save again.');
      if(response.status===403||response.status===404)throw new HttpError(403,'The GitHub App needs Contents read/write access to My_Portfolio. Check its installation.');
      throw new HttpError(502,'GitHub is unavailable. Your edits have not been published. Try again.');
    }
    return response.status===204?null:response.json();
  };
}
const prefix='/repos/'+REPOSITORY;
export async function readContent(api,ref=BRANCH){
  const file=await api(`${prefix}/contents/content/portfolio.json?ref=${encodeURIComponent(ref)}`);
  return {content:JSON.parse(Buffer.from(file.content,'base64').toString('utf8')),version:file.sha};
}
export async function stageUpload(api,bytes,type,kind,secret){
  if(bytes.length>MAX_HOSTED_UPLOAD)throw new HttpError(413,'Online uploads must be 3 MB or smaller. Compress the file or use an existing HTTPS file URL.');
  let extension=imageExtension(bytes,type);
  if(kind==='certificate'&&type==='application/pdf'&&/^%PDF-(?:1\.[0-7]|2\.0)/.test(bytes.toString('ascii',0,8))&&bytes.subarray(-1024).includes(Buffer.from('%%EOF')))extension='pdf';
  if(!extension)throw new HttpError(415,'Choose a valid PDF certificate or JPEG, PNG, or WebP image.');
  const path=kind==='certificate'?`assets/certificates/certificate-${randomUUID()}.${extension}`:`assets/projects/photo-${randomUUID()}.${extension}`;
  const blob=await api(prefix+'/git/blobs',{method:'POST',body:{content:bytes.toString('base64'),encoding:'base64'}});
  return {path,sha:blob.sha,proof:uploadProof(path,blob.sha,secret),image:extension!=='pdf'};
}
export async function publishContent(api,{content,version,uploads=[]},secret){
  const errors=validateContent(content);if(errors.length)throw new HttpError(422,errors.join(' '));
  if(!/^[a-f0-9]{40}$/.test(version||''))throw new HttpError(422,'Reload the editor to retrieve the current source version.');
  if(!Array.isArray(uploads)||uploads.length>100||uploads.some(upload=>!validUpload(upload,secret)))throw new HttpError(422,'An upload could not be verified. Please select the file again.');
  const head=await api(prefix+'/git/ref/heads/'+BRANCH);
  const current=await readContent(api,head.object.sha);
  if(current.version!==version)throw new HttpError(409,'Your portfolio was updated elsewhere. Export your edits, reload, then import and save again.');
  const base=await api(prefix+'/git/commits/'+head.object.sha);
  const json=JSON.stringify(content,null,2)+'\n';
  const referenced=JSON.stringify(content);
  const media=[...new Map(uploads.filter(upload=>referenced.includes(JSON.stringify(upload.path))).map(upload=>[upload.path,upload])).values()];
  const tree=await api(prefix+'/git/trees',{method:'POST',body:{base_tree:base.tree.sha,tree:[{path:'content/portfolio.json',mode:'100644',type:'blob',content:json},...media.map(upload=>({path:'public/'+upload.path,mode:'100644',type:'blob',sha:upload.sha}))]}});
  const commit=await api(prefix+'/git/commits',{method:'POST',body:{message:'Update portfolio from owner content studio',tree:tree.sha,parents:[head.object.sha]}});
  await api(prefix+'/git/refs/heads/'+BRANCH,{method:'PATCH',body:{sha:commit.sha,force:false}});
  return {saved:true,commit:commit.sha,version:gitBlobSha(Buffer.from(json)),deployment:'GitHub connected hosting will rebuild this commit.'};
}
