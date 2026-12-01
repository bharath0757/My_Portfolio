import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { build, output } from '../scripts/build.mjs';
import { createRequestHandler } from '../scripts/serve.mjs';
import { renderHome } from '../src/templates.mjs';
import { landingDocument } from '../src/landing-document.mjs';

const data=JSON.parse(await fs.readFile(new URL('../content/portfolio.json',import.meta.url),'utf8'));

test('production rebuild removes the local studio and gives Firebase visitors an accurate guide',async()=>{
  await build(undefined,{includeEditor:true});
  await fs.access(path.join(output,'editor/index.html'));
  const localGuide=await fs.readFile(path.join(output,'editing-guide.html'),'utf8');
  assert.match(localGuide,/href="\.\/editor\/"/);
  await build();
  await assert.rejects(fs.access(path.join(output,'editor/index.html')),{code:'ENOENT'});
  const guide=await fs.readFile(path.join(output,'editing-guide.html'),'utf8');
  assert.match(guide,/Firebase/);
  assert.match(guide,/npm run dev/);
  assert.doesNotMatch(guide,/href="\.\/editor\/"/);
  const landing=await fs.readFile(path.join(output,'index.html'),'utf8');
  const portfolio=await fs.readFile(path.join(output,'portfolio/index.html'),'utf8');
  assert.ok(portfolio.includes(renderHome(data,'../')),'Existing portfolio renders from the original data/template');
  assert.match(portfolio,/href="\.\.\/portfolio\/#work"/);
  assert.match(portfolio,/href="\.\.\/portfolio\/#contact"/);
  assert.ok(landing.includes(data.profile.cv));
  assert.match(landing,/Detailed CV/);
  assert.ok(landing.includes(data.profile.resume));
  assert.match(landing,/href="\.\/portfolio\/#work"/);
  assert.match(landing,/The Engineering Grantha/);
  assert.match(landing,/data-open-grantha/);
  assert.match(landing,/data-reader-toggle/);
  assert.match(landing,/src="\.\/assets\/app\.js"/);
  assert.doesNotMatch(landing,/src="[^\"]*assets\/editor\.js"/);
  for(const project of data.projects){
    assert.ok(portfolio.includes(`projects/${project.slug}/`));
    const page=await fs.readFile(path.join(output,'projects',project.slug,'index.html'),'utf8');
    assert.match(page,/href="\.\.\/\.\.\/portfolio\/#work"/);
  }
  const handler=createRequestHandler({production:true});
  async function request(url){
    const res={status:200,headers:{},setHeader(k,v){this.headers[k]=v;},writeHead(status,headers){this.status=status;Object.assign(this.headers,headers);},end(body){this.body=body;}};
    await handler({url,method:'GET',headers:{}},res);return res;
  }
  for(const url of ['/','/portfolio/','/portfolio/?preview=1','/projects/crimelens/'])assert.equal((await request(url)).status,200,url);
  const redirect=await request('/portfolio');
  assert.equal(redirect.status,308);
  assert.equal(redirect.headers.Location,'/portfolio/');
  assert.equal((await request('/editor/')).status,404);
  assert.equal((await request('/missing/')).status,404);
});

test('landing metadata escapes content and shares the canonical site root',()=>{
  const draft=structuredClone(data);
  draft.profile.name='<script>bad</script>';
  draft.profile.siteUrl='https://portfolio.example/';
  const html=landingDocument(draft);
  assert.ok(!html.includes('<script>bad</script>'));
  assert.match(html,/rel="canonical" href="https:\/\/portfolio\.example\/"/);
});
