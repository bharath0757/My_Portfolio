import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {renderHome,renderProject,documentPage} from '../src/templates.mjs';
import {escapeHtml} from '../src/content.mjs';
import {chapters} from '../src/grantha-template.mjs';
import {bendPage,chapterFromHash} from '../src/grantha-page.mjs';
const data=JSON.parse(await fs.readFile(new URL('../content/portfolio.json',import.meta.url),'utf8'));

test('all chapters, original project routes and full descriptions remain in static HTML',()=>{
  const html=renderHome(data);
  assert.equal((html.match(/<h1[ >]/g)||[]).length,1);
  for(const [id] of chapters)assert.ok(html.includes(`id="${id}"`));
  for(const project of data.projects){
    assert.ok(html.includes(`href="./projects/${project.slug}/"`));
    assert.ok(html.includes(escapeHtml(project.description)));
    const detail=renderProject(data,project);
    for(const node of project.architecture)assert.ok(detail.includes(escapeHtml(node.detail)));
    for(const contribution of project.contributions)assert.ok(detail.includes(escapeHtml(contribution)));
  }
  for(const record of [...data.training,...data.journey,...data.competitions])if(record.certificate)assert.ok(html.includes(record.certificate));
});
test('new editor content appears in chapter spreads without a second content source',()=>{
  const copy=structuredClone(data);copy.projects.push({...copy.projects[0],slug:'new-test-project',name:'Added through editor',featured:true});
  copy.skills[0].items.push('New training evidence');copy.training.push({title:'New test credential',provider:'Test',type:'Training',date:'',certificate:''});
  const html=renderHome(copy);for(const text of ['Added through editor','New training evidence','New test credential'])assert.ok(html.includes(text));
});
test('optional 3D is not an editor script or stylesheet dependency',()=>{
  const editor=documentPage('Studio','Edit','<main></main>','../',{editor:true,page:'editor'});
  assert.ok(!editor.includes('grantha.css'));assert.ok(!editor.includes('grantha.js'));assert.ok(editor.includes('assets/editor.js'));
});
test('page bending keeps the spine anchored, preserves arc length and returns flat end states',()=>{
  for(const progress of [0,.1,.5,.9,1]){
    const points=bendPage(progress);assert.deepEqual(points[0],{x:0,z:0});
    const length=points.slice(1).reduce((total,p,i)=>total+Math.hypot(p.x-points[i].x,p.z-points[i].z),0);
    assert.ok(Math.abs(length-2.8)<1e-10);assert.ok(points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.z)));
  }
  assert.ok(Math.abs(bendPage(0).at(-1).x-2.8)<1e-10);
  assert.ok(Math.abs(bendPage(1).at(-1).x+2.8)<1e-10);
  assert.ok(bendPage(.5).at(-1).z>2);
});
test('unknown and malformed chapter links remain safe',()=>{
  const ids=chapters.map(c=>c[0]);assert.equal(chapterFromHash('#work',ids),2);
  assert.equal(chapterFromHash('#missing',ids),-1);assert.equal(chapterFromHash('#%zz',ids),-1);
  assert.equal(chapterFromHash('#collection',ids),2);
  assert.equal(chapterFromHash('#cloud-lab',ids),3);
});

test('current engineering evidence and structured credentials remain available in the manuscript',()=>{
  const html=renderHome(data);
  for(const project of data.projects.filter(p=>p.featured!==false&&p.caseStudy)){
    for(const field of ['problem','ownership','testing','limitations']){
      for(const paragraph of String(project.caseStudy[field]).split(/\n\s*\n/))assert.ok(html.includes(escapeHtml(paragraph)),`${project.slug}: ${field}`);
    }
  }
  for(const record of data.training){
    assert.ok(html.includes(escapeHtml(record.title)));
    if(record.credentialId)assert.ok(html.includes(escapeHtml(record.credentialId)));
  }
  assert.ok(html.includes('id="cloud-lab"'));
});
