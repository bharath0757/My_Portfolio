import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';

const source = await fs.readFile(new URL('../src/landing.js', import.meta.url), 'utf8');
class Target {
  constructor() {
    this.listeners = new Map();
    this.dataset = {};
    this.attributes = {};
    this.classes = new Set();
    this.classList = { add: name => this.classes.add(name), remove: name => this.classes.delete(name) };
  }
  addEventListener(type, callback) { this.listeners.set(type, [...(this.listeners.get(type) || []), callback]); }
  removeEventListener(type, callback) { this.listeners.set(type, (this.listeners.get(type) || []).filter(item => item !== callback)); }
  setAttribute(name, value) { this.attributes[name] = value; }
  hasAttribute(name) { return Object.hasOwn(this.attributes, name); }
  trigger(type, values = {}) {
    const event = { button: 0, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...values };
    for (const callback of this.listeners.get(type) || []) callback(event);
    return event;
  }
}

function setup({ reducedMotion = false, storedMotion = '', storageThrows = false, href = 'http://localhost:4173/' } = {}) {
  const entry = new Target(), button = new Target(), label = new Target(), html = new Target();
  const document = new Target(), window = new Target(), reduced = new Target(), description = new Target();
  const nodes = ['Application code', 'Package the container', 'Build and test'].map(text => { const node = new Target(); node.dataset.nodeDescription = text; return node; });
  const timers = new Map(), destinations = [], replacements = [], stored = new Map([['cloud-lab-motion', storedMotion]]);
  let timerId = 0;
  entry.href = 'http://localhost:4173/portfolio/';
  button.querySelector = () => label;
  reduced.matches = reducedMotion;
  window.matchMedia = () => reduced;
  window.location = { href, assign: target => destinations.push(target), replace: target => replacements.push(target) };
  document.documentElement = html;
  document.hidden = false;
  document.querySelector = selector => ({ '[data-enter-lab]': entry, '[data-landing-motion]': button, '[data-network-description]': description })[selector] || null;
  document.querySelectorAll = () => nodes;
  const localStorage = {
    getItem(key) { if (storageThrows) throw Error('Storage unavailable'); return stored.get(key); },
    setItem(key, value) { if (storageThrows) throw Error('Storage unavailable'); stored.set(key, value); }
  };
  vm.runInNewContext(source, { document, window, localStorage, URL, setTimeout(callback, delay) { const id = ++timerId; timers.set(id, { callback, delay }); return id; }, clearTimeout(id) { timers.delete(id); } });
  const finishTimers = () => { for (const { callback } of [...timers.values()]) callback(); };
  return { entry, button, label, html, document, window, reduced, description, nodes, timers, destinations, replacements, stored, finishTimers };
}

test('entry transitions once and navigates after 500 ms without animation events', () => {
  const env = setup();
  assert.equal(env.entry.trigger('click').defaultPrevented, true);
  assert.ok(env.html.classes.has('is-entering'));
  assert.equal([...env.timers.values()][0].delay, 500);
  assert.equal(env.entry.trigger('click').defaultPrevented, true);
  assert.equal(env.timers.size, 1);
  env.finishTimers();
  assert.deepEqual(env.destinations, [env.entry.href]);
  assert.ok(!env.html.classes.has('is-entering'));
});

test('entry preserves modified, secondary, download and new-window link behavior', () => {
  const env = setup();
  for (const values of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }, { defaultPrevented: true }]) {
    const event = env.entry.trigger('click', values);
    assert.equal(event.defaultPrevented, Boolean(values.defaultPrevented));
    assert.equal(env.timers.size, 0);
  }
  env.entry.target = '_blank';
  assert.equal(env.entry.trigger('click').defaultPrevented, false);
  env.entry.target = '';
  env.entry.attributes.download = '';
  assert.equal(env.entry.trigger('click').defaultPrevented, false);
});

