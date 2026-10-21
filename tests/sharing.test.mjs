import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {documentPage, recruiterView} from '../src/templates.mjs';
const data=JSON.parse(await fs.readFile(new URL('../content/portfolio.json',import.meta.url),'utf8'));

test('local pages have a bundled social image and no invented canonical domain',async()=>{
 const html=documentPage('Cloud Lab','Portfolio','<main></main>','../../',{page:'quizora'});
 assert.ok(html.includes('content="../../assets/social-preview.png"'));
 assert.ok(!html.includes('rel="canonical"'));
 const bytes=await fs.readFile(new URL('../public/assets/social-preview.png',import.meta.url));
 assert.equal(bytes.subarray(1,4).toString(),'PNG');
 assert.ok(bytes.readUInt32BE(16)>=1200);
 assert.ok(bytes.readUInt32BE(20)>=630);
});

test('published site URL produces absolute social images and project-specific canonical links',()=>{
 const html=documentPage('Quizora','Quiz project','<main></main>','../../',{page:'quizora',siteUrl:'https://portfolio.example/lab/'});
 assert.ok(html.includes('href="https://portfolio.example/lab/projects/quizora/"'));
 assert.ok(html.includes('content="https://portfolio.example/lab/assets/social-preview.png"'));
 const editor=documentPage('Editor','Edit','<main></main>','../',{editor:true,page:'editor',siteUrl:'https://portfolio.example/'});
 assert.ok(editor.includes('content="noindex,nofollow"'));
 assert.ok(!editor.includes('rel="canonical"'));
});

test('recruiter quick view uses editable skills, availability and both document links',()=>{
 const html=recruiterView(data);
 for(const skill of data.profile.keySkills)assert.ok(html.includes(skill.replaceAll('&','&amp;')));
 assert.ok(html.includes(data.profile.availability));
 assert.ok(html.includes(data.profile.resume));
 assert.ok(html.includes(data.profile.cv));
});
