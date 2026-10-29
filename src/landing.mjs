import { escapeHtml as e, safeUrl } from './content.mjs';

const arrow = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg>';
const nodeIcons = {
  code: '<path d="m9 7-5 5 5 5m6-10 5 5-5 5m-2-13-2 20"/>',
  container: '<path d="m12 3 9 5v9l-9 5-9-5V8l9-5Zm-9 5 9 5 9-5m-9 5v9M8 5l9 5"/>',
  build: '<path d="m5 12 4 4L19 6M4 4h8M4 21h16"/>',
  cloud: '<path d="M6 18a5 5 0 1 1 .5-10A6 6 0 0 1 18 7a5.5 5.5 0 0 1 0 11H6Z"/>',
  live: '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M3 8h18m-13 14h8m-4-4v4"/>',
};
const stages = [
  { id: 'code', label: 'Code', technology: 'Python · FastAPI', detail: 'APPLICATION / Turn an idea into an API and a useful application.' },
  { id: 'container', label: 'Container', technology: 'Docker', detail: 'CONTAINER / Package services with their dependencies for consistent environments.' },
  { id: 'build', label: 'Build & test', technology: 'GitHub Actions', detail: 'BUILD & TEST / Check the code and prepare a reproducible release.' },
  { id: 'cloud', label: 'Cloud', technology: 'AWS foundations', detail: 'CLOUD INFRASTRUCTURE / Explore how applications are hosted, connected, and maintained.' },
  { id: 'live', label: 'Live application', technology: 'React · AI', detail: 'LIVE APPLICATION / Connect the interface, APIs, and AI features into a usable experience.' },
];