test('reduced motion and saved pause keep entry navigation immediate and motion controls accurate', () => {
  for (const options of [{ reducedMotion: true }, { storedMotion: 'paused' }]) {
    const env = setup(options);
    assert.equal(env.html.dataset.motion, 'paused');
    assert.equal(env.entry.trigger('click').defaultPrevented, false);
    assert.equal(env.timers.size, 0);
    assert.equal(env.button.attributes['aria-pressed'], 'true');
    assert.equal(env.button.disabled, Boolean(options.reducedMotion));
  }
  const env = setup();
  env.button.trigger('click');
  assert.equal(env.stored.get('cloud-lab-motion'), 'paused');
  assert.equal(env.button.attributes['aria-label'], 'Resume motion');
  env.button.trigger('click');
  assert.equal(env.html.dataset.motion, 'running');
  assert.equal(env.button.attributes['aria-label'], 'Pause motion');
});

test('visibility pauses background motion and preference changes finish pending entry', () => {
  const env = setup();
  env.document.hidden = true;
  env.document.trigger('visibilitychange');
  assert.equal(env.html.dataset.motion, 'paused');
  env.document.hidden = false;
  env.document.trigger('visibilitychange');
  assert.equal(env.html.dataset.motion, 'running');
  env.entry.trigger('click');
  env.reduced.matches = true;
  env.reduced.trigger('change');
  assert.deepEqual(env.destinations, [env.entry.href]);
  assert.equal(env.timers.size, 0);
});

test('back-forward cache clears stale transitions and restores interactive controls', () => {
  const env = setup();
  env.entry.trigger('click');
  env.window.trigger('pagehide', { persisted: true });
  assert.equal(env.timers.size, 0);
  assert.equal(env.html.dataset.motion, 'paused');
  env.window.trigger('pageshow', { persisted: true });
  assert.equal(env.html.dataset.motion, 'running');
  assert.ok(!env.html.classes.has('is-entering'));
  env.entry.trigger('click');
  env.finishTimers();
  assert.deepEqual(env.destinations, [env.entry.href]);
});

test('unloading clears pending navigation and listeners; blocked storage does not break controls', () => {
  const env = setup({ storageThrows: true });
  env.button.trigger('click');
  assert.equal(env.html.dataset.motion, 'paused');
  env.button.trigger('click');
  env.entry.trigger('click');
  env.window.trigger('pagehide', { persisted: false });
  assert.equal(env.timers.size, 0);
  assert.equal(env.entry.listeners.get('click').length, 0);
  env.finishTimers();
  assert.deepEqual(env.destinations, []);
});

test('network buttons expose contextual descriptions through keyboard focus and touch clicks', () => {
  const env = setup();
  env.nodes[1].trigger('focus');
  assert.equal(env.description.textContent, 'Package the container');
  assert.equal(env.nodes[1].attributes['aria-pressed'], 'true');
  assert.equal(env.nodes[0].attributes['aria-pressed'], 'false');
  env.nodes[2].trigger('click');
  assert.equal(env.description.textContent, 'Build and test');
  assert.equal(env.nodes[1].dataset.active, 'false');
});

test('legacy section and preview bookmarks open the existing portfolio without an intro history entry', () => {
  for (const hash of ['work', 'toolkit', 'journey', 'competitions', 'contact', 'collection', 'top']) {
    const env = setup({ href: `http://localhost:4173/#${hash}` });
    assert.deepEqual(env.replacements, [`http://localhost:4173/portfolio/#${hash}`]);
    assert.equal(env.entry.listeners.size, 0);
  }
  const preview = setup({ href: 'http://localhost:4173/?preview=1&theme=dark#work' });
  assert.deepEqual(preview.replacements, ['http://localhost:4173/portfolio/?preview=1&theme=dark#work']);
  assert.deepEqual(setup({ href: 'http://localhost:4173/#unknown' }).replacements, []);
  assert.deepEqual(setup({ href: 'http://localhost:4173/?preview=0' }).replacements, []);
});
