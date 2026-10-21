import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {renderHome,renderProject,projectExplorer} from '../src/templates.mjs';
import {validateContent} from '../src/content.mjs';
import {matchesProject, PROJECT_FILTERS} from '../src/project-filter.mjs';
const source=JSON.parse(await fs.readFile(new URL('../content/portfolio.json',import.meta.url),'utf8'));
test('every project remains reachable when featured entries change',()=>{
 const data=structuredClone(source);data.projects.forEach(p=>p.featured=false);
 const html=renderHome(data);assert.ok(!html.includes('class="project-row"'));
 for(const p of data.projects)assert.ok(html.includes(`href="./projects/${p.slug}/"`));
 data.projects[0].featured=true;assert.equal((renderHome(data).match(/class="project-row"/g)||[]).length,1);
});
test('private projects retain descriptions without a public source link',()=>{
 const data=structuredClone(source);const p=data.projects.find(p=>p.visibility==='private');
 assert.ok(p);p.repository='https://github.com/example/private';
 assert.ok(validateContent(data).some(x=>x.includes('private projects')));
 assert.ok(!renderProject(data,p).includes(p.repository));assert.ok(!projectExplorer(data).includes(p.repository));
});
test('project search metadata escapes user content and optional flags validate',()=>{
 const data=structuredClone(source);data.projects[0].name='" onmouseover="alert(1)';
 assert.ok(!projectExplorer(data).includes(' onmouseover="alert(1)'));
 data.projects[0].featured='yes';assert.ok(validateContent(data).some(x=>x.includes('featured')));
});

test('multi-category project browsing combines filters and search without hiding uncategorized projects from All',()=>{
 const filters=['Cloud','AI','Full Stack'];
 for(const filter of filters)assert.equal(matchesProject(filters,'Python document search',filter,'  PYTHON '),true);
 assert.equal(matchesProject(filters,'Python document search','Frontend',''),false);
 assert.equal(matchesProject(filters,'Python document search','AI','quiz'),false);
 assert.equal(matchesProject([],'Calculator','All','calculator'),true);
 assert.equal(matchesProject([],'Calculator','Cloud',''),false);
});

test('all requested browsing categories are available and invalid category edits are rejected',()=>{
 const html=projectExplorer(source);
 for(const filter of PROJECT_FILTERS){
   assert.ok(html.includes(`data-project-filter="${filter}"`));
   assert.ok(source.projects.some(project=>project.filters?.includes(filter)));
 }
 const data=structuredClone(source);data.projects[0].filters=['Unrecognized'];
 assert.ok(validateContent(data).some(error=>error.includes('.filters')));
});
