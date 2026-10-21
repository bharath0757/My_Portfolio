import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {matchesAchievement} from '../src/achievement-filter.mjs';
import {competitionItems,renderHome} from '../src/templates.mjs';
import {validateContent} from '../src/content.mjs';
const source=JSON.parse(await fs.readFile(new URL('../content/portfolio.json',import.meta.url),'utf8'));
test('achievement search combines category with case-insensitive text',()=>{
 assert.equal(matchesAchievement('Hackathon','Adobe University Hackathon','Hackathon',' ADOBE '),true);
 assert.equal(matchesAchievement('Quiz','AI quiz','Hackathon','AI'),false);
 assert.equal(matchesAchievement('Quiz','AI quiz','All','AI'),true);
 assert.equal(matchesAchievement('Workshop','Copilot','All','missing'),false);
});
test('local certificate assets are valid and resolve from nested pages',()=>{
 const data=structuredClone(source);data.competitions[0].certificate='assets/certificates/example.pdf';data.competitions[0].thumbnail='assets/certificates/example.png';
 assert.deepEqual(validateContent(data),[]);
 const html=competitionItems(data,'../../');assert.match(html,/href="\.\.\/\.\.\/assets\/certificates\/example.pdf"/);assert.match(html,/src="\.\.\/\.\.\/assets\/certificates\/example.png"/);
 data.competitions[0].certificate='javascript:alert(1)';assert.ok(validateContent(data).some(e=>e.includes('certificate')));
 data.competitions[0].certificate='assets/../secret.pdf';assert.ok(validateContent(data).some(e=>e.includes('certificate')));
});
test('unavailable certificates have no broken download links and review entries stay out of the homepage',()=>{
  const unavailable=structuredClone(source);
  for(const c of unavailable.competitions)c.certificate='';
  for(const t of unavailable.training)t.certificate='';
  for(const j of unavailable.journey)j.certificate='';
  const html=renderHome(unavailable);assert.ok(!html.includes('View certificate'));assert.ok(!html.includes('Challengers Lyria'));assert.match(html,/hero-socials/);assert.match(html,/social-dock/);
});