function renderNetwork() {
  return `<section class="landing-network" aria-labelledby="network-heading">
    <div class="network-caption"><span class="network-caption-line"></span><h2 id="network-heading">From idea to infrastructure</h2><span class="network-index" aria-hidden="true">FIG. 01</span></div>
    <div class="network-stage">
      <svg class="network-drawing" viewBox="0 0 600 560" fill="none" aria-hidden="true">
        <defs><linearGradient id="network-gradient" x1="120" y1="120" x2="500" y2="470" gradientUnits="userSpaceOnUse"><stop stop-color="#48E5FF"/><stop offset="1" stop-color="#8B5CF6"/></linearGradient><radialGradient id="network-core-fill"><stop stop-color="#12394A" stop-opacity=".7"/><stop offset="1" stop-color="#0B1628" stop-opacity=".25"/></radialGradient></defs>
        <g class="network-orbits"><ellipse cx="300" cy="280" rx="216" ry="159" transform="rotate(-28 300 280)"/><ellipse cx="300" cy="280" rx="239" ry="198" transform="rotate(-28 300 280)"/><path d="M300 47v32m0 405v30M40 280h30m458 0h32"/></g>
        <g class="network-paths"><path d="M113 156 84 207 84 326 119 347"/><path d="M119 347 188 433 293 451"/><path d="M293 451 419 451 491 345"/><path d="M491 345 525 290 525 199 481 145"/><path d="M481 145 399 112 300 151 113 156"/></g>
        <g class="network-path-pulses"><path d="M113 156 84 207 84 326 119 347"/><path d="M119 347 188 433 293 451"/><path d="M293 451 419 451 491 345"/><path d="M491 345 525 290 525 199 481 145"/><path d="M481 145 399 112 300 151 113 156"/></g>
        <g class="network-spokes"><path d="M113 156 236 232M119 347 238 301M293 451 300 320M491 345 372 301M481 145 371 231"/></g>
        <g class="network-core">
          <path class="core-platform-bottom" d="m204 306 96-52 96 52-96 53-96-53Z"/>
          <path class="core-platform" d="m204 289 96-52 96 52-96 53-96-53Z"/>
          <path class="core-cloud" d="M255 278a28 28 0 0 1-4-56 43 43 0 0 1 81-13 34 34 0 0 1 14 66l-91 3Z"/>
          <path class="core-cloud-line" d="M260 254h72m-36-35v35m-14-14 14 14 14-14"/>
          <circle class="core-port" cx="300" cy="322" r="3"/>
        </g>
        <g class="network-sparks"><circle cx="201" cy="108" r="2"/><circle cx="407" cy="77" r="2"/><circle cx="554" cy="382" r="2"/><circle cx="434" cy="488" r="2"/><circle cx="105" cy="446" r="2"/><circle cx="40" cy="178" r="2"/><circle cx="346" cy="398" r="2"/></g>
        <g class="network-coordinates"><path d="M27 50v-9h9m528 0h9v9M27 501v9h9m528 0h9v-9"/></g>
      </svg>
      ${stages.map((stage,i)=>`<button class="network-node network-node-${stage.id}" type="button" data-network-node="${stage.id}" data-node-description="${e(stage.detail)}" aria-describedby="network-description"><span class="network-node-icon"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true">${nodeIcons[stage.id]}</svg><span class="network-node-number" aria-hidden="true">0${i+1}</span></span><span class="network-node-label">${e(stage.label)}</span><span class="network-node-tech">${e(stage.technology)}</span></button>`).join('')}
      <div class="network-center-label" aria-hidden="true"><span>CLOUD LAB</span><span>AN IDEA, CONNECTED.</span></div>
    </div>
    <p class="network-description" id="network-description" data-network-description aria-live="polite" aria-atomic="true">Explore a node. Follow the journey from code to a live application.</p>
  </section>`;
}

export function renderLanding(data) {
  const resume = safeUrl(data.profile.resume, { asset: true });
  return `<div class="landing-atmosphere" aria-hidden="true"><span></span><span></span><span></span></div>
    <header class="landing-header">
      <a class="landing-identity" href="portfolio/" aria-label="${e(data.profile.name)} — open portfolio"><span class="landing-mark" aria-hidden="true">BG<span>.</span></span><span class="landing-identity-text">${e(data.profile.name)}<span class="landing-brand-divider"> / </span><span>CLOUD LAB</span></span></a>
      <a class="landing-skip" href="portfolio/">SKIP INTRO <span aria-hidden="true">→</span></a>
    </header>
    <main class="landing-main" id="main">
      <div class="landing-copy">
        <p class="landing-eyebrow"><span aria-hidden="true"></span>COMPUTER SCIENCE · CLOUD · AI</p>
        <h1><span>Ideas on earth.</span><span>Built for<br class="landing-headline-break"> <em>the cloud.</em></span></h1>
        <p class="landing-intro">Building applications, exploring AI, and turning ideas into cloud-ready systems.</p>
        <div class="landing-actions"><a class="landing-enter" href="portfolio/" data-enter-lab><span>ENTER CLOUD LAB</span>${arrow}</a>${resume?`<a class="landing-resume" href="${e(resume)}" target="_blank" rel="noopener">VIEW RÉSUMÉ ${arrow}<span class="landing-sr-only"> (opens in a new tab)</span></a>`:''}</div>
        <p class="landing-byline">${e(data.profile.name)}<span aria-hidden="true"> / </span><span>Cloud Engineering, Application Development &amp; AI</span></p>
      </div>
      ${renderNetwork()}
    </main>
    <footer class="landing-footer"><div class="landing-sequence" aria-label="Idea to code to build to deploy"><span>IDEA</span><i aria-hidden="true">→</i><span>CODE</span><i aria-hidden="true">→</i><span>BUILD</span><i aria-hidden="true">→</i><span>DEPLOY</span></div><span class="landing-footer-note">A SPACE TO EXPLORE. A PLACE TO BUILD.</span><button class="landing-motion" type="button" data-landing-motion aria-pressed="false"><span class="landing-motion-icon" aria-hidden="true">Ⅱ</span><span data-motion-label>Pause motion</span></button></footer>`;
}
