// Preserve incoming section and draft-preview bookmarks from before the intro existed.
function redirectLegacyEntry() {
  const current = new URL(window.location.href);
  const sections = new Set(['#work', '#toolkit', '#journey', '#competitions', '#contact', '#collection', '#top']);
  if (!sections.has(current.hash) && current.searchParams.get('preview') !== '1') return false;
  const portfolio = new URL('portfolio/', current);
  portfolio.search = current.search;
  portfolio.hash = current.hash;
  window.location.replace(portfolio.href);
  return true;
}

// Native links remain the navigation fallback when this optional enhancement is absent.
if (!redirectLegacyEntry()) {
const html = document.documentElement;
const entry = document.querySelector('[data-enter-lab]');
const motionButton = document.querySelector('[data-landing-motion]');
const nodes = [...document.querySelectorAll('[data-network-node]')];
const description = document.querySelector('[data-network-description]');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const listeners = [];
let preference = '';
let navigationTimer = null;
let destination = null;

try { preference = localStorage.getItem('cloud-lab-motion') || ''; } catch {}

function listen(target, type, callback) {
  target.addEventListener(type, callback);
  listeners.push(() => target.removeEventListener(type, callback));
}

function motionPaused() {
  return reduced.matches || preference === 'paused';
}

function resetTransition() {
  if (navigationTimer !== null) clearTimeout(navigationTimer);
  navigationTimer = null;
  destination = null;
  html.classList.remove('is-entering');
}

function completeNavigation() {
  const target = destination;
  resetTransition();
  if (target) window.location.assign(target);
}

function syncMotion() {
  html.dataset.motion = motionPaused() || document.hidden ? 'paused' : 'running';
  if (motionButton) {
    motionButton.setAttribute('aria-pressed', String(motionPaused()));
    motionButton.setAttribute('aria-label', reduced.matches ? 'Motion disabled by device settings' : motionPaused() ? 'Resume motion' : 'Pause motion');
    motionButton.disabled = reduced.matches;
    const label = motionButton.querySelector('[data-motion-label]');
    if (label) label.textContent = motionPaused() ? 'Motion off' : 'Motion on';
  }
  if (motionPaused() && destination) completeNavigation();
}

if (motionButton) listen(motionButton, 'click', () => {
  preference = preference === 'paused' ? 'running' : 'paused';
  try { localStorage.setItem('cloud-lab-motion', preference); } catch {}
  syncMotion();
});

if (entry) listen(entry, 'click', event => {
  // Preserve new-tab/window clicks, download links, and the browser's default behavior.
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || entry.hasAttribute('download') || (entry.target && entry.target !== '_self')) return;
  if (destination) { event.preventDefault(); return; }
  if (motionPaused() || document.hidden) return;
  destination = entry.href;
  // Time-based navigation also succeeds if the animation is interrupted or never fires.
  navigationTimer = setTimeout(completeNavigation, 500);
  html.classList.add('is-entering');
  event.preventDefault();
});

function selectNode(node) {
  for (const item of nodes) {
    const active = item === node;
    item.dataset.active = String(active);
    item.setAttribute('aria-pressed', String(active));
  }
  if (description && node.dataset.nodeDescription) description.textContent = node.dataset.nodeDescription;
}

for (const node of nodes) {
  listen(node, 'click', () => selectNode(node));
  listen(node, 'focus', () => selectNode(node));
  listen(node, 'pointerenter', event => {
    if (event.pointerType === 'mouse') selectNode(node);
  });
}

listen(reduced, 'change', syncMotion);
listen(document, 'visibilitychange', syncMotion);
listen(window, 'pageshow', () => { resetTransition(); syncMotion(); });
listen(window, 'pagehide', event => {
  resetTransition();
  html.dataset.motion = 'paused';
  // A cached page retains its listeners so back/forward navigation remains interactive.
  if (!event.persisted) for (const remove of listeners) remove();
});
syncMotion();
}
