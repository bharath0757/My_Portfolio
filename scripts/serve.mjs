import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { build, root, output } from './build.mjs';
import { validateContent, MAX_CONTENT_BYTES } from '../src/content.mjs';
import { receiveImage } from './image-upload.mjs';
import { receiveCertificate } from './certificate-upload.mjs';

const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.pdf':'application/pdf','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.woff2':'font/woff2'};
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));}
export function createRequestHandler({production=false,port=4173,token=randomBytes(32).toString('hex'),sourceRoot=root,staticRoot=output,rebuild=data=>build(data,{includeEditor:true}),hostedEditor=null}={}){
  let saving=false;
  return async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
    try{
      const url=new URL(req.url,'http://localhost');
      if(hostedEditor){
        let editorAction;
        if(/^\/editor(?:\/|$)/.test(url.pathname))editorAction='page';
        else if(url.pathname.startsWith('/__editor/')){const seg=url.pathname.slice('/__editor/'.length).split('/')[0];if(seg)editorAction=seg;}
        else if(url.pathname.startsWith('/auth/')){const seg=url.pathname.slice('/auth/'.length).split('/')[0];if(seg)editorAction=seg;}
        if(editorAction){req.query=Object.fromEntries(url.searchParams);req.query.action=editorAction;return hostedEditor(req,res);}
      }
      if(production&&!hostedEditor&&(/^\/editor(?:\/|$)/.test(url.pathname)||url.pathname==='/assets/editor.js')){res.writeHead(404);res.end('Not found');return;}
      if(!production&&req.headers.host!==`127.0.0.1:${port}`&&req.headers.host!==`localhost:${port}`){json(res,403,{error:'Invalid host.'});return;}
      if(url.pathname==='/__editor/status'&&req.method==='GET'){json(res,200,{enabled:!production,...(!production?{token}:{})});return;}
      if(url.pathname.startsWith('/__editor/')){
        if(production){json(res,404,{error:'Editing is only available on the local development server.'});return;}
        if(!['/__editor/content','/__editor/image','/__editor/certificate'].includes(url.pathname)||req.method!=='POST'){json(res,405,{error:'Method not allowed.'});return;}
        if(req.headers.origin!==`http://${req.headers.host}`||req.headers['x-editor-token']!==token){json(res,403,{error:'Open the local content studio to save changes.'});return;}
        if(saving){json(res,409,{error:'Another save is in progress. Please try again.'});return;}
        if(url.pathname==='/__editor/image'||url.pathname==='/__editor/certificate'){
          saving=true;
          try{const receive=url.pathname==='/__editor/image'?receiveImage:receiveCertificate;const result=await receive(req,{sourceRoot,staticRoot});json(res,result.status,result.error?{error:result.error}:{path:result.path,...(result.image!==undefined?{image:result.image}:{})});}
          finally{saving=false;}
          return;
        }
        if(!String(req.headers['content-type']).startsWith('application/json')){json(res,415,{error:'Content must be JSON.'});return;}
        const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>MAX_CONTENT_BYTES){json(res,413,{error:'Content is too large.'});return;}chunks.push(chunk);}
        let data;try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{json(res,400,{error:'Invalid JSON.'});return;}
        const errors=validateContent(data);if(errors.length){json(res,422,{errors});return;}
        saving=true;
        const source=path.join(sourceRoot,'content/portfolio.json');let original;
        try{
          original=await fs.readFile(source,'utf8');await rebuild(data);await fs.writeFile(source+'.tmp',JSON.stringify(data,null,2)+'\n');
          try{await fs.rename(source+'.tmp',source);}catch(error){if(process.platform!=='win32'||!['EPERM','EACCES','EEXIST'].includes(error.code))throw error;await fs.copyFile(source+'.tmp',source);await fs.rm(source+'.tmp',{force:true});}
          json(res,200,{saved:true});
        }
        catch(error){console.error('Content save failed:',error.code||error.message);if(original){await fs.writeFile(source,original).catch(()=>{});await rebuild(JSON.parse(original)).catch(()=>{});}json(res,500,{error:'Could not save content. Check the source file before retrying.'});}
        finally{saving=false;}
        return;
      }
      if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});res.end();return;}
      let decoded;try{decoded=decodeURIComponent(url.pathname);}catch{res.writeHead(400);res.end('Bad request');return;}
      let file=path.resolve(staticRoot,'.'+decoded);
      if(file!==staticRoot&&!file.startsWith(staticRoot+path.sep)){res.writeHead(403);res.end();return;}
      let stat;try{stat=await fs.stat(file);}catch{}
      if(stat?.isDirectory()){
        if(!url.pathname.endsWith('/')){res.writeHead(308,{'Location':url.pathname+'/'+url.search});res.end();return;}
        file=path.join(file,'index.html');
      }
      let body,status=200;try{body=await fs.readFile(file);}catch{body=await fs.readFile(path.join(staticRoot,'404.html'));file='404.html';status=404;}
      res.writeHead(status,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store','Content-Length':body.length});res.end(req.method==='HEAD'?undefined:body);
    }catch{if(!res.headersSent)json(res,500,{error:'Request failed.'});else res.end();}
  };
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const production=process.argv.includes('--production');const port=Number(process.env.PORT||(production?8080:4173));const host=production?'0.0.0.0':'127.0.0.1';
  let hostedEditor=null;
  if(production){const{configuration}=await import('../server/security.mjs');if(configuration()){const{createHostedEditor}=await import('../api/editor.js');hostedEditor=createHostedEditor();}}
  await build(undefined,{includeEditor:!production});
  const editorStatus=hostedEditor?'owner editor enabled (GitHub OAuth)':production?'disabled':'enabled (loopback only)';
  http.createServer(createRequestHandler({production,port,hostedEditor})).listen(port,host,()=>console.log(`Cloud Lab ${production?'production':'development'} server\nLocal: http://127.0.0.1:${port}\nContent studio: http://127.0.0.1:${port}/editor/\nSource editing: ${editorStatus}`));
}
