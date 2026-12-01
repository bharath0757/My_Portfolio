import test from 'node:test';
import assert from 'node:assert/strict';
import {paginate,wrapText,pageDimensions,settleGesture} from '../src/grantha-layout.mjs';

const measure=(text,size=16)=>text.length*size*.5;
const options={width:320,height:440,measure,title:'Original evidence'};

test('long content continues on bounded pages without shrinking body text or losing words',()=>{
  const text=Array.from({length:600},(_,i)=>`evidence${i}`).join(' ');
  const pages=paginate([{type:'heading',text:'Testing evidence',anchor:'testing'},{type:'text',text,anchor:'body'}],options);
  assert.ok(pages.length>10);
  assert.equal(pages.flatMap(p=>p.items).filter(i=>i.anchor==='body').map(i=>i.text).join(' '),text);
  for(const page of pages)for(const item of page.items){
    assert.ok(item.y>=56);assert.ok(item.y+item.lineHeight<=page.height-48);
    assert.ok(measure(item.text,item.font)<=item.width);
    if(item.type==='text')assert.equal(item.font,16);
  }
});
test('headings stay with following prose and continuation pages keep their content anchor',()=>{
  const pages=paginate([{type:'text',text:'Prior paragraph '.repeat(23),anchor:'prior'},{type:'heading',text:'Deployment',anchor:'deploy'},{type:'text',text:'Original deployment notes '.repeat(30),anchor:'notes'}],options);
  for(const page of pages){assert.notEqual(page.items.at(-1)?.type,'heading');assert.ok(page.anchor);}
});
test('original images fit the reading area and retain their original-file link',()=>{
  const href='assets/certificates/original.png';
  const pages=paginate([{type:'image',src:href,href,ratio:.7,alt:'Original certificate '.repeat(10),anchor:'certificate'}],options);
  const image=pages.flatMap(p=>p.items).find(i=>i.type==='image');
  assert.equal(image.src,href);assert.ok(image.x>=25);assert.ok(image.y+image.height<=options.height-48);
  assert.ok(pages.flatMap(p=>p.items).filter(i=>i.type==='link').every(i=>i.href===href));
  assert.ok(pages.every(p=>p.anchor==='certificate'));
});
test('long unbroken technical identifiers wrap without horizontal overflow',()=>{
  const text='architecture_identifier_'.repeat(12),lines=wrapText(text,100,t=>measure(t));
  assert.equal(lines.join(''),text);assert.ok(lines.every(line=>measure(line)<=100));
});
test('phone and desktop pages remain native readable sizes',()=>{
  for(const width of [360,390,768,1024,1440,1920,2802]){
    const result=pageDimensions(width,620);assert.equal(result.single,width<900);
    assert.ok(result.width*(result.single?1:2)<width);assert.ok(result.height<620);
  }
});
test('short drags return naturally while committed progress or a directional flick completes',()=>{
  assert.equal(settleGesture(.2,0),false);assert.equal(settleGesture(.39,-.8),false);
  assert.equal(settleGesture(.4,0),true);assert.equal(settleGesture(.12,.6),true);
});
