import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {Readable} from 'node:stream';
import {createHostedEditor} from '../api/editor.js';
import {seal,unseal,SESSION_COOKIE,FLOW_COOKIE,OWNER_ID,MAX_HOSTED_UPLOAD,uploadProof,validUpload} from '../server/security.mjs';
import {publishContent,stageUpload,gitBlobSha,HttpError} from '../server/github.mjs';
const data=JSON.parse(await fs.readFile(new URL('../content/portfolio.json',import.meta.url),'utf8'));
const secret='test-only-session-secret-at-least-32-characters';
const env={EDITOR_ORIGIN:'https://portfolio.example',GITHUB_CLIENT_ID:'test-client',GITHUB_CLIENT_SECRET:'test-secret',EDITOR_SESSION_SECRET:secret};
const currentTime=1900000000000;
const session=(overrides={})=>seal({id:OWNER_ID,accessToken:'test-only-token',csrf:'test-csrf',exp:currentTime+60000,...overrides},secret,'session');
async function request(handler,{action='page',method='GET',body='',headers={},query={},cookie=session()}={}){
 const req=Readable.from([Buffer.isBuffer(body)?body:Buffer.from(body)]);req.method=method;req.url='/api/editor?'+new URLSearchParams({action,...query});req.query={action,...query};req.headers={host:'portfolio.example',origin:env.EDITOR_ORIGIN,'content-type':'application/json','x-editor-token':'test-csrf',...(cookie?{cookie:SESSION_COOKIE+'='+cookie}:{}),...headers};
 const res={headers:{},status:200,body:'',setHeader(key,value){this.headers[key.toLowerCase()]=value;},writeHead(status,headers={}){this.status=status;for(const[key,value]of Object.entries(headers))this.setHeader(key,value);},end(value){this.body=value?.toString()||'';}};
 await handler(req,res);return res;
}
const noFetch=()=>{throw new Error('Unexpected outbound request');};
const handler=(fetcher=noFetch,config=env)=>createHostedEditor({env:config,fetcher,now:()=>currentTime});
const response=value=>({ok:true,status:200,json:async()=>value});

