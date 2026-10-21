import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { createRequestHandler } from '../scripts/serve.mjs';
import { MAX_IMAGE_BYTES } from '../scripts/image-upload.mjs';
import { MAX_CERTIFICATE_BYTES } from '../scripts/certificate-upload.mjs';
import { renderProject, renderHome } from '../src/templates.mjs';
const source=JSON.parse(await fs.readFile(new URL('../content/portfolio.json',import.meta.url),'utf8'));
function request(handler,{url='/__editor/content',method='POST',body='',headers={}}={}){
  const req=Readable.from([Buffer.from(body)]);req.url=url;req.method=method;req.headers={host:'127.0.0.1:4173',origin:'http://127.0.0.1:4173','content-type':'application/json','x-editor-token':'test-token',...headers};
  const res={status:200,headers:{},headersSent:false,body:'',setHeader(k,v){this.headers[k]=v;},writeHead(status,headers){this.status=status;Object.assign(this.headers,headers);this.headersSent=true;},end(body){this.body=body?.toString()||'';}};
  return handler(req,res).then(()=>res);
}
test('local save writes validated competition content and rebuilds the site',async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'cloud-lab-editor-test-'));
  try{
    await fs.mkdir(path.join(dir,'content'));await fs.writeFile(path.join(dir,'content/portfolio.json'),JSON.stringify(source));let rebuilt;
    const handler=createRequestHandler({token:'test-token',sourceRoot:dir,rebuild:async data=>{rebuilt=structuredClone(data);}});
    const data=structuredClone(source);data.competitions.push({name:'Test competition',organizer:'Test organizer',date:'2026-10-19',result:'Participant',description:'Temporary test fixture.',link:'',category:'Hackathon'});
    const response=await request(handler,{body:JSON.stringify(data)});assert.equal(response.status,200);assert.equal(JSON.parse(response.body).saved,true);
    const persisted=JSON.parse(await fs.readFile(path.join(dir,'content/portfolio.json'),'utf8'));assert.equal(persisted.competitions.at(-1).name,'Test competition');assert.deepEqual(persisted.competitions.slice(0,-1),source.competitions);assert.deepEqual(rebuilt,persisted);
  }finally{if(path.dirname(dir)!==os.tmpdir()||!path.basename(dir).startsWith('cloud-lab-editor-test-'))throw new Error('Unexpected test directory.');await fs.rm(dir,{recursive:true,force:true});}
});
test('invalid edits are rejected before source or build is touched',async()=>{let called=false;const handler=createRequestHandler({token:'test-token',rebuild:async()=>{called=true;}});const data=structuredClone(source);data.profile.email='invalid';const result=await request(handler,{body:JSON.stringify(data)});assert.equal(result.status,422);assert.equal(called,false);});
test('editor rejects foreign origins, invalid hosts, and missing tokens',async()=>{const handler=createRequestHandler({token:'test-token'});for(const headers of [{origin:'https://unrelated.example'},{host:'unrelated.example'},{'x-editor-token':''}])assert.equal((await request(handler,{headers,body:JSON.stringify(source)})).status,403);});
test('production never exposes a write token or accepts content writes',async()=>{const handler=createRequestHandler({production:true,token:'test-token'});const status=await request(handler,{url:'/__editor/status',method:'GET'});assert.deepEqual(JSON.parse(status.body),{enabled:false});assert.equal((await request(handler,{body:JSON.stringify(source)})).status,404);});
test('malformed and oversized requests fail before saving',async()=>{const handler=createRequestHandler({token:'test-token'});assert.equal((await request(handler,{body:'{bad'})).status,400);assert.equal((await request(handler,{body:'x'.repeat(500001)})).status,413);});

const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jF1sAAAAASUVORK5CYII=','base64');
test('uploaded photos survive content save and appear in rebuilt project galleries',async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'cloud-lab-editor-test-'));
  try{
    await fs.mkdir(path.join(dir,'content'));await fs.writeFile(path.join(dir,'content/portfolio.json'),JSON.stringify(source));let html;
    const handler=createRequestHandler({token:'test-token',sourceRoot:dir,staticRoot:path.join(dir,'dist'),rebuild:async data=>{html=renderProject(data,data.projects[0]);}});
    const response=await request(handler,{url:'/__editor/image',body:png,headers:{'content-type':'image/png','x-file-name':'../../overwrite.html'}});
    assert.equal(response.status,201);const imagePath=JSON.parse(response.body).path;assert.match(imagePath,/^assets\/projects\/photo-[a-f0-9-]+\.png$/);
    assert.deepEqual(await fs.readFile(path.join(dir,'public',imagePath)),png);assert.deepEqual(await fs.readFile(path.join(dir,'dist',imagePath)),png);
    const data=structuredClone(source);data.projects[0].images=[{src:imagePath,alt:'Dashboard screenshot',caption:'Project overview'}];data.projects[0].image=imagePath;
    assert.equal((await request(handler,{body:JSON.stringify(data)})).status,200);
    const saved=JSON.parse(await fs.readFile(path.join(dir,'content/portfolio.json'),'utf8'));assert.equal(saved.projects[0].images[0].src,imagePath);assert.ok(html.includes('../../'+imagePath));assert.ok(html.includes('Project overview'));
  }finally{if(path.dirname(dir)!==os.tmpdir()||!path.basename(dir).startsWith('cloud-lab-editor-test-'))throw new Error('Unexpected test directory.');await fs.rm(dir,{recursive:true,force:true});}
});

