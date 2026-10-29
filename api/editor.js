import {randomBytes,createHash} from 'node:crypto';
import {configuration,OWNER_ID,REPOSITORY,REPOSITORY_ID,SESSION_COOKIE,FLOW_COOKIE,cookie,cookies,equal,seal,unseal,MAX_HOSTED_UPLOAD,validUpload} from '../server/security.mjs';
import {githubClient,readContent,stageUpload,publishContent,HttpError} from '../server/github.mjs';
import {documentPage,renderEditor} from '../src/templates.mjs';

export const config={api:{bodyParser:false},maxDuration:60};
const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
const redirect=(res,url)=>{res.writeHead(302,{Location:url});res.end();};
function landing(res,status,message,login=false){
  res.writeHead(status,{'Content-Type':'text/html; charset=utf-8'});
  res.end(documentPage('Owner studio | Cloud Lab','Private portfolio editor.',`<main id="main" class="container guide"><span class="eyebrow">OWNER STUDIO</span><h1>Your cloud lab,<br>up to date.</h1><p>${message}</p>${login?'<a class="button button-primary" style="margin-top:24px" href="/auth/login">Continue with GitHub</a>':''}<p style="margin-top:24px"><a href="/portfolio/">Back to portfolio</a></p></main>`,'/',{editor:true,page:'editor'}).replace('<script type="module" src="/assets/editor.js"></script>',''));
}
async function bodyBytes(req,limit){
  // Vercel may provide a parsed Buffer; the stream path is used with bodyParser:false.
  if(Buffer.isBuffer(req.body)){if(req.body.length>limit)throw new HttpError(413,'File or content exceeds the size limit.');return req.body;}
  if(req.body!==undefined){const bytes=Buffer.from(typeof req.body==='string'?req.body:JSON.stringify(req.body));if(bytes.length>limit)throw new HttpError(413,'File or content exceeds the size limit.');return bytes;}
  const chunks=[];let size=0;for await(const chunk of req){const bytes=Buffer.from(chunk);size+=bytes.length;if(size>limit)throw new HttpError(413,'File or content exceeds the size limit.');chunks.push(bytes);}return Buffer.concat(chunks);
}
export function createHostedEditor({env=process.env,fetcher=fetch,now=()=>Date.now()}={}){
 return async(req,res)=>{
  res.setHeader('Cache-Control','private, no-store, max-age=0');res.setHeader('Vary','Cookie');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Robots-Tag','noindex, nofollow');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: blob:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  try{
    const url=new URL(req.url,'https://editor.invalid');
    for(const key of ['code','state'])if(typeof req.query?.[key]==='string')url.searchParams.set(key,req.query[key]);
    const action=req.query?.action||url.searchParams.get('action')||url.pathname.split('/').filter(Boolean).at(-1);
    const page=action==='page';
    const cfg=configuration(env);
    if(!cfg){if(page)return landing(res,503,'The owner editor is locked until its GitHub App and server environment are configured.');return json(res,503,{error:'Owner editor is not configured.'});}
    // Never allow an arbitrary preview hostname to receive the production session.
    if(String(req.headers.host||'').toLowerCase()!==new URL(cfg.origin).host.toLowerCase())return json(res,403,{error:'Use the configured production portfolio address for owner editing.'});
    const jar=cookies(req),session=unseal(jar[SESSION_COOKIE],cfg.secret,'session',now());
    const authenticated=session?.id===OWNER_ID&&typeof session.accessToken==='string'&&session.csrf;
    if(action==='login'){
      if(req.method!=='GET')return json(res,405,{error:'Method not allowed.'});
      const state=randomBytes(32).toString('base64url'),verifier=randomBytes(32).toString('base64url');
      res.setHeader('Set-Cookie',cookie(FLOW_COOKIE,seal({state,verifier,exp:now()+600000},cfg.secret,'oauth'),600));
      const auth=new URL('https://github.com/login/oauth/authorize');
      for(const [key,value] of Object.entries({client_id:cfg.clientId,redirect_uri:cfg.origin+'/auth/callback',state,login:'bharath0757',allow_signup:'false',code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256'}))auth.searchParams.set(key,value);
      return redirect(res,auth.href);
    }
    if(action==='callback'){
      if(req.method!=='GET')return json(res,405,{error:'Method not allowed.'});
      const flow=unseal(jar[FLOW_COOKIE],cfg.secret,'oauth',now());
      res.setHeader('Set-Cookie',cookie(FLOW_COOKIE,'',0));
      if(!flow||!equal(flow.state,url.searchParams.get('state'))||!url.searchParams.get('code'))return landing(res,400,'Sign-in could not be verified. Start again.',true);
      const response=await fetcher('https://github.com/login/oauth/access_token',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify({client_id:cfg.clientId,client_secret:cfg.clientSecret,code:url.searchParams.get('code'),redirect_uri:cfg.origin+'/auth/callback',code_verifier:flow.verifier,repository_id:REPOSITORY_ID}),signal:AbortSignal.timeout(20000),redirect:'error'});
      const result=await response.json();
      if(!response.ok||!result.access_token)return landing(res,401,'GitHub sign-in did not complete. Please try again.',true);
      const api=githubClient(result.access_token,fetcher),user=await api('/user');
      if(String(user.id)!==OWNER_ID)return landing(res,403,'This studio is restricted to the portfolio owner. Sign in with bharath0757.',true);
      const seconds=Math.min(28800,Number(result.expires_in)||28800);
      const value=seal({id:OWNER_ID,accessToken:result.access_token,csrf:randomBytes(32).toString('base64url'),exp:now()+seconds*1000},cfg.secret,'session');
      res.setHeader('Set-Cookie',[cookie(FLOW_COOKIE,'',0),cookie(SESSION_COOKIE,value,seconds)]);
      return redirect(res,cfg.origin+'/editor/');
    }
    if(!authenticated){if(page)return landing(res,401,'Sign in with your GitHub account to manage projects, photos, and certificates.',true);return json(res,401,{error:'Sign in as the portfolio owner.',login:'/auth/login'});}
    if(page){if(req.method!=='GET')return json(res,405,{error:'Method not allowed.'});res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(documentPage('Owner studio | Cloud Lab','Manage your portfolio.',renderEditor('/'),'/',{editor:true,page:'editor'}));}
    const api=githubClient(session.accessToken,fetcher);
    if(action==='media'&&req.method==='GET'){
      const upload=Object.fromEntries(['path','sha','proof'].map(key=>[key,url.searchParams.get(key)]));
      if(!validUpload(upload,cfg.secret))throw new HttpError(403,'This upload preview could not be verified.');
      const blob=await api('/repos/'+REPOSITORY+'/git/blobs/'+upload.sha);
      if(blob.size>MAX_HOSTED_UPLOAD)throw new HttpError(413,'Upload preview is too large.');
      const bytes=Buffer.from(blob.content,'base64'),extension=upload.path.split('.').at(-1);
      res.writeHead(200,{'Content-Type':{pdf:'application/pdf',jpg:'image/jpeg',png:'image/png',webp:'image/webp'}[extension],'Content-Length':bytes.length,'Content-Disposition':'inline'});return res.end(bytes);
    }
    if(action==='status'&&req.method==='GET'){
      const user=await api('/user');if(String(user.id)!==OWNER_ID)throw new HttpError(403,'This account cannot access the owner editor.');
      return json(res,200,{enabled:true,mode:'github',token:session.csrf,maxUploadBytes:MAX_HOSTED_UPLOAD,...await readContent(api)});
    }
    if(req.method!=='POST')return json(res,405,{error:'Method not allowed.'});
    if(req.headers.origin!==cfg.origin||!equal(req.headers['x-editor-token'],session.csrf))return json(res,403,{error:'The request could not be verified. Reload the editor and try again.'});
    if(action==='logout'){
      // Revoking the access token invalidates copied session cookies as well.
      const response=await fetcher(`https://api.github.com/applications/${encodeURIComponent(cfg.clientId)}/token`,{method:'DELETE',headers:{Authorization:'Basic '+Buffer.from(cfg.clientId+':'+cfg.clientSecret).toString('base64'),Accept:'application/vnd.github+json','Content-Type':'application/json','User-Agent':'Bharath-Cloud-Lab'},body:JSON.stringify({access_token:session.accessToken}),signal:AbortSignal.timeout(20000),redirect:'error'});
      if(!response.ok&&response.status!==404)throw new HttpError(502,'Could not sign out of GitHub. Try again.');
      res.setHeader('Set-Cookie',cookie(SESSION_COOKIE,'',0));return json(res,200,{signedOut:true});
    }
    if(action==='image'||action==='certificate'){
      const type=String(req.headers['content-type']||'').split(';')[0].trim().toLowerCase();
      return json(res,201,await stageUpload(api,await bodyBytes(req,MAX_HOSTED_UPLOAD),type,action,cfg.secret));
    }
    if(action==='content'){
      if(!String(req.headers['content-type']||'').startsWith('application/json'))throw new HttpError(415,'Content must be JSON.');
      let data;try{data=JSON.parse((await bodyBytes(req,600000)).toString('utf8'));}catch(error){if(error instanceof HttpError)throw error;throw new HttpError(400,'Invalid JSON.');}
      return json(res,200,await publishContent(api,data,cfg.secret));
    }
    return json(res,404,{error:'Not found.'});
  }catch(error){return json(res,error.status||500,{error:error instanceof HttpError?error.message:'The editor could not complete this request. Your unsaved changes remain in this tab.'});}
 };
}
export default createHostedEditor();
