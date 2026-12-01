import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import { matchesProject } from '../src/project-filter.mjs';

class Element {
  constructor(attributes={}){this.attributes=attributes;this.dataset={};this.listeners={};this.hidden=false;this.textContent='';this.style={setProperty(){}};this.classes=new Set();this.classList={toggle:(name,on)=>on?this.classes.add(name):this.classes.delete(name),add:name=>this.classes.add(name),remove:name=>this.classes.delete(name)};}
  setAttribute(key,value){this.attributes[key]=value;}
  getAttribute(key){return this.attributes[key];}
  addEventListener(type,listener){this.listeners[type]=listener;}
  focus(){this.focused=true;}
  trigger(type,event={}){this.listeners[type]?.({currentTarget:this,preventDefault(){},...event});}
}
const app=(await fs.readFile(new URL('../src/app.js',import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'');
async function loadApp({cards=[],groups=[],buttons=[],search=new Element(),list,panels={}}={}){
  const count=new Element(),empty=new Element(),controls=new Element();
  const single={'#project-search':search,'#project-count':count,'#project-empty':empty,'.project-controls':controls};
  const multiple={'[data-project-category]':cards,'[data-project-filter]':buttons,'[data-collection-group]':groups,'[role=tablist]':list?[list]:[]};
  const document={body:{dataset:{}},documentElement:{dataset:{}},querySelector:selector=>single[selector]||null,querySelectorAll:selector=>multiple[selector]||[],getElementById:id=>panels[id],addEventListener(){}};
  const context={document,window:{},location:{search:''},URLSearchParams,URL,matchesProject,initCloudEffects(){},initGrantha(){},setTimeout,clearTimeout};
  await vm.runInNewContext(`(async()=>{${app}\n})()`,context);
  return {count,empty,controls};
}

test('architecture keyboard controls wrap, move focus, update panels, and highlight related edges',async()=>{
  const tabs=['web','api','store'].map(id=>{const tab=new Element({'aria-controls':'panel-'+id});tab.dataset.node=id;return tab;});
  const panels=Object.fromEntries(['web','api','store'].map(id=>['panel-'+id,new Element()]));
  const edge=new Element();edge.dataset={from:'api',to:'store'};
  const list=new Element();list.hidden=true;list.querySelectorAll=selector=>selector==='[role=tab]'?tabs:[edge];
  await loadApp({list,panels});
  assert.equal(list.hidden,false);assert.equal(panels['panel-api'].hidden,true);
  tabs[0].trigger('keydown',{key:'ArrowLeft'});
  assert.equal(tabs[2].focused,true);assert.equal(tabs[2].tabIndex,0);assert.equal(panels['panel-store'].hidden,false);assert.ok(edge.classes.has('active-edge'));
  tabs[2].trigger('keydown',{key:'Home'});assert.equal(tabs[0].attributes['aria-selected'],'true');
  tabs[0].trigger('keydown',{key:'ArrowDown'});assert.equal(tabs[1].attributes['aria-selected'],'true');assert.equal(panels['panel-api'].hidden,false);
  tabs[1].trigger('keydown',{key:'End'});assert.equal(tabs[2].attributes['aria-selected'],'true');
  tabs[0].trigger('click');assert.equal(panels['panel-web'].hidden,false);assert.ok(!edge.classes.has('active-edge'));
});

test('collection search combines with category, hides empty groups, and recovers after zero matches',async()=>{
  const cards=[['Cloud|Full Stack','python api'],['Frontend','quiz ui']].map(([filters,text])=>{const card=new Element();card.dataset={projectFilters:filters,projectSearch:text};return card;});
  const groups=cards.map(card=>{const group=new Element();group.querySelectorAll=()=>[card];return group;});
  const buttons=['All','Cloud','Frontend'].map(filter=>{const button=new Element();button.dataset.projectFilter=filter;return button;});
  const search=new Element();search.value='';const {count,empty}=await loadApp({cards,groups,buttons,search});
  buttons[1].trigger('click');assert.equal(cards[0].hidden,false);assert.equal(cards[1].hidden,true);assert.equal(groups[1].hidden,true);assert.equal(count.textContent,'1 of 2 projects');
  search.value=' QUIZ ';search.trigger('input');assert.equal(empty.hidden,false);assert.ok(cards.every(card=>card.hidden));
  buttons[0].trigger('click');assert.equal(cards[1].hidden,false);assert.equal(groups[1].hidden,false);assert.equal(empty.hidden,true);
  search.value='';search.trigger('input');assert.equal(count.textContent,'2 of 2 projects');assert.ok(groups.every(group=>!group.hidden));
});

test('motion pause persists and device reduced motion takes precedence',async()=>{
  const source=(await fs.readFile(new URL('../src/cloud-motion.js',import.meta.url),'utf8')).replace('export function','function');
  const button=new Element(),symbol=new Element(),html={dataset:{}},stored=new Map();button.querySelector=()=>symbol;
  const reduced={matches:false,addEventListener(type,listener){this.change=listener;}};
  const context={document:{documentElement:html,querySelector:()=>button,querySelectorAll:()=>[]},window:{matchMedia:()=>reduced},localStorage:{getItem:key=>stored.get(key),setItem:(key,value)=>stored.set(key,value)}};
  vm.runInNewContext(source+'\ninitCloudEffects();',context);
  assert.equal(html.dataset.motion,'running');button.trigger('click');assert.equal(html.dataset.motion,'paused');assert.equal(stored.get('cloud-lab-motion'),'paused');
  button.trigger('click');assert.equal(html.dataset.motion,'running');
  reduced.matches=true;reduced.change();assert.equal(html.dataset.motion,'paused');assert.equal(button.disabled,true);
  reduced.matches=false;reduced.change();assert.equal(html.dataset.motion,'running');assert.equal(button.disabled,false);
});
