import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { validateContent } from '../src/content.mjs';
import { renderHome, renderProject } from '../src/templates.mjs';
import { projectGroup } from '../src/project-filter.mjs';

const source=JSON.parse(await fs.readFile(new URL('../content/portfolio.json',import.meta.url),'utf8'));

test('collection keeps all projects reachable behind a native disclosure with honest group status',()=>{
  const html=renderHome(source);
  assert.match(html,new RegExp(`<details class="collection-details" id="collection"><summary>Explore all ${source.projects.length} projects`));
  for(const group of ['application','exercise','experiment'])assert.ok(html.includes(`data-collection-group="${group}"`));
  for(const project of source.projects)assert.ok(html.includes(`projects/${project.slug}/`));
  assert.equal(projectGroup(source.projects.find(p=>p.slug==='currency-exchanger')),'experiment');
  assert.equal(projectGroup(source.projects.find(p=>p.slug==='pulseai')),'experiment');
  assert.equal(projectGroup({status:'HTML/CSS exercise'}),'exercise');
  assert.equal(projectGroup({status:'Prototype',collectionGroup:'experiment'}),'experiment');
});

test('six case studies expose complete engineering sections and retain private-source behavior',()=>{
  const studies=source.projects.filter(project=>project.caseStudy);
  assert.equal(studies.length,6);
  for(const project of studies){
    const html=renderProject(source,project);
    for(const id of ['problem','architecture','implementation','testing','delivery','limitations'])assert.ok(html.includes(`id="${id}"`),`${project.slug}: ${id}`);
    assert.ok(project.caseStudy.ownership.length>50);
    assert.ok(project.caseStudy.testing.includes('not'));
    assert.ok(project.caseStudy.limitations.length>60);
  }
  assert.ok(!renderProject(source,source.projects.find(p=>p.slug==='quizora')).includes('href="https://github.com/bharath0757/Quizora'));
});

test('case-study text and evidence labels escape markup and unsafe evidence URLs are rejected',()=>{
  const data=structuredClone(source), study=data.projects[0].caseStudy;
  study.problem='<img src=x onerror=alert(1)>';
  study.evidence=[{label:'<script>alert(1)</script>',url:'https://example.com/evidence'}];
  assert.deepEqual(validateContent(data),[]);
  const html=renderProject(data,data.projects[0]);
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(!html.includes('<script>alert(1)</script>'));
  study.evidence[0].url='javascript:alert(1)';
  assert.ok(validateContent(data).some(error=>error.includes('evidence')));
  assert.ok(!renderProject(data,data.projects[0]).includes('javascript:alert'));
});

test('architecture connections require existing distinct node IDs and valid bounded study data',()=>{
  for(const mutate of [
    p=>p.architectureEdges.push({from:'missing',to:'api',label:'Invalid'}),
    p=>p.architectureEdges.push({from:'api',to:'api',label:'Invalid'}),
    p=>p.architectureEdges.push(null),
    p=>p.caseStudy.evidence.push(null),
    p=>p.caseStudy.implementation='not a list',
    p=>p.caseStudy=null,
    p=>p.collectionGroup='unsupported'
  ]){
    const data=structuredClone(source);mutate(data.projects[0]);
    assert.ok(validateContent(data).length);
  }
});

test('diagram connections remain readable without JavaScript and panels start visible',()=>{
  const project=source.projects[0], html=renderProject(source,project);
  for(const edge of project.architectureEdges)assert.ok(html.includes(`data-from="${edge.from}" data-to="${edge.to}"`));
  assert.match(html,/<details class="architecture-relationships">/);
  assert.ok(!/<div class="architecture-panel"[^>]*\bhidden/.test(html));
  assert.match(html,/role="tablist"[^>]*hidden/);
  assert.match(html,/No operational police integration/);
  const withoutComponents={...project,architecture:[],architectureEdges:[]};
  assert.ok(!renderProject(source,withoutComponents).includes('href="#architecture"'));
});

test('public-page entry does not statically import draft templates or validation',async()=>{
  const app=await fs.readFile(new URL('../src/app.js',import.meta.url),'utf8');
  assert.ok(!/^import .*from ['"]\.\/(?:templates|content)\.m?js['"]/m.test(app));
  assert.ok(app.includes("import('./templates.mjs')"));
  const motion=await fs.readFile(new URL('../src/cloud-motion.js',import.meta.url),'utf8');
  assert.ok(!motion.includes('pointermove'));
});
