import test from 'node:test';
import assert from 'node:assert/strict';
import {pixelRatio, adaptiveDetail, animate} from '../src/grantha-motion.mjs';

test('resolution retains retina detail within the device and pixel budgets', () => {
  assert.equal(pixelRatio(390,340,3),2);
  assert.equal(pixelRatio(1440,470,1),1);
  assert.ok(3200*1080*pixelRatio(3200,1080,2)**2<=3600001);
});

test('adaptive detail changes between transitions and eventually selects fades', () => {
  const quality=adaptiveDetail();
  for(let i=0;i<30;i++)quality.sample(33);
  assert.equal(quality.level,0);
  assert.equal(quality.finish(),1);
  for(let i=0;i<30;i++)quality.sample(33);
  assert.equal(quality.finish(),2);
  for(let i=0;i<30;i++)quality.sample(16.7);
  assert.equal(quality.finish(),2);
});

test('interrupted animation preserves its last pose instead of jumping to the endpoint', async t => {
  let next, pose=-1;
  globalThis.requestAnimationFrame=()=>{};globalThis.cancelAnimationFrame=()=>{};
  t.after(()=>{delete globalThis.requestAnimationFrame;delete globalThis.cancelAnimationFrame;});
  t.mock.method(globalThis,'requestAnimationFrame',callback=>{next=callback;return 1;});
  t.mock.method(globalThis,'cancelAnimationFrame',()=>{});
  const controller=new AbortController();
  const result=animate(600,value=>{pose=value;},controller.signal);
  next(0);next(200);const interrupted=pose;controller.abort();
  assert.equal(await result,false);assert.equal(pose,interrupted);assert.ok(pose>0&&pose<1);
});