test('hosted editor fails closed before authentication is configured',async()=>{
 const page=await request(handler(noFetch,{}));assert.equal(page.status,503);assert.ok(!page.body.includes('id="editor-form"'));
 assert.equal((await request(handler(noFetch,{}),{action:'certificate',method:'POST',body:'file'})).status,503);
});
test('anonymous users, forged cookies, wrong owner IDs and expired sessions cannot open the hosted editor or upload',async()=>{
 for(const cookie of ['',session().slice(0,-8)+'tampered',session({id:'42'}),session({exp:currentTime-1})]){
   const page=await request(handler(),{cookie});assert.equal(page.status,401);assert.ok(!page.body.includes('id="editor-form"'));
   assert.equal((await request(handler(),{cookie,action:'certificate',method:'POST',body:'file'})).status,401);
 }
});
test('owner page is private and cookies cannot be decrypted across purposes or after tampering',async()=>{
 const result=await request(handler());assert.equal(result.status,200);assert.ok(result.body.includes('id="editor-form"'));assert.equal(result.headers['cache-control'],'private, no-store, max-age=0');assert.equal(result.headers['x-robots-tag'],'noindex, nofollow');assert.ok(!result.body.includes('test-only-token'));
 assert.equal(unseal(session(),secret,'oauth',currentTime),null);
 assert.equal(unseal(session(),secret+'changed','session',currentTime),null);
});
test('mutations reject foreign origins, missing CSRF tokens and alternate deployment hosts before calling GitHub',async()=>{
 for(const headers of [{origin:'https://evil.example'},{'x-editor-token':''},{host:'preview.example'}])assert.equal((await request(handler(),{action:'content',method:'POST',body:'{}',headers})).status,403);
});
test('GitHub login uses an encrypted, short-lived state cookie and PKCE without broad repo scopes',async()=>{
 const result=await request(handler(),{action:'login',cookie:''});assert.equal(result.status,302);
 const url=new URL(result.headers.location);assert.equal(url.origin,'https://github.com');assert.equal(url.searchParams.get('code_challenge_method'),'S256');assert.equal(url.searchParams.has('scope'),false);assert.equal(url.searchParams.get('redirect_uri'),env.EDITOR_ORIGIN+'/auth/callback');
 const flowCookie=result.headers['set-cookie'];assert.ok(flowCookie.includes('Secure; HttpOnly; SameSite=Lax'));const value=flowCookie.split(';')[0].split('=')[1];const flow=unseal(value,secret,'oauth',currentTime);assert.equal(flow.state,url.searchParams.get('state'));assert.equal(flow.exp,currentTime+600000);
});
test('callback rejects missing state and a different GitHub account',async()=>{
 assert.equal((await request(handler(),{action:'callback',query:{code:'test-code',state:'wrong'}})).status,400);
 let count=0;const fetcher=async(url)=>{count++;return response(url.includes('access_token')?{access_token:'other-account-token'}:{id:42});};
 const flow=seal({state:'valid-state',verifier:'test-verifier',exp:currentTime+60000},secret,'oauth');
 const result=await request(handler(fetcher),{action:'callback',cookie:'',headers:{cookie:FLOW_COOKIE+'='+flow},query:{code:'test-code',state:'valid-state'}});
 assert.equal(result.status,403);assert.equal(count,2);assert.ok(!String(result.headers['set-cookie']).includes(SESSION_COOKIE+'='));
});
test('owner callback issues a secure encrypted session and scopes the token exchange to this repository',async()=>{
 let exchange;
 const fetcher=async(url,options)=>{if(url.includes('access_token')){exchange=JSON.parse(options.body);return response({access_token:'owner-test-token',expires_in:28800});}return response({id:Number(OWNER_ID)});};
 const flow=seal({state:'valid-state',verifier:'test-verifier',exp:currentTime+60000},secret,'oauth');
 const result=await request(handler(fetcher),{action:'callback',cookie:'',headers:{cookie:FLOW_COOKIE+'='+flow},query:{code:'test-code',state:'valid-state'}});
 assert.equal(result.status,302);assert.equal(result.headers.location,env.EDITOR_ORIGIN+'/editor/');assert.equal(exchange.code_verifier,'test-verifier');assert.equal(exchange.repository_id,'1427881357');
 const cookie=result.headers['set-cookie'].find(value=>value.startsWith(SESSION_COOKIE+'='));assert.ok(cookie.includes('Secure; HttpOnly; SameSite=Lax'));assert.ok(!cookie.includes('owner-test-token'));
 assert.equal(unseal(cookie.split(';')[0].split('=')[1],secret,'session',currentTime).id,OWNER_ID);
});
test('authenticated status retrieves latest repository content and exposes only a CSRF token',async()=>{
 const fetcher=async url=>response(url.endsWith('/user')?{id:Number(OWNER_ID)}:{sha:'a'.repeat(40),content:Buffer.from(JSON.stringify(data)).toString('base64')});
 const result=await request(handler(fetcher),{action:'status'}),status=JSON.parse(result.body);
 assert.equal(result.status,200);assert.equal(status.mode,'github');assert.equal(status.content.projects.length,data.projects.length);assert.equal(status.token,'test-csrf');assert.equal(status.maxUploadBytes,MAX_HOSTED_UPLOAD);assert.ok(!result.body.includes('test-only-token'));
});
test('uploaded files are staged as GitHub blobs with signed paths, not published before Save',async()=>{
 const pdf=await fs.readFile(new URL('../public/assets/Bharath_Gurram_CV.pdf',import.meta.url));const calls=[];
 const api=async(route,options)=>{calls.push({route,...options});return {sha:gitBlobSha(pdf)};};
 const upload=await stageUpload(api,pdf,'application/pdf','certificate',secret);
 assert.equal(calls.length,1);assert.ok(calls[0].route.endsWith('/git/blobs'));assert.equal(calls[0].body.content,pdf.toString('base64'));assert.equal(validUpload(upload,secret),true);assert.equal(validUpload({...upload,path:'../../api/editor.js'},secret),false);
 await assert.rejects(stageUpload(api,Buffer.from('not PDF'),'application/pdf','certificate',secret),error=>error.status===415);
 await assert.rejects(stageUpload(api,Buffer.alloc(MAX_HOSTED_UPLOAD+1),'application/pdf','certificate',secret),error=>error.status===413);
});
test('Save commits content and verified uploads together and never force-updates the branch',async()=>{
 const content=structuredClone(data),path='assets/certificates/certificate-00000000-0000-0000-0000-000000000000.pdf',sha='b'.repeat(40),version='a'.repeat(40),calls=[];
 content.training[0].certificate=path;
 const upload={path,sha,proof:uploadProof(path,sha,secret)};
 const api=async(route,options={})=>{calls.push({route,...options});if(route.includes('/git/ref/'))return {object:{sha:'head'}};if(route.includes('/contents/'))return {sha:version,content:Buffer.from(JSON.stringify(data)).toString('base64')};if(route.endsWith('/git/commits/head'))return {tree:{sha:'base-tree'}};if(route.endsWith('/git/trees'))return {sha:'new-tree'};if(route.endsWith('/git/commits'))return {sha:'new-commit'};return {};};
 const result=await publishContent(api,{content,version,uploads:[upload]},secret);
 assert.equal(result.saved,true);assert.equal(result.commit,'new-commit');
 const tree=calls.find(call=>call.route.endsWith('/git/trees')).body;assert.equal(tree.base_tree,'base-tree');assert.equal(tree.tree.length,2);assert.equal(tree.tree[1].path,'public/'+path);
 assert.equal(calls.at(-1).body.force,false);assert.equal(calls.at(-1).body.sha,'new-commit');
});
test('Save detects concurrent edits and rejects forged upload tickets before publishing',async()=>{
 const api=async route=>route.includes('/git/ref/')?{object:{sha:'head'}}:{sha:'b'.repeat(40),content:Buffer.from(JSON.stringify(data)).toString('base64')};
 await assert.rejects(publishContent(api,{content:data,version:'a'.repeat(40)},secret),error=>error.status===409);
 await assert.rejects(publishContent(()=>{throw new Error('Must not write');},{content:data,version:'a'.repeat(40),uploads:[{path:'api/backdoor.js',sha:'a'.repeat(40),proof:'forged'}]},secret),error=>error.status===422);
});
test('sign out revokes the GitHub access token and clears the session cookie',async()=>{
 let revoked=false;const fetcher=async(url,options)=>{assert.ok(url.endsWith('/applications/test-client/token'));assert.equal(options.method,'DELETE');assert.equal(JSON.parse(options.body).access_token,'test-only-token');revoked=true;return {ok:true,status:204};};
 const result=await request(handler(fetcher),{action:'logout',method:'POST'});assert.equal(result.status,200);assert.equal(revoked,true);assert.ok(result.headers['set-cookie'].includes('Max-Age=0'));
});