test('image uploads reject unsupported, disguised, oversized and unauthorized files',async()=>{
  const handler=createRequestHandler({token:'test-token'});const url='/__editor/image';
  for(const [body,type,status] of [['<svg/>','image/svg+xml',415],['<script/>','image/png',415],[Buffer.alloc(MAX_IMAGE_BYTES+1),'image/png',413]])assert.equal((await request(handler,{url,body,headers:{'content-type':type}})).status,status);
  for(const headers of [{origin:'https://unrelated.example'},{host:'unrelated.example'},{'x-editor-token':''}])assert.equal((await request(handler,{url,body:png,headers:{'content-type':'image/png',...headers}})).status,403);
  assert.equal((await request(createRequestHandler({production:true}),{url,body:png,headers:{'content-type':'image/png'}})).status,404);
});

test('PDF and image certificates persist through save and render in achievements and training',async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'cloud-lab-editor-test-'));
  try{
    await fs.mkdir(path.join(dir,'content'));
    await fs.writeFile(path.join(dir,'content/portfolio.json'),JSON.stringify(source));
    let html;
    const handler=createRequestHandler({token:'test-token',sourceRoot:dir,staticRoot:path.join(dir,'dist'),rebuild:async data=>{html=renderHome(data);}});
    const pdf=await fs.readFile(new URL('../public/assets/Bharath_Gurram_CV.pdf',import.meta.url));
    const data=structuredClone(source);
    for(const [bytes,type,section,extension] of [[pdf,'application/pdf','training','pdf'],[png,'image/png','competitions','png']]){
      const response=await request(handler,{url:'/__editor/certificate',body:bytes,headers:{'content-type':type,'x-file-name':'../../index.html'}});
      assert.equal(response.status,201);
      const result=JSON.parse(response.body);
      assert.match(result.path,new RegExp('^assets/certificates/certificate-[a-f0-9-]+\\.'+extension+'$'));
      assert.equal(result.image,extension!=='pdf');
      assert.deepEqual(await fs.readFile(path.join(dir,'public',result.path)),bytes);
      assert.deepEqual(await fs.readFile(path.join(dir,'dist',result.path)),bytes);
      data[section][0].certificate=result.path;
      if(result.image)data[section][0].thumbnail=result.path;
    }
    assert.equal((await request(handler,{body:JSON.stringify(data)})).status,200);
    const saved=JSON.parse(await fs.readFile(path.join(dir,'content/portfolio.json'),'utf8'));
    for(const section of ['training','competitions']){
      assert.equal(saved[section][0].certificate,data[section][0].certificate);
      assert.ok(html.includes('href="./'+saved[section][0].certificate+'"'));
    }
  }finally{
    if(path.dirname(dir)!==os.tmpdir()||!path.basename(dir).startsWith('cloud-lab-editor-test-'))throw new Error('Unexpected test directory.');
    await fs.rm(dir,{recursive:true,force:true});
  }
});

test('certificate upload rejects malformed, mismatched, oversized and unauthorized files',async()=>{
  const handler=createRequestHandler({token:'test-token'}),url='/__editor/certificate';
  for(const [body,type,status] of [
    ['<svg/>','image/svg+xml',415],['<script/>','application/pdf',415],
    ['%PDF-1.7\ntruncated','application/pdf',415],[png,'application/pdf',415],
    [Buffer.alloc(MAX_CERTIFICATE_BYTES+1),'application/pdf',413]
  ])assert.equal((await request(handler,{url,body,headers:{'content-type':type}})).status,status);
  for(const headers of [{origin:'https://unrelated.example'},{host:'unrelated.example'},{'x-editor-token':''}]){
    assert.equal((await request(handler,{url,body:png,headers:{'content-type':'image/png',...headers}})).status,403);
  }
  assert.equal((await request(createRequestHandler({production:true}),{url,body:png,headers:{'content-type':'image/png'}})).status,404);
});

test('production delegates editor and auth routes when hostedEditor is configured',async()=>{
  let routedAction=null;
  const mockHostedEditor=async(req,res)=>{
    routedAction=req.query?.action;
    res.writeHead(200,{'content-type':'application/json'});
    res.end(JSON.stringify({routed:true,action:routedAction}));
  };
  const handler=createRequestHandler({production:true,hostedEditor:mockHostedEditor});

  const resEditor=await request(handler,{url:'/editor/'});
  assert.equal(resEditor.status,200);
  assert.equal(routedAction,'page');

  const resStatus=await request(handler,{url:'/__editor/status',method:'GET'});
  assert.equal(resStatus.status,200);
  assert.equal(routedAction,'status');

  const resAuth=await request(handler,{url:'/auth/login',method:'GET'});
  assert.equal(resAuth.status,200);
  assert.equal(routedAction,'login');
});
